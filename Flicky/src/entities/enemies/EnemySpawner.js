import { SPAWN_STATE, SPAWNER } from '../../core/constants.js';
import { EVENTS } from '../../core/events.js';

/** @typedef {import('./BaseEnemy.js').BaseEnemy} BaseEnemy */
/** @typedef {import('../../types/contracts.js').SpawnIndicator} SpawnIndicator */
/** @typedef {import('../../types/contracts.js').SpawnPoint} SpawnPoint */
/** @typedef {import('../../types/contracts.js').Target} Target */

/**
 * @typedef {object} EnemySpawnerConfig
 * @property {SpawnPoint[]} points - Puntos de aparición de la ronda.
 * @property {import('./EnemyFactory.js').EnemyFactory} factory - Crea los enemigos a partir de su tipo.
 * @property {Phaser.Events.EventEmitter} emitter - Por dónde se emite ENEMY_SPAWNED (el `scene.events` de la escena).
 * @property {(enemy: BaseEnemy) => void} onSpawn - La escena mete al enemigo en su grupo y le inyecta objetivo y terreno.
 * @property {Target | null} [target] - Jugador, para no hacer aparecer a nadie a su lado.
 * @property {(point: SpawnPoint) => SpawnIndicator} [createGate] - Crea lo que muestra el estado de cada punto.
 * @property {typeof SPAWNER} [settings] - Tiempos, distancia segura y máximo de vivos.
 */

/**
 * @typedef {object} SpawnSlot
 * @property {SpawnPoint} point
 * @property {SpawnIndicator} [gate]
 * @property {string} state - SPAWN_STATE.
 * @property {number} elapsed - Tiempo en el estado actual, en ms.
 * @property {number} delay - Espera antes del aviso, en ms (solo cuenta en WAITING).
 * @property {BaseEnemy | null} enemy
 */

/**
 * Decide cuándo y dónde aparece cada enemigo (DEV_LOG #046). Cada punto repite su ciclo:
 * WAITING (espera) → WARNING (aviso) → OCCUPIED (su enemigo existe) → WAITING.
 *
 * Sabe que un enemigo ha muerto porque deja de estar `active`; no escucha eventos, así que no hay listeners que quitar.
 * Un enemigo aturdido sigue ocupando su punto.
 *
 * No es un GameObject: la escena llama a `update()` en cada frame, y por eso en pausa el tiempo no avanza.
 * Empieza parado: el nivel llama a `start()` y `stop()` según la ronda.
 */
export class EnemySpawner
{
    /** @type {SpawnSlot[]} */
    #slots;

    /** @type {EnemySpawnerConfig} */
    #config;

    /** @type {typeof SPAWNER} */
    #settings;

    /** @type {Target | null} */
    #target;

    #running = false;

    /**
     * @param {EnemySpawnerConfig} _config
     * @throws {Error} Si algún punto pide un tipo de enemigo que la fábrica no conoce.
     */
    constructor(_config)
    {
        this.#config = _config;
        this.#settings = _config.settings ?? SPAWNER;
        this.#target = _config.target ?? null;

        const unknown = _config.points.find((_point) => !_config.factory.has(_point.enemyType));
        if (unknown)
        {
            throw new Error(`EnemySpawner: tipo de enemigo desconocido "${unknown.enemyType}" en (${unknown.x}, ${unknown.y})`);
        }

        this.#slots = _config.points.map((_point) =>
        ({
            point: _point,
            gate: _config.createGate?.(_point),
            state: SPAWN_STATE.WAITING,
            elapsed: 0,
            delay: 0,
            enemy: null
        }));
    }

    /** @returns {boolean} true entre `start()` y `stop()`. */
    get isRunning()
    {
        return this.#running;
    }

    /** @returns {number} Enemigos creados por este spawner que siguen existiendo. */
    get aliveCount()
    {
        return this.#slots.filter((_slot) => _slot.enemy?.active).length;
    }

    /**
     * Cambia el jugador del que hay que mantener la distancia (p. ej. si se vuelve a crear al reaparecer).
     * @param {Target | null} _target - Sin objetivo no se comprueba la distancia.
     */
    setTarget(_target)
    {
        this.#target = _target;
    }

    /**
     * Empieza la ronda: cada punto vacío espera su tiempo inicial. Los que tienen un enemigo vivo siguen ocupados.
     * Si ya estaba en marcha, no hace nada.
     */
    start()
    {
        if (this.#running)
        {
            return;
        }
        this.#running = true;
        this.#slots
            .filter((_slot) => !_slot.enemy?.active)
            .forEach((_slot) => this.#wait(_slot, _slot.point.firstDelayMs ?? this.#settings.FIRST_DELAY_MS));
    }

    /**
     * Detiene las apariciones y cancela los avisos. Los enemigos vivos se quedan.
     */
    stop()
    {
        this.#running = false;
        this.#slots
            .filter((_slot) => _slot.state === SPAWN_STATE.WARNING)
            .forEach((_slot) => this.#wait(_slot, 0));
    }

    /**
     * Avanza el ciclo de todos los puntos. La escena lo llama en su `update()`.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    update(_delta)
    {
        if (!this.#running)
        {
            return;
        }
        this.#slots.forEach((_slot) => this.#advance(_slot, _delta));
        this.#startWarnings();
    }

    /**
     * Para el spawner y destruye sus puertas. Solo hace falta si se cambia de ronda sin reiniciar la escena.
     */
    destroy()
    {
        this.stop();
        this.#slots.forEach((_slot) => _slot.gate?.destroy());
        this.#slots = [];
    }

    /**
     * @param {SpawnSlot} _slot
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    #advance(_slot, _delta)
    {
        _slot.elapsed += _delta;
        if (_slot.state === SPAWN_STATE.OCCUPIED && !_slot.enemy.active)
        {
            this.#wait(_slot, this.#settings.RESPAWN_MS);
        }
        else if (_slot.state === SPAWN_STATE.WARNING
            && _slot.elapsed >= this.#settings.WARNING_MS && this.#isSafe(_slot.point))
        {
            this.#spawn(_slot);
        }
    }

    /**
     * Empieza el aviso de los puntos que ya han esperado, mientras haya cupo.
     * Los avisos cuentan como vivos; si no caben todos, va antes el que lleva más tiempo listo.
     */
    #startWarnings()
    {
        const waiting = this.#slots.filter((_slot) => _slot.state === SPAWN_STATE.WAITING);
        const room = Math.max(0, this.#settings.MAX_ALIVE - (this.#slots.length - waiting.length));
        const overdue = (_slot) => _slot.elapsed - _slot.delay;

        waiting
            .filter((_slot) => overdue(_slot) >= 0 && this.#isSafe(_slot.point))
            .sort((_a, _b) => overdue(_b) - overdue(_a))
            .slice(0, room)
            .forEach((_slot) => this.#changeState(_slot, SPAWN_STATE.WARNING));
    }

    /**
     * Crea el enemigo de un punto y se lo entrega a la escena.
     * @param {SpawnSlot} _slot
     * @fires EVENTS.ENEMY_SPAWNED payload: (enemy: BaseEnemy)
     */
    #spawn(_slot)
    {
        const { enemyType, x, y, direction } = _slot.point;
        const enemy = this.#config.factory.create(enemyType, x, y);
        if (direction)
        {
            enemy.flipToDirection(direction);
        }
        _slot.enemy = enemy;
        this.#changeState(_slot, SPAWN_STATE.OCCUPIED);
        this.#config.onSpawn(enemy);
        this.#config.emitter.emit(EVENTS.ENEMY_SPAWNED, enemy);
    }

    /**
     * Deja un punto vacío, a la espera del siguiente aviso.
     * @param {SpawnSlot} _slot
     * @param {number} _delay - Tiempo de espera en ms.
     */
    #wait(_slot, _delay)
    {
        _slot.enemy = null;
        _slot.delay = _delay;
        this.#changeState(_slot, SPAWN_STATE.WAITING);
    }

    /**
     * @param {SpawnSlot} _slot
     * @param {string} _state - Uno de SPAWN_STATE.
     */
    #changeState(_slot, _state)
    {
        _slot.state = _state;
        _slot.elapsed = 0;
        _slot.gate?.showState(_state);
    }

    /**
     * Mide de pies a pies: en el mismo nivel cuenta solo la distancia horizontal.
     * @param {SpawnPoint} _point
     * @returns {boolean} true si el jugador está a SAFE_DISTANCE o más, o si no hay jugador.
     */
    #isSafe(_point)
    {
        const body = this.#target?.body;
        return !body
            || Phaser.Math.Distance.Between(body.center.x, body.bottom, _point.x, _point.y) >= this.#settings.SAFE_DISTANCE;
    }
}
