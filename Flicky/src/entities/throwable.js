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

    constructor(_scene,_posX,_posY,_texture='hero')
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
        this.THROWABLE_STATE = THROWABLE_STATE.IDLE;

        //Definimos las colisiones
        // this.setColliders();
    }

    preUpdate (time,delta)
    {
        super.preUpdate(time,delta);   
        //this.hero = this;
        
        
                            
    }

}