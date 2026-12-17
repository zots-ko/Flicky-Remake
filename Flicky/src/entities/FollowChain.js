import { CHIRP } from '../core/constants.js';
import { EVENTS } from '../core/events.js';
import { LeaderTrail } from './LeaderTrail.js';

/** @typedef {import('../types/contracts.js').Target} Target */
/** @typedef {import('../types/contracts.js').Follower} Follower */

/**
 * Fila de Chirps detrás de un líder (DEV_LOG #028 y #030). Su única responsabilidad es la fila:
 * quién está, en qué orden, a qué punto de la estela va cada uno y los eventos de la fila.
 * Guardar el camino del líder es cosa de LeaderTrail. Los miembros solo tienen que cumplir el contrato
 * Follower (`types/contracts.js`), que cumple Chirp.
 *
 * El seguidor i (desde 0) va al punto de la estela (i + 1) · CHIRP.SPACING_STEPS puntos atrás.
 * Con el líder en movimiento, eso deja CHIRP.SPACING_STEPS · CHIRP.TRAIL_STEP px entre chirps;
 * con el líder quieto, la estela avanza hacia él y la fila lo alcanza en orden y se apila sobre él.
 *
 * Solo lee la posición del líder (contrato Target): no modifica al Player.
 * No es un GameObject: la escena llama a `update()` en cada frame.
 */
export class FollowChain
{
    /** @type {Target} */
    #leader;

    /** @type {Phaser.Events.EventEmitter} */
    #emitter;

    /** @type {Follower[]} */
    #followers = [];

    /** Camino del líder: los puntos que necesita el último seguidor posible, más el actual. */
    #trail = new LeaderTrail(
    {
        size: CHIRP.MAX_FOLLOWERS * CHIRP.SPACING_STEPS + 1,
        step: CHIRP.TRAIL_STEP,
        gatherSpeed: CHIRP.GATHER_SPEED,
        stillSpeed: CHIRP.STILL_SPEED
    });

    /**
     * @param {Target} _leader - A quién sigue la fila (el Player o el StubTarget).
     * @param {Phaser.Events.EventEmitter} _emitter - Por dónde se emiten los eventos (el `scene.events` de la escena).
     */
    constructor(_leader, _emitter)
    {
        this.#emitter = _emitter;
        this.setLeader(_leader);
    }

    /**
     * @returns {number} Número de Chirps en la fila.
     */
    get count()
    {
        return this.#followers.length;
    }

    /**
     * Cambia de líder y reinicia la estela en su posición (p. ej. al reaparecer el jugador).
     * @param {Target} _leader - Nuevo líder.
     */
    setLeader(_leader)
    {
        this.#leader = _leader;
        if (_leader?.body)
        {
            this.#trail.reset(_leader.body.center.x, _leader.body.bottom);
        }
    }

    /**
     * Pone un Chirp al final de la fila.
     * @param {Follower} _chirp - Chirp que se une.
     * @returns {boolean} false si la fila está llena o el Chirp no se puede unir (no está en IDLE).
     * @fires EVENTS.CHIRP_JOINED payload: (chirp: Chirp, count: number)
     */
    add(_chirp)
    {
        if (this.count >= CHIRP.MAX_FOLLOWERS || !_chirp.canJoin())
        {
            return false;
        }
        this.#followers.push(_chirp);
        _chirp.follow();
        this.#emitter.emit(EVENTS.CHIRP_JOINED, _chirp, this.count);
        return true;
    }

    /**
     * @param {Follower} _chirp
     * @returns {number} Posición del Chirp en la fila (0 = el primero tras el líder) o −1 si no está.
     */
    indexOf(_chirp)
    {
        return this.#followers.indexOf(_chirp);
    }

    /**
     * Dispersa desde el Chirp `_index` hasta el final; los anteriores se quedan en la fila.
     * @param {number} _index - Primer Chirp que sale de la fila.
     * @param {number} _fromX - X de lo que los dispersa: salen despedidos en dirección contraria.
     * @returns {number} Chirps dispersados (0 si el índice no es válido).
     * @fires EVENTS.CHIRPS_SCATTERED payload: (n: number, remaining: number)
     */
    scatterFrom(_index, _fromX)
    {
        if (_index < 0 || _index >= this.count)
        {
            return 0;
        }
        const scattered = this.#followers.splice(_index);
        scattered.forEach((_chirp) => _chirp.scatter(_fromX));
        this.#emitter.emit(EVENTS.CHIRPS_SCATTERED, scattered.length, this.count);
        return scattered.length;
    }

    /**
     * Entrega toda la fila. Con la fila vacía no hace nada ni emite.
     * @returns {number} Chirps entregados.
     * @fires EVENTS.CHIRPS_DELIVERED payload: (n: number)
     */
    deliverAll()
    {
        if (this.count === 0)
        {
            return 0;
        }
        const delivered = this.#followers.splice(0);
        delivered.forEach((_chirp) => _chirp.deliver());
        this.#emitter.emit(EVENTS.CHIRPS_DELIVERED, delivered.length);
        return delivered.length;
    }

    /**
     * Actualiza la estela con el centro y los pies del líder y mueve a cada seguidor hacia su punto.
     * La escena lo llama en su `update()`. Si el líder ya no existe, no hace nada.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    update(_delta)
    {
        if (!this.#leader?.body)
        {
            return;
        }
        //Si algo destruye un Chirp de la fila desde fuera, deja de contar
        this.#followers = this.#followers.filter((_chirp) => _chirp.active);

        //Se usa el body: en scene.update() ya está al día, el sprite todavía no (DEV_LOG #029)
        this.#trail.update(this.#leader.body.center.x, this.#leader.body.bottom, _delta);
        this.#followers.forEach((_chirp, _i) =>
        {
            const point = this.#trail.pointAt((_i + 1) * CHIRP.SPACING_STEPS);
            _chirp.moveTowards(point.x, point.y, _delta);
        });
    }
}
