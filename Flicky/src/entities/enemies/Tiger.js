import { ANIM_KEYS, ASSET_KEYS, PHYSICS, TIGER, TIGER_MODE } from '../../core/constants.js';
import { BaseEnemy } from './BaseEnemy.js';

/**
 * Enemigo perseguidor (DEV_LOG #021). Mientras está ACTIVE tiene su propia FSM:
 * - PATROL: anda y se gira en paredes y bordes.
 * - CHASE: va hacia el objetivo; salta a una repisa si el objetivo está más arriba
 *   y se deja caer por el borde si está más abajo.
 *
 * Decide cada TIGER.DECISION_MS (no en cada frame) y a veces se despista (TIGER.MISTAKE_CHANCE),
 * para que se le pueda esquivar. Necesita un objetivo (`setTarget`) y el terreno (`setTerrain`):
 * sin terreno no detecta bordes ni repisas, solo persigue en horizontal.
 */
export class Tiger extends BaseEnemy
{
    /** @type {string} */
    #mode = TIGER_MODE.PATROL;

    /** Tiempo acumulado desde la última decisión. Solo avanza en ACTIVE, así que se pausa durante el stun. */
    #decisionElapsed = TIGER.DECISION_MS;

    /** En CHASE, con el objetivo más abajo: los bordes no lo giran y se deja caer. */
    #dropping = false;

    /** En CHASE, con el objetivo más arriba: busca en cada frame una repisa a la que saltar. */
    #climbing = false;

    /** Altura que alcanza al saltar (física del tiro vertical). */
    static #JUMP_HEIGHT = TIGER.JUMP_FORCE ** 2 / (2 * PHYSICS.GRAVITY);

    /** Altura máxima de una repisa a la que intenta saltar (con margen para que los pies la superen). */
    static #MAX_LEDGE_HEIGHT = Tiger.#JUMP_HEIGHT - TIGER.JUMP_MARGIN;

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
        this.#move();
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
     * Actualiza el modo y, en CHASE, elige dirección (solo en el suelo) y si quiere subir o bajar (salvo si se despista).
     */
    #decide()
    {
        this.#updateMode();
        if (this.#mode !== TIGER_MODE.CHASE)
        {
            this.#dropping = false;
            this.#climbing = false;
            return;
        }
        if (Math.random() < TIGER.MISTAKE_CHANCE)
        {
            return;
        }

        const dx = this.target.body.center.x - this.body.center.x;
        const dy = this.target.body.bottom - this.body.bottom;

        //En el aire mantiene la dirección: si no, abortaría los saltos a medias
        if (Math.abs(dx) > TIGER.CHASE_DEADZONE_X && this.isOnGround())
        {
            this.direction = Math.sign(dx);
        }
        this.#dropping = dy > TIGER.SAME_LEVEL_Y;
        this.#climbing = dy < -TIGER.SAME_LEVEL_Y;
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
     * Movimiento de cada frame. En el suelo salta si quiere subir y hay repisa, y se gira por pared
     * o por borde (salvo si se está dejando caer). En el aire no se gira: así aprieta contra
     * el lateral de la plataforma a la que salta y sube a ella.
     */
    #move()
    {
        const grounded = this.isOnGround() && this.body.velocity.y >= 0;
        if (grounded && this.#climbing && this.#canJumpToLedgeAhead())
        {
            this.setVelocityY(-TIGER.JUMP_FORCE);
        }
        else if (grounded && (this.isBlockedAhead() || (this.isEdgeAhead() && !this.#dropping)))
        {
            this.direction = -this.direction;
        }

        const speed = this.#mode === TIGER_MODE.CHASE ? TIGER.CHASE_SPEED : TIGER.SPEED;
        this.moveHorizontally(this.direction, speed);
    }

    /**
     * Mira si puede saltar a una repisa que tiene delante. Se llama en cada frame mientras quiere subir,
     * así salta justo cuando la repisa entra en la sonda y le da tiempo a subir antes de llegar a ella.
     * Necesita la columna libre sobre él y justo delante, para no darse con la cabeza contra la plataforma.
     * @returns {boolean} true si hay repisa alcanzable y nada encima que se lo impida.
     */
    #canJumpToLedgeAhead()
    {
        if (!this.terrain)
        {
            return false;
        }

        const front = this.direction > 0 ? this.body.right : this.body.left;
        return this.#hasLedgeAt(front + this.direction * TIGER.PROBE.LEDGE_AHEAD_X)
            && this.#isColumnClear(this.body.center.x)
            && this.#isColumnClear(front + this.direction * TIGER.PROBE.CLEARANCE_AHEAD_X);
    }

    /**
     * Barre hacia arriba desde LEDGE_MIN_Y hasta la altura máxima de repisa y busca un punto sólido con hueco encima.
     * @param {number} _x - X (mundo) de la columna a barrer.
     * @returns {boolean}
     */
    #hasLedgeAt(_x)
    {
        const feetY = this.body.bottom;
        for (let height = TIGER.PROBE.LEDGE_MIN_Y; height <= Tiger.#MAX_LEDGE_HEIGHT; height += TIGER.PROBE.STEP_Y)
        {
            const y = feetY - height;
            if (this.terrain.isSolidAt(_x, y) && !this.terrain.isSolidAt(_x, y - TIGER.PROBE.STEP_Y))
            {
                return true;
            }
        }
        return false;
    }

    /**
     * Comprueba que sobre la cabeza no haya nada sólido en toda la altura del salto.
     * @param {number} _x - X (mundo) de la columna.
     * @returns {boolean}
     */
    #isColumnClear(_x)
    {
        for (let rise = TIGER.PROBE.STEP_Y; rise <= Tiger.#JUMP_HEIGHT; rise += TIGER.PROBE.STEP_Y)
        {
            if (this.terrain.isSolidAt(_x, this.body.top - rise))
            {
                return false;
            }
        }
        return true;
    }
}
