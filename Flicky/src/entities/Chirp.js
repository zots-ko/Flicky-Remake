import { ASSET_KEYS, CHIRP, CHIRP_STATE, DIRECTION, SPRITESHEETS } from '../core/constants.js';

/**
 * Personaje que espera en el nivel y se une a la fila del jugador (DEV_LOG #028). No es un enemigo.
 * Estados (aiState):
 * - IDLE: da saltitos en el sitio; se puede recoger.
 * - FOLLOWING: sin gravedad ni colisión con el terreno; FollowChain le dice adónde ir.
 * - SCATTERED: sale despedido y vuelve a IDLE al tocar el suelo.
 * - DELIVERED: entregado en la salida; se destruye.
 *
 * No crea colliders: la escena los registra y usa `canJoin()` y `collidesWithTerrain()` como processCallback.
 * Cumple el contrato Follower (`types/contracts.js`) que usa FollowChain.
 */
export class Chirp extends Phaser.Physics.Arcade.Sprite
{
    /** @type {string} */
    #aiState = CHIRP_STATE.IDLE;

    /** Tiempo en el suelo desde el último saltito. */
    #hopElapsed = 0;

    /** Tiempo en el suelo hasta el próximo saltito. */
    #hopDelay = 0;

    /** Distancia del origen del sprite al centro horizontal y a los pies del body (la estela guarda esos puntos). */
    #bodyCenterOffsetX = 0;
    #feetOffsetY = 0;

    /**
     * @param {Phaser.Scene} _scene - Escena a la que se añade.
     * @param {number} _x - Posición X inicial.
     * @param {number} _y - Posición Y inicial.
     */
    constructor(_scene, _x, _y)
    {
        super(_scene, _x, _y, ASSET_KEYS.CHIRP, SPRITESHEETS.CHIRP.FRAME);
        _scene.add.existing(this);
        _scene.physics.add.existing(this);

        this.body.setSize(CHIRP.BODY.WIDTH, CHIRP.BODY.HEIGHT);
        this.body.setOffset(CHIRP.BODY.OFFSET_X, CHIRP.BODY.OFFSET_Y);

        this.#bodyCenterOffsetX = CHIRP.BODY.OFFSET_X + CHIRP.BODY.WIDTH / 2 - this.displayWidth * this.originX;
        this.#feetOffsetY = CHIRP.BODY.OFFSET_Y + CHIRP.BODY.HEIGHT - this.displayHeight * this.originY;

        this.#scheduleHop();
        //Empieza a mitad de espera, al azar, para que los Chirps no salten sincronizados
        this.#hopElapsed = Phaser.Math.Between(0, this.#hopDelay);
    }

    /**
     * Estado de IA actual (CHIRP_STATE). Solo lectura.
     * @returns {string}
     */
    get aiState()
    {
        return this.#aiState;
    }

    /**
     * @returns {boolean} true si se puede unir a la fila (solo en IDLE). La escena lo usa como processCallback.
     */
    canJoin()
    {
        return this.#aiState === CHIRP_STATE.IDLE;
    }

    /**
     * @returns {boolean} true si choca con el terreno. En la fila (o entregado) lo atraviesa,
     * porque sigue la estela del líder. La escena lo usa como processCallback del collider con el terreno.
     */
    collidesWithTerrain()
    {
        return this.#aiState === CHIRP_STATE.IDLE || this.#aiState === CHIRP_STATE.SCATTERED;
    }

    /**
     * Pasa a FOLLOWING: deja de tener gravedad y velocidad propias. Lo llama FollowChain.add.
     */
    follow()
    {
        this.#aiState = CHIRP_STATE.FOLLOWING;
        this.body.setAllowGravity(false);
        this.setVelocity(0, 0);
    }

