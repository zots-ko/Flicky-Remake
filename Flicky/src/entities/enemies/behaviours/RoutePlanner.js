import { DIRECTION } from '../../../core/constants.js';
import { LeapSimulator } from './LeapSimulator.js';
import { PlatformMap } from './PlatformMap.js';

/** @typedef {import('./PlatformMap.js').Platform} Platform */

/**
 * Paso de una plataforma a otra, saltando o dejándose caer.
 * @typedef {object} Leap
 * @property {Platform} to - Plataforma a la que llega.
 * @property {number} launchX - X desde la que salta, o borde por el que se deja caer.
 * @property {number} landingX - X en la que aterriza.
 * @property {number} direction - DIRECTION.LEFT o DIRECTION.RIGHT.
 * @property {boolean} jumps - true si salta; false si se deja caer.
 * @property {number} cost - Lo que habría andado en ese tiempo, en px.
 */

/**
 * @typedef {object} RouteConfig
 * @property {number} cell - Lado de la celda con la que se lee el terreno, en px.
 * @property {number} launchStep - Separación entre los puntos de salto que se prueban, en px.
 * @typedef {RouteConfig & import('./LeapSimulator.js').LeapConfig} RoutePlannerConfig
 */

/**
 * Busca la ruta más corta entre plataformas para un enemigo que salta (DEV_LOG #048).
 * Los pasos posibles salen de simular sus propios saltos y caídas, así que solo propone los que puede hacer.
 * No guarda estado de ningún enemigo: todos los del mismo tipo comparten el de su nivel.
 */
export class RoutePlanner
{
    /** @type {PlatformMap} */
    #map;

    /** @type {LeapSimulator} */
    #simulator;

    /** @type {RoutePlannerConfig} */
    #config;

    /** @type {Map<Platform, Leap[]>} Pasos que salen de cada plataforma. */
    #leaps;

    /**
     * @param {import('../../../types/contracts.js').TerrainQuery} _terrain - Terreno del nivel. No puede cambiar después.
     * @param {Phaser.Geom.Rectangle} _bounds - Límites del nivel.
     * @param {RoutePlannerConfig} _config
     */
    constructor(_terrain, _bounds, _config)
    {
        this.#config = _config;
        this.#map = new PlatformMap(_terrain, _bounds, _config.cell, _config.body.HEIGHT);
        this.#simulator = new LeapSimulator(this.#map, _config);
        this.#leaps = new Map(this.#map.platforms.map((_platform) => [_platform, this.#findLeaps(_platform)]));
    }

    /**
     * @param {Phaser.Physics.Arcade.Body} _body
     * @returns {Platform | null} Plataforma en la que está, o la que tiene debajo si está en el aire.
     */
    platformUnder(_body)
    {
        return this.#map.platformUnder(_body.left, _body.right, _body.bottom);
    }

    /**
     * Primer paso de la ruta más corta entre dos plataformas distintas (Dijkstra, contando lo que anda entre salto y salto).
     * @param {Platform} _from
     * @param {number} _fromX - Dónde está dentro de la primera.
     * @param {Platform} _to
     * @param {number} _toX - A dónde quiere llegar dentro de la última.
     * @returns {Leap | null} null si no hay ruta.
     */
    firstLeap(_from, _fromX, _to, _toX)
    {
        let best = { cost: Infinity, first: null };
        const pending = new Map([[_from, { x: _fromX, cost: 0, first: null }]]);
        const visited = new Set([_to]);

        while (pending.size > 0)
        {
            const [platform, reached] = [...pending].reduce((_a, _b) => _b[1].cost < _a[1].cost ? _b : _a);
            pending.delete(platform);
            visited.add(platform);

            (this.#leaps.get(platform) ?? []).forEach((_leap) =>
            {
                const cost = reached.cost + Math.abs(_leap.launchX - reached.x) + _leap.cost;
                const first = reached.first ?? _leap;
                if (_leap.to === _to)
                {
                    const total = cost + Math.abs(_toX - _leap.landingX);
                    best = total < best.cost ? { cost: total, first } : best;
                }
                else if (!visited.has(_leap.to) && cost < (pending.get(_leap.to)?.cost ?? Infinity))
                {
                    pending.set(_leap.to, { x: _leap.landingX, cost, first });
                }
            });
        }
        return best.first;
    }

    /**
     * @param {Platform} _platform
     * @returns {Leap[]} Saltos y caídas que llevan a otra plataforma.
     */
    #findLeaps(_platform)
    {
        return [DIRECTION.LEFT, DIRECTION.RIGHT]
            .flatMap((_dir) => [...this.#findJumps(_platform, _dir), this.#findDrop(_platform, _dir)])
            .filter((_leap) => _leap !== null && _leap.to !== _platform);
    }

    /**
     * Prueba a saltar desde toda la plataforma, también asomado a los bordes: si tiene otra justo encima,
     * es la única forma de no darse con ella. Solo valen los saltos que acaban en el mismo sitio
     * aunque salga un poco antes o un poco después: así no falla por un píxel. Los dos puntos de los extremos,
     * ya sin apoyo, solo sirven para esa comprobación.
     * @param {Platform} _platform
     * @param {number} _dir
     * @returns {Leap[]}
     */
    #findJumps(_platform, _dir)
    {
        const jumps = [];
        const overhang = this.#config.body.WIDTH / 2;
        for (let x = _platform.left - overhang; x <= _platform.right + overhang; x += this.#config.launchStep)
        {
            jumps.push(this.#leap(_platform, x, _dir, true));
        }
        return jumps.filter((_jump, _i) => _jump !== null
            && jumps[_i - 1]?.to === _jump.to && jumps[_i + 1]?.to === _jump.to);
    }

    /**
     * @param {Platform} _platform
     * @param {number} _dir
     * @returns {Leap | null} Caída por el borde de ese lado, o null si hay una pared o no acaba en una plataforma.
     */
    #findDrop(_platform, _dir)
    {
        return this.#leap(_platform, _dir > 0 ? _platform.right : _platform.left, _dir, false);
    }

    /**
     * @param {Platform} _platform
     * @param {number} _launchX
     * @param {number} _dir
     * @param {boolean} _jumps
     * @returns {Leap | null}
     */
    #leap(_platform, _launchX, _dir, _jumps)
    {
        const landing = this.#simulator.land(_launchX, _platform.y, _dir, _jumps);
        return landing &&
        {
            to: landing.platform,
            launchX: _launchX,
            landingX: landing.x,
            direction: _dir,
            jumps: _jumps,
            cost: landing.time * this.#config.speed
        };
    }
}
