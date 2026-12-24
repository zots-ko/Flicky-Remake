import { ANIM_KEYS, ASSET_KEYS, SPAWN_STATE, SPRITESHEETS } from '../../core/constants.js';

/**
 * Puerta por la que aparece un enemigo (contrato SpawnIndicator). Solo muestra el estado de su punto:
 * animada durante el aviso y vacía el resto del tiempo. Cuándo cambia lo decide EnemySpawner.
 * La escena tiene que haber registrado ANIM_KEYS.SPAWN_GATE_WARNING.
 */
export class SpawnGate extends Phaser.GameObjects.Sprite
{
    /**
     * @param {Phaser.Scene} _scene - Escena a la que se añade.
     * @param {number} _x - Centro de la puerta en horizontal.
     * @param {number} _y - Base de la puerta, a la altura del suelo.
     */
    constructor(_scene, _x, _y)
    {
        super(_scene, _x, _y, ASSET_KEYS.SPAWN_GATE, SPRITESHEETS.SPAWN_GATE.FRAME);
        _scene.add.existing(this);
        this.setOrigin(0.5, 1);
    }

    /**
     * @param {string} _state - Estado del punto (SPAWN_STATE).
     */
    showState(_state)
    {
        if (_state === SPAWN_STATE.WARNING)
        {
            this.play(ANIM_KEYS.SPAWN_GATE_WARNING);
            return;
        }
        this.stop();
        this.setFrame(SPRITESHEETS.SPAWN_GATE.FRAME);
    }
}
