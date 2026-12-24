/** Tiempo máximo que se simula, en s. De sobra para caer desde lo alto de un nivel. */
const MAX_TIME = 4;

/** @typedef {import('./PlatformMap.js').Platform} Platform */

/**
 * Cómo se mueve el enemigo que se simula.
 * @typedef {object} LeapConfig
 * @property {number} speed - Velocidad horizontal, en px/s. En el aire no cambia.
 * @property {number} jumpForce - Velocidad vertical inicial del salto.
 * @property {number} gravity - Gravedad del mundo.
 * @property {number} fps - Pasos de física por segundo.
 * @property {{WIDTH: number, HEIGHT: number}} body
 */

/**
 * Calcula dónde cae un enemigo si salta, o si se deja caer por un borde, repitiendo la física de Arcade sobre un PlatformMap.
 * Como en el juego, choca con los lados y con el techo, y si aprieta contra un lateral sigue subiendo.
 */
export class LeapSimulator
{
    /** @type {import('./PlatformMap.js').PlatformMap} */
    #map;

    /** @type {LeapConfig} */
    #config;

    /**
     * @param {import('./PlatformMap.js').PlatformMap} _map
     * @param {LeapConfig} _config
     */
    constructor(_map, _config)
    {
        this.#map = _map;
        this.#config = _config;
    }

    /**
     * @param {number} _x - Centro del body al salir.
     * @param {number} _feetY - Altura del suelo del que sale.
     * @param {number} _dir - Dirección horizontal (-1 o 1), que mantiene hasta aterrizar.
     * @param {boolean} _jumps - true si salta; false si anda hasta caerse por el borde.
     * @returns {{ platform: Platform, x: number, time: number } | null} Dónde aterriza y cuánto tarda (en s), o null si no llega a ninguna plataforma.
     */
    land(_x, _feetY, _dir, _jumps)
    {
        const { speed, jumpForce, gravity, fps, body } = this.#config;
        const fits = (_left, _feet) => this.#map.isFree(_left, _feet - body.HEIGHT, body.WIDTH, body.HEIGHT);

        let left = _x - body.WIDTH / 2;
        let feetY = _feetY;
        let velocityY = _jumps ? -jumpForce : 0;
        let isAirborne = _jumps;
        if (!fits(left, feetY))
        {
            return null;
        }

        for (let step = 1; step <= MAX_TIME * fps; step++)
        {
            const nextLeft = left + _dir * speed / fps;
            left = fits(nextLeft, feetY) ? nextLeft : left;

            velocityY += gravity / fps;
            const nextFeetY = feetY + velocityY / fps;
            if (fits(left, nextFeetY))
            {
                feetY = nextFeetY;
                isAirborne = true;
            }
            else if (velocityY > 0 && isAirborne)
            {
                const platform = this.#map.platformUnder(left, left + body.WIDTH, feetY);
                return platform && { platform, x: left + body.WIDTH / 2, time: step / fps };
            }
            else
            {
                velocityY = 0;
            }
        }
        return null;
    }
}
