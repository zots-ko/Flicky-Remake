import { ANIM_KEYS, ASSET_KEYS, PHYSICS, TIGER, TIGER_MODE } from '../../core/constants.js';
import { BaseEnemy } from './BaseEnemy.js';
import { RoutePlanner } from './behaviours/RoutePlanner.js';

/** @typedef {import('./behaviours/PlatformMap.js').Platform} Platform */
/** @typedef {import('./behaviours/RoutePlanner.js').Leap} Leap */

/**
 * Enemigo perseguidor (DEV_LOG #021 y #048). Mientras está ACTIVE tiene su propia FSM:
 * - PATROL: anda y se gira en paredes y bordes.
 * - CHASE: en la misma plataforma va hacia el objetivo; si está en otra, salta o se deja caer
 *   de plataforma en plataforma por la ruta más corta (RoutePlanner).
 *
 * Decide cada TIGER.DECISION_MS (no en cada frame) y a veces se despista (TIGER.MISTAKE_CHANCE),
 * para que se le pueda esquivar. Necesita un objetivo (`setTarget`) y el terreno (`setTerrain`):
 * sin terreno no detecta bordes ni otras plataformas, solo persigue en horizontal.
 */
export class Tiger extends BaseEnemy
{
    /** @type {string} */
    #mode = TIGER_MODE.PATROL;

    /** Tiempo acumulado desde la última decisión. Solo avanza en ACTIVE, así que se pausa durante el stun. */
    #decisionElapsed = TIGER.DECISION_MS;

    /** @type {Leap | null} En CHASE, siguiente salto o caída de la ruta hacia el objetivo. */
    #leap = null;

    /** @type {Platform | null} En CHASE, última plataforma en la que se ha apoyado el objetivo. */
    #targetPlatform = null;

    /** @type {WeakMap<import('../../types/contracts.js').TerrainQuery, RoutePlanner>} Un planificador por nivel, común a todos los Tigers. */
    static #PLANNERS = new WeakMap();

    /**
     * @param {Phaser.Scene} _scene - Escena a la que se añade.
     * @param {number} _x - Posición X inicial.
     * @param {number} _y - Posición Y inicial.
     */
    constructor(_scene, _x, _y)
    {
        super(_scene, _x, _y,
        {
            texture: ASSET_KEYS.TIGER,
            anims: { move: ANIM_KEYS.TIGER_RUN },
            stats: { speed: TIGER.SPEED, health: TIGER.HEALTH },
            body:
            {
                width: TIGER.BODY.WIDTH,
                height: TIGER.BODY.HEIGHT,
                offsetX: TIGER.BODY.OFFSET_X,
                offsetY: TIGER.BODY.OFFSET_Y
            }
        });
    }

    /**
     * Modo actual de la FSM interna (TIGER_MODE). Solo lectura; útil para depurar.
     * @returns {string}
     */
    get mode()
    {
        return this.#mode;
    }

    /**
     * Decide cada TIGER.DECISION_MS y se mueve en cada frame.
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    updateBehaviour(_time, _delta)
    {
        this.#decisionElapsed += _delta;
        if (this.#decisionElapsed >= TIGER.DECISION_MS)
        {
            this.#decisionElapsed = 0;
            this.#decide();
        }
        this.#move(_delta);
    }

    /**
     * Al recuperarse del stun decide en el siguiente frame, para retomar la persecución enseguida.
     */
    onRecovered()
    {
        super.onRecovered();
        this.#decisionElapsed = TIGER.DECISION_MS;
    }