    /**
     * Avanza hacia un punto de la estela, a CHIRP.CATCH_UP_SPEED como máximo, y mira hacia donde va.
     * Coloca el centro horizontal y los pies del body en ese punto. Lo llama FollowChain.update.
     * @param {number} _x - X del punto (centro horizontal del body del líder).
     * @param {number} _feetY - Y del punto (pies del líder).
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    moveTowards(_x, _feetY, _delta)
    {
        const dx = (_x - this.#bodyCenterOffsetX) - this.x;
        const dy = (_feetY - this.#feetOffsetY) - this.y;
        const distance = Math.hypot(dx, dy);
        const maxStep = CHIRP.CATCH_UP_SPEED * _delta / 1000;
        const ratio = distance > maxStep ? maxStep / distance : 1;

        this.setPosition(this.x + dx * ratio, this.y + dy * ratio);
        if (dx !== 0)
        {
            this.setFlipX(dx < 0);
        }
    }

    /**
     * Pasa a SCATTERED: sale despedido en dirección contraria a `_awayFromX`, con algo de variación aleatoria.
     * @param {number} _awayFromX - X de lo que lo dispersa (un enemigo o el jugador golpeado).
     */
    scatter(_awayFromX)
    {
        const direction = this.x >= _awayFromX ? DIRECTION.RIGHT : DIRECTION.LEFT;
        this.#aiState = CHIRP_STATE.SCATTERED;
        this.body.setAllowGravity(true);
        this.setVelocity(
            direction * CHIRP.SCATTER_SPEED_X * this.#randomSpread(),
            -CHIRP.SCATTER_SPEED_Y * this.#randomSpread()
        );
        this.setFlipX(direction < 0);
    }

    /**
     * Pasa a DELIVERED y se destruye. Lo llama FollowChain.deliverAll.
     */
    deliver()
    {
        this.#aiState = CHIRP_STATE.DELIVERED;
        this.destroy();
    }

    /**
     * IDLE: saltitos cada cierto tiempo en el suelo. SCATTERED: vuelve a IDLE al aterrizar.
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    preUpdate(_time, _delta)
    {
        super.preUpdate(_time, _delta);

        if (this.#aiState === CHIRP_STATE.SCATTERED && this.#isLanded())
        {
            this.#aiState = CHIRP_STATE.IDLE;
            this.setVelocityX(0);
            this.#scheduleHop();
        }
        else if (this.#aiState === CHIRP_STATE.IDLE && this.#isLanded())
        {
            this.#updateHop(_delta);
        }
    }

    /**
     * Cuenta el tiempo en el suelo y salta al llegar al plazo, mirando a un lado al azar.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    #updateHop(_delta)
    {
        this.#hopElapsed += _delta;
        if (this.#hopElapsed < this.#hopDelay)
        {
            return;
        }
        this.setFlipX(Phaser.Math.RND.pick([DIRECTION.LEFT, DIRECTION.RIGHT]) < 0);
        this.setVelocityY(-CHIRP.IDLE_HOP_FORCE);
        this.#scheduleHop();
    }

    /** Reinicia la espera hasta el próximo saltito. */
    #scheduleHop()
    {
        this.#hopElapsed = 0;
        this.#hopDelay = CHIRP.IDLE_HOP_MS + Phaser.Math.Between(0, CHIRP.IDLE_HOP_JITTER_MS);
    }

    /**
     * Usa solo `blocked`, como BaseEnemy (DEV_LOG #018): los solapes también activan `touching`.
     * Exige no estar subiendo, para no contar como aterrizaje el frame en que sale despedido.
     * @returns {boolean} true si está apoyado en el terreno o en el límite del mundo.
     */
    #isLanded()
    {
        return this.body.blocked.down && this.body.velocity.y >= 0;
    }

    /** @returns {number} Factor aleatorio en [1 − SCATTER_SPREAD, 1 + SCATTER_SPREAD]. */
    #randomSpread()
    {
        return 1 + Phaser.Math.FloatBetween(-CHIRP.SCATTER_SPREAD, CHIRP.SCATTER_SPREAD);
    }
}
