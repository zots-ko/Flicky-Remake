import { EVENTS } from '../core/events.js';
import { HERO } from '../core/constants.js';

export class Hero extends Phaser.Physics.Arcade.Sprite 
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

        
        //Ajustar el tamaño del body

        
        //Cargamos las animaciones
        //this.anims.play('idle'); // NO existe
        this.setFrame(0); //<- Mi idle

        //Estado inicial
        //El Hero tiene vida. Necesitaremos una variable de control y manipular la UI
        this.health = HERO.MAX_LIVES;
        this.startX = _posX;
        this.startY = _posY;

        //Control de Input
        this.cursors = this.scene.input.keyboard.createCursorKeys();

        //Definimos las colisiones
        this.setColliders();
    }

    setColliders()
    {
        if(this.scene.walls)
        {//Por si hemos instanciado al Hero antes de crear la capa walls
            //Asignamos físicas del Hero
            this.scene.physics.add.collider
            (
                this,
                this.scene.walls
            )   
        }
    }

    hitHero(_enemy,_hero)
    {
        if(_hero.body.touching.down && _enemy.body.touching.up)
        { //El Hero ha saltado encima de un enemigo: Mario wins!
            if(--_enemy.health<=0)
            {
                _enemy.destroy();                
                //Llamamos a la UI para incrementar puntos
            }            
            this.body.setVelocityY(HERO.JUMP_FORCE);
        }else
        {//El Hero pilla
            //Decrementar el shield del hero y comprobar gameover
            if(--this.health<0)
            {
                //go to scene 'gameover'
                this.scene.scene.start('GameOver');
            }
            else
            {    
                //Actualizar la UI del shield
                //this.scene.healthUI.setFrame(this.health);
                this.scene.game.events.emit(EVENTS.HERO_DAMAGED,this.health);
                //resetear la escena
                this.body.reset(this.startX,this.startY);
                this.scene.cameras.main.shake(500,0.05);
                this.scene.cameras.main.flash(250,255,0,0);
            }
        }    
    }

    preUpdate (time,delta)
    {
        super.preUpdate(time,delta);   
        //this.hero = this;

        if(this.cursors.left.isDown)
        { //ME MUEVO A LA IZQUIERDA
            this.body.setVelocityX(-HERO.SPEED); // ← negativo a la izquierda    
            this.setFlipX(true);
            this.anims.play('run_hero',true);   
        }else
        if(this.cursors.right.isDown)
        { //ME MUEVO A LA DERECHA
            this.body.setVelocityX(HERO.SPEED); 
            this.setFlipX(false);            
            this.anims.play('run_hero',true);  
        }else
        {
            this.body.setVelocityX(0);
            this.anims.stop().setFrame(0);
        }

        if(this.cursors.space.isDown
           //&& this.body.blocked.down)
           && this.body.onFloor()
           && Phaser.Input.Keyboard.DownDuration(this.cursors.space,250))
        {
            this.body.setVelocityY(HERO.JUMP_FORCE);    
        }

        if(!this.body.onFloor())
        {
            this.anims.stop().setFrame(6);
        } 
    }
}