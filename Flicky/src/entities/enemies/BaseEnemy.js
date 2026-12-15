import { ENEMY, ENEMY_STATE } from '../../core/constants.js';
import { EVENTS } from '../../core/events.js';

/**
 * @typedef {object} EnemyAnims
 * @property {string} move - Clave de la animación de movimiento (obligatoria).
 * @property {string} [stunned] - Clave de la animación de aturdido. Si no hay, se usa ENEMY.STUN_TINT.
 */

/**
 * @typedef {object} EnemyStats
 * @property {number} speed - Velocidad horizontal en px/s.
 * @property {number} health - Vida inicial.
 */

/**
 * @typedef {object} EnemyBody
 * @property {number} width
 * @property {number} height
 * @property {number} offsetX
 * @property {number} offsetY
 */

/**
 * @typedef {object} EnemyConfig
 * @property {string} texture - Clave de la textura o spritesheet.
 * @property {number} [frame] - Frame inicial.
 * @property {EnemyAnims} anims
 * @property {EnemyStats} stats
 * @property {EnemyBody} [body] - Tamaño y desplazamiento del body. Si no hay, se usa el del frame.
 */

/**
 * Contrato *Target*: cualquier Arcade Sprite. Los enemigos solo leen `x`, `y` y `body`.
 * @typedef {Phaser.Physics.Arcade.Sprite} Target
 */

/**
 * @interface Stunnable
 * Algo que se puede aturdir durante un tiempo.
 * @function stun
 * @param {number} ms
 */

/**
 * @interface Damageable
 * Algo que puede recibir daño.
 * @function takeDamage
 * @param {number} amount
 */

/**
 * Clase base de todos los enemigos. Resuelve lo común: física, estado de IA,
 * aturdimiento, daño y muerte. La IA concreta va en el hook `updateBehaviour`,
 * que solo se llama mientras el enemigo está ACTIVE (template method).
 *
 * No crea colliders ni busca dependencias en la escena: la escena registra
 * colisiones y solapes, y el objetivo se inyecta con `setTarget()`.
 *
 * @implements {Stunnable}
 * @implements {Damageable}
 */
export class BaseEnemy extends Phaser.Physics.Arcade.Sprite
{
    /** @type {string} */
    #aiState = ENEMY_STATE.ACTIVE;

    /** @type {Phaser.Time.TimerEvent | null} */
    #stunTimer = null;

    /**
     * @param {Phaser.Scene} _scene - Escena a la que se añade.
     * @param {number} _x - Posición X inicial.
     * @param {number} _y - Posición Y inicial.
     * @param {EnemyConfig} _config - Textura, animaciones, estadísticas y body.
     */
    constructor(_scene, _x, _y, _config)
    {
        super(_scene, _x, _y, _config.texture, _config.frame);
        _scene.add.existing(this);
        _scene.physics.add.existing(this);

        this.config = _config;
        this.health = _config.stats.health;
        this.direction = ENEMY.INITIAL_DIRECTION;
        /** @type {Target | null} */
        this.target = null;

        if (_config.body)
        {
            this.body.setSize(_config.body.width, _config.body.height);
            this.body.setOffset(_config.body.offsetX, _config.body.offsetY);
        }

        this.play(_config.anims.move);
        this.flipToDirection(this.direction);
    }

    /**
     * Estado de IA actual (ENEMY_STATE). Solo lectura: se cambia con `changeAiState()`.
     * @returns {string}
     */
    get aiState()
    {
        return this.#aiState;
    }

    /**
     * Inyecta el objetivo al que reacciona la IA.
     * @param {Target | null} _target - Objetivo (contrato Target) o null para quitarlo.
     * @returns {this}
     */
    setTarget(_target)
    {
        this.target = _target;
        return this;
    }

    /**
     * Aturde al enemigo: se para, cambia de aspecto y vuelve a ACTIVE pasado el tiempo.
     * Si ya estaba aturdido, el tiempo vuelve a empezar. Muerto, no hace nada.
     * @param {number} _ms - Duración del aturdimiento en milisegundos.
     */
    stun(_ms)
    {
        if (this.#aiState === ENEMY_STATE.DEAD)
        {
            return;
        }

        this.#clearStunTimer();
        this.#stunTimer = this.scene.time.delayedCall(_ms, this.#recover, [], this);

        if (this.#aiState !== ENEMY_STATE.STUNNED)
        {
            this.changeAiState(ENEMY_STATE.STUNNED);
            this.setVelocityX(0);
            this.onStunned();
        }
    }

    /**
     * Resta vida. Si llega a 0 o menos, el enemigo muere. Muerto, no hace nada.
     * @param {number} _amount - Daño recibido.
     */
    takeDamage(_amount)
    {
        if (this.#aiState === ENEMY_STATE.DEAD)
        {
            return;
        }

        this.health -= _amount;
        if (this.health <= 0)
        {
            this.die();
        }
    }

    /**
     * Mata al enemigo: emite EVENTS.ENEMY_DIED una sola vez y lo destruye.
     * @fires EVENTS.ENEMY_DIED payload: (enemy: BaseEnemy)
     */
    die()
    {
        if (this.#aiState === ENEMY_STATE.DEAD)
        {
            return;
        }

        this.changeAiState(ENEMY_STATE.DEAD);
        this.scene.events.emit(EVENTS.ENEMY_DIED, this);
        this.destroy();
    }

    /**
     * Indica si tocar al enemigo hace daño. La escena lo usa como processCallback
     * del solape que emite PLAYER_HIT: un enemigo aturdido o muerto no hace daño.
     * @returns {boolean}
     */
    isHarmful()
    {
        return this.#aiState === ENEMY_STATE.ACTIVE;
    }

    /**
     * Template method: actualiza la animación y, si está ACTIVE, ejecuta la IA.
     * Las subclases no lo sobrescriben: sobrescriben `updateBehaviour`.
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    preUpdate(_time, _delta)
    {
        super.preUpdate(_time, _delta);
        if (this.#aiState === ENEMY_STATE.ACTIVE)
        {
            this.updateBehaviour(_time, _delta);
        }
    }

    /**
     * Hook de IA. En la base no hace nada; cada enemigo lo sobrescribe.
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    updateBehaviour(_time, _delta)
    {
    }

    /**
     * Hook: se llama al pasar a STUNNED. La base pone la animación de aturdido o el tinte.
     * Si se sobrescribe, hay que llamar a `super.onStunned()`.
     */
    onStunned()
    {
        if (this.config.anims.stunned)
        {
            this.play(this.config.anims.stunned);
        }
        else
        {
            this.anims.pause();
            this.setTint(ENEMY.STUN_TINT);
        }
    }

    /**
     * Hook: se llama al volver a ACTIVE tras el aturdimiento. La base restaura el aspecto.
     * Si se sobrescribe, hay que llamar a `super.onRecovered()`.
     */
    onRecovered()
    {
        this.clearTint();
        this.play(this.config.anims.move);
    }

    /**
     * Cambia el estado de IA. No usa `state`/`setState`, que son de Phaser.
     * @param {string} _newState - Uno de ENEMY_STATE.
     * @protected
     */
    changeAiState(_newState)
    {
        this.#aiState = _newState;
    }

    /**
     * Se mueve en horizontal a la velocidad de sus stats y mira hacia esa dirección.
     * @param {number} _dir - DIRECTION.LEFT o DIRECTION.RIGHT.
     * @protected
     */
    moveHorizontally(_dir)
    {
        this.flipToDirection(_dir);
        this.setVelocityX(_dir * this.config.stats.speed);
    }

    /**
     * Guarda la dirección y gira el sprite (el arte mira a la derecha).
     * @param {number} _dir - DIRECTION.LEFT o DIRECTION.RIGHT.
     * @protected
     */
    flipToDirection(_dir)
    {
        this.direction = _dir;
        this.setFlipX(_dir < 0);
    }

    /**
     * Usa solo `blocked`: en Phaser 4 también lo activan los bodies estáticos, mientras que
     * `touching` lo activan además los solapes (p. ej. con el jugador), que no son suelo.
     * @returns {boolean} true si está apoyado en un tile, un body estático o el límite del mundo.
     * @protected
     */
    isOnGround()
    {
        return this.body.blocked.down;
    }

    /**
     * Usa solo `blocked` (ver `isOnGround`): solapar con el jugador no cuenta como pared.
     * @returns {boolean} true si choca con una pared en la dirección en la que mira.
     * @protected
     */
    isBlockedAhead()
    {
        return this.direction > 0 ? this.body.blocked.right : this.body.blocked.left;
    }

    /**
     * Limpia el temporizador del aturdimiento antes de destruir el sprite.
     */
    preDestroy()
    {
        this.#clearStunTimer();
        super.preDestroy();
    }

    /**
     * Fin del aturdimiento: vuelve a ACTIVE.
     */
    #recover()
    {
        this.#stunTimer = null;
        if (this.#aiState !== ENEMY_STATE.STUNNED)
        {
            return;
        }
        this.changeAiState(ENEMY_STATE.ACTIVE);
        this.onRecovered();
    }

    #clearStunTimer()
    {
        if (this.#stunTimer)
        {
            this.#stunTimer.remove(false);
            this.#stunTimer = null;
        }
    }
}