    /**
     * Actualiza el modo y, en CHASE, elige el siguiente paso hacia el objetivo (salvo si se despista).
     * En el aire no decide nada: si cambiara de dirección, abortaría los saltos a medias.
     */
    #decide()
    {
        this.#updateMode();
        if (this.#mode !== TIGER_MODE.CHASE)
        {
            this.#leap = null;
            this.#targetPlatform = null;
            return;
        }
        if (!this.isOnGround() || Math.random() < TIGER.MISTAKE_CHANCE)
        {
            return;
        }

        this.#leap = this.#planLeap();
        const dx = this.target.body.center.x - this.body.center.x;
        if (!this.#leap && Math.abs(dx) > TIGER.CHASE_DEADZONE_X)
        {
            this.direction = Math.sign(dx);
        }
    }

    /**
     * @returns {Leap | null} Primer paso de la ruta hacia el objetivo, o null si están en la misma plataforma o no hay ruta.
     */
    #planLeap()
    {
        const planner = this.#getPlanner();
        if (!planner)
        {
            return null;
        }
        //Mientras el objetivo salta sigue contando la plataforma de la que ha salido: aún no se sabe dónde caerá
        if (this.target.body.blocked.down || !this.#targetPlatform)
        {
            this.#targetPlatform = planner.platformUnder(this.target.body);
        }
        const platform = planner.platformUnder(this.body);
        if (!platform || !this.#targetPlatform || platform === this.#targetPlatform)
        {
            return null;
        }
        return planner.firstLeap(platform, this.body.center.x, this.#targetPlatform, this.target.body.center.x);
    }

    /**
     * @returns {RoutePlanner | null} Planificador del terreno inyectado (se crea la primera vez que un Tiger persigue en él), o null si no hay terreno.
     */
    #getPlanner()
    {
        if (this.terrain && !Tiger.#PLANNERS.has(this.terrain))
        {
            Tiger.#PLANNERS.set(this.terrain, new RoutePlanner(this.terrain, this.body.customBoundsRectangle,
            {
                cell: TIGER.ROUTE.CELL,
                launchStep: TIGER.ROUTE.LAUNCH_STEP,
                fps: TIGER.ROUTE.FPS,
                speed: TIGER.CHASE_SPEED,
                jumpForce: TIGER.JUMP_FORCE,
                gravity: PHYSICS.GRAVITY,
                body: TIGER.BODY
            }));
        }
        return Tiger.#PLANNERS.get(this.terrain) ?? null;
    }

    /**
     * PATROL → CHASE si el objetivo entra en DETECT_X/Y; CHASE → PATROL si sale de LOSE_X/Y o desaparece.
     */
    #updateMode()
    {
        if (!this.target?.body)
        {
            this.#mode = TIGER_MODE.PATROL;
            return;
        }

        const dx = Math.abs(this.target.body.center.x - this.body.center.x);
        const dy = Math.abs(this.target.body.bottom - this.body.bottom);

        if (this.#mode === TIGER_MODE.PATROL && dx <= TIGER.DETECT_X && dy <= TIGER.DETECT_Y)
        {
            this.#mode = TIGER_MODE.CHASE;
        }
        else if (this.#mode === TIGER_MODE.CHASE && (dx > TIGER.LOSE_X || dy > TIGER.LOSE_Y))
        {
            this.#mode = TIGER_MODE.PATROL;
        }
    }

    /**
     * Movimiento de cada frame. En el suelo sigue la ruta, si la hay; si no, se gira en paredes y bordes.
     * En el aire no se gira: así aprieta contra el lateral de la plataforma a la que salta y sube a ella.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    #move(_delta)
    {
        const speed = this.#mode === TIGER_MODE.CHASE ? TIGER.CHASE_SPEED : TIGER.SPEED;
        if (!this.isOnGround() || this.body.velocity.y < 0)
        {
            this.#leap = null;  //Ya ha saltado o se ha dejado caer
        }
        else if (this.#leap)
        {
            this.#followLeap(speed * _delta / 1000);
        }
        else if (this.isBlockedAhead() || this.isEdgeAhead())
        {
            this.direction = -this.direction;
        }
        this.moveHorizontally(this.direction, speed);
    }

    /**
     * Va hasta el punto de salto y salta, o sigue recto hasta caerse por el borde.
     * @param {number} _distance - Lo que avanza en este frame, en px.
     */
    #followLeap(_distance)
    {
        const { launchX, direction, jumps } = this.#leap;
        const offset = launchX - this.body.center.x;
        if (!jumps)
        {
            this.direction = direction;
        }
        //Con pocos FPS avanza a saltos: el frame más cercano al punto queda como mucho a medio avance
        else if (Math.abs(offset) > Math.max(TIGER.ROUTE.LAUNCH_TOLERANCE, _distance / 2))
        {
            this.direction = Math.sign(offset);
        }
        else
        {
            this.x += offset;   //Sale del punto exacto que se ha simulado
            this.direction = direction;
            this.setVelocityY(-TIGER.JUMP_FORCE);
        }
    }
}
