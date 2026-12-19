import { EVENTS } from '../core/events.js';

export class Diamond extends Phaser.GameObjects.Sprite
{
    /**
    * @param {Phaser.Scene} _scene   - escena en la que se instanciará
    * @param {number} _posX          - posición X del sprite
    * @param {number} _posY          - posición Y del sprite
    * @param {string} _texture       - key/spriteTag del spritesheet/atlas
    */

    constructor(_scene,_posX,_posY,_texture='gem')
    { //instanciar el objeto
        super(_scene,_posX,_posY,_texture);
        // Añadir a la escena y habilitar físicas
        this.scene.add.existing(this);
        this.scene.physics.world.enable(this);
        
        this.body.setAllowGravity(false);
        // Optional: prevents the player from pushing the diamond on collision
        this.body.setImmovable(true);

        this.startX = _posX;
        this.startY = _posY;

        this.scene.game.events.once(EVENTS.PLAYER_READY, this.onPlayerReady, this);
    }

    onPlayerReady(_player)
    {
        console.log("DIAMOND CAN BE COLLECTED");

        this.scene.physics.add.overlap
        (
            this,
            _player,
            _player.collectDiamond,
            null,
            _player
        )    
    }

    collectText()
    {
        const text = this.scene.add.text(this.x, this.y, '300', { fontSize: '12px', fill: '#fff' });
        this.scene.tweens.add({
            targets: text,
            y: this.y - 50,
            alpha: 0,
            duration: 1000,
            ease: 'Power1',
            onComplete: () => {
                text.destroy();
            }
        });
    }

}