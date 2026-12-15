import { ANIM_KEYS, ASSET_KEYS, DUMMY_ENEMY } from '../../core/constants.js';
import { BaseEnemy } from './BaseEnemy.js';

/**
 * Enemigo mínimo de pruebas (solo Sandbox). Patrulla en horizontal
 * y se gira al chocar con una pared (tile o body estático) o con el límite del mundo.
 * Sirve para comprobar todo lo que resuelve BaseEnemy.
 */
export class DummyEnemy extends BaseEnemy
{
    /**
     * @param {Phaser.Scene} _scene - Escena a la que se añade.
     * @param {number} _x - Posición X inicial.
     * @param {number} _y - Posición Y inicial.
     */
    constructor(_scene, _x, _y)
    {
        super(_scene, _x, _y,
        {
            texture: ASSET_KEYS.SLIME,
            anims: { move: ANIM_KEYS.SLIME_RUN },
            stats: { speed: DUMMY_ENEMY.SPEED, health: DUMMY_ENEMY.HEALTH },
            body:
            {
                width: DUMMY_ENEMY.BODY.WIDTH,
                height: DUMMY_ENEMY.BODY.HEIGHT,
                offsetX: DUMMY_ENEMY.BODY.OFFSET_X,
                offsetY: DUMMY_ENEMY.BODY.OFFSET_Y
            }
        });
    }

    /**
     * Patrulla: si choca delante, da la vuelta.
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    updateBehaviour(_time, _delta)
    {
        if (this.isBlockedAhead())
        {
            this.direction = -this.direction;
        }
        this.moveHorizontally(this.direction);
    }
}
