import { EVENTS } from '../core/events.js';

export const THROWABLE_STATE = Object.freeze(
            {
                IDLE: 0,
                PICKED_UP: 1,
                THROWN: 2
            });


export class Throwable extends Phaser.GameObjects.Sprite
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

        //Cargamos las animaciones
        //this.anims.play('idle'); // NO existe

        this.startX = _posX;
        this.startY = _posY;

        //Control de Input
        this.cursors = this.scene.input.keyboard.createCursorKeys();
        this.throwKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.throwableState = THROWABLE_STATE.IDLE;

        //Definimos las colisiones
        // this.setColliders();

        this.scene.game.events.once(EVENTS.PLAYER_READY, this.onPlayerReady, this);
        this.playerRef = null;
        this.dir = 1;
    }

    onPlayerReady(_player)
    {
        this.scene.physics.add.collider
        (
            this,
            _player,
            _player.pickUpThrowable,
            null,
            _player
        )    
    }

    preUpdate (time,delta)
    {
        super.preUpdate(time,delta);   
        //this.hero = this;
        
        if (this.throwableState == THROWABLE_STATE.PICKED_UP && this.playerRef != null)
        {
            if (this.playerRef.body.velocity.x > 0)
            {
                this.x = this.playerRef.x + 16;
            }
            else if (this.playerRef.body.velocity.x < 0)
            {
                this.x = this.playerRef.x - 16;
            }
            
            this.y = this.playerRef.y;
        }
    }

    throwItem()
    {

        console.log('attempt to throw item');
        if (this.throwableState == THROWABLE_STATE.PICKED_UP && this.playerRef != null)
        {
            console.log('throw item');
            this.throwableState = THROWABLE_STATE.THROWN;
            this.dir = this.playerRef.flipX ? -1 : 1;
            this.body.enable = true;
            this.body.setVelocityX(150 * this.dir);
            this.playerRef.throwableRef = null;
            this.playerRef = null;
        }
    }

}