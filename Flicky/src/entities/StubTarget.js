import { ASSET_KEYS, STUB_TARGET } from '../core/constants.js';

/**
 * @typedef {object} StubTargetControls
 * @property {Phaser.Types.Input.Keyboard.CursorKeys} cursors - Flechas para moverse.
 * @property {Phaser.Input.Keyboard.Key} jump - Tecla de salto.
 */

/**
 * Objetivo de pruebas que hace de Player en la escena Sandbox mientras no exista SCRUM-5.
 * Cumple el contrato *Target*: es un Arcade Sprite con `x`, `y` y `body`.
 * Solo para depuración: no se usa en los niveles.
 */
export class StubTarget extends Phaser.Physics.Arcade.Sprite
{
    /**
     * @param {Phaser.Scene} _scene - Escena a la que se añade.
     * @param {number} _x - Posición X inicial.
     * @param {number} _y - Posición Y inicial.
     * @param {StubTargetControls} _controls - Teclas inyectadas por la escena.
     */
    constructor(_scene, _x, _y, _controls)
    {
        super(_scene, _x, _y, ASSET_KEYS.HERO, 0);
        _scene.add.existing(this);
        _scene.physics.add.existing(this);

        this.controls = _controls;

        this.setCollideWorldBounds(true);
        this.body.setSize(STUB_TARGET.BODY.WIDTH, STUB_TARGET.BODY.HEIGHT);
        this.body.setOffset(STUB_TARGET.BODY.OFFSET_X, STUB_TARGET.BODY.OFFSET_Y);
    }

    /**
     * Lee las teclas y aplica movimiento horizontal y salto.
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    preUpdate(_time, _delta)
    {
        super.preUpdate(_time, _delta);

        const cursors = this.controls.cursors;
        let direction = 0;
        if (cursors.left.isDown)
        {
            direction = -1;
        }
        else if (cursors.right.isDown)
        {
            direction = 1;
        }

        this.setVelocityX(direction * STUB_TARGET.SPEED);
        if (direction !== 0)
        {
            this.setFlipX(direction < 0);
        }

        const onGround = this.body.blocked.down || this.body.touching.down;
        const jumpPressed = Phaser.Input.Keyboard.JustDown(this.controls.jump)
            || Phaser.Input.Keyboard.JustDown(cursors.up);
        if (onGround && jumpPressed)
        {
            this.setVelocityY(-STUB_TARGET.JUMP_FORCE);
        }
    }
}
