import { PLAYER } from '../core/constants.js';
import { EVENTS } from '../core/events.js';
import { THROWABLE_STATE } from './throwable.js';

export class Player extends Phaser.Physics.Arcade.Sprite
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
            this.scene.add.existing(this).setScale(0.75);
            this.scene.physics.world.enable(this);
    
            //Cargamos las animaciones
            //this.anims.play('idle'); // NO existe
    
            this.startX = _posX;
            this.startY = _posY;
    
            //Control de Input
            this.cursors = this.scene.input.keyboard.createCursorKeys();
    
            this.throwableRef = null;

            //Definimos las colisiones
            this.setColliders();

            this.body.setDamping(true);
            this.body.setDragX(PLAYER.DECELERATION);
            this.body.setMaxVelocityX(PLAYER.MAX_SPEED);
            this.scene.game.events.emit(EVENTS.PLAYER_READY, this);
        }

        setColliders()
        {
                // if(this.scene.walls)
                // {//Por si hemos instanciado al Hero antes de crear la capa walls
                //     //Asignamos físicas del Hero
                //     this.scene.physics.add.collider
                //     (
                //         this,
                //         this.scene.walls
                //     )   
                // }
        }
        
        hitHero(_enemy,_hero)
        {
            // if(_hero.body.touching.down && _enemy.body.touching.up)
            // { //El Hero ha saltado encima de un enemigo: Mario wins!
            //     if(--_enemy.health<=0)
            //     {
            //         _enemy.destroy();                
            //         //Llamamos a la UI para incrementar puntos
            //     }            
            //     this.body.setVelocityY(HERO.JUMP_FORCE);
            // }else
            // {//El Hero pilla
            //     //Decrementar el shield del hero y comprobar gameover
            //     if(--this.health<0)
            //     {
            //         //go to scene 'gameover'
            //         this.scene.scene.start('GameOver');
            //     }
            //     else
            //     {    
            //         //Actualizar la UI del shield
            //         //this.scene.healthUI.setFrame(this.health);
            //         this.scene.game.events.emit(EVENTS.HERO_DAMAGED,this.health);
            //         //resetear la escena
            //         this.body.reset(this.startX,this.startY);
            //         this.scene.cameras.main.shake(500,0.05);
            //         this.scene.cameras.main.flash(250,255,0,0);
            //     }
            // }    
        }
        
        preUpdate (time,delta)
        {
            super.preUpdate(time,delta);   
            //this.hero = this;
            
            this.dir = 0;

            if(this.cursors.left.isDown)
            { //ME MUEVO A LA IZQUIERDA
                this.body.setVelocityX(-PLAYER.MAX_SPEED);
                this.dir = -1; // ← negativo a la izquierda    
                this.setFlipX(true);
                // this.anims.play('run_hero',true);   
            }else
            if(this.cursors.right.isDown)
            { //ME MUEVO A LA DERECHA
                this.body.setVelocityX(PLAYER.MAX_SPEED);
                this.setFlipX(false);            
                // this.anims.play('run_hero',true);  
            }else
            {
                // this.anims.stop().setFrame(0);
            }
             
            if (Phaser.Input.Keyboard.JustDown(this.cursors.space))
            {
                if (this.body.onFloor())
                {
                    this.body.setVelocityY(-PLAYER.JUMP_FORCE); // e.g., -500 (negative = up)
                }

                if (this.throwableRef != null) 
                {
                    this.throwableRef.throwItem();
                }
            }
                
            if(!this.body.onFloor())
            {
                // this.anims.stop().setFrame(6);
            }

            
            if (this.body.velocity.y > 150)
            {
                this.body.setVelocityY(150);
            }
    }

    pickUpThrowable(_throwable, _hero)
    {
        if (_hero.body.touching && _hero.throwableRef == null)
        {
            _hero.throwableRef = _throwable;
            _hero.throwableRef.body.enable = false;
            _hero.throwableRef.playerRef = _hero;
            _hero.throwableRef.throwableState = THROWABLE_STATE.PICKED_UP;
        }
    }

    collectDiamond(_diamond, _hero)
    {
        _diamond.collectText();
        _diamond.destroy();
        this.scene.game.events.emit(EVENTS.DIAMOND_COLLECTED);
    }
}