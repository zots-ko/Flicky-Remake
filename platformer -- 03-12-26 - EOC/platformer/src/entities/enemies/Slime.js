import { BaseEnemy } from "./BaseEnemy.js";

export class Slime extends BaseEnemy
{
    constructor(_scene,_posX,_posY,_texture='slime')
    {//instanciar el objeto
        super(_scene,_posX,_posY,_texture);        
    }  
    
    howItpatrols()
    { //Sobrecargo la función heredada
        return (this.body.blocked.left || !this.body.blocked.down);    
    }
}

// import { ENEMY } from '../../core/constants.js';

// export class Slime extends Phaser.Physics.Arcade.Sprite 
// {
//     /**
//     * @param {Phaser.Scene} _scene   - escena en la que se instanciará
//     * @param {number} _posX          - posición X del sprite
//     * @param {number} _posY          - posición Y del sprite
//     * @param {string} _texture       - key/spriteTag del spritesheet/atlas (por defecto 'jumper')
//     */
//     constructor(_scene,_posX,_posY,_texture='slime')
//     {//Instaciar el objeto
//         super(_scene,_posX,_posY,_texture);
//         //Añadir el objeto a la escena y habilitar físicas
//         _scene.add.existing(this);
//         _scene.physics.world.enable(this);

//         //Físicas básicas (ajustadas a la mécanica/IA del enemigo)
//         this.body.setAllowGravity(true);
//         this.body.setCollideWorldBounds(false); //<- No cal

//         //Cargamos las animaciones
//         this.anims.play('run_'+_texture,true);

//         //Estado inicial
//         this.health = 1;
//         this.direction = 1; //  1 → derecha, -1 → izquierda
//         this.body.setVelocityX(ENEMY.SPEED*this.direction);

//         //console.log(this);

//         //Definimos las colisiones
//         this.setColliders();
//     }

//     setColliders()
//     {
//         if(this.scene.walls)
//         {//Por si hemos instanciado al Jumper antes de crear la capa walls
//             this.scene.physics.add.collider
//             (
//                 this,
//                 this.scene.walls
//             )   
//         }

//         if (this.scene.hero) { //Por si hemos instanciado al Enemy antes de crear al hero
//             this.scene.physics.add.collider
//             (
//                 this,
//                 this.scene.hero,
//                 this.scene.hero.hitHero,
//                 null,
//                 this.scene.hero
//             )
//         }    
//     }

//     howItpatrols()
//     {
//         return (this.body.blocked.left || !this.body.blocked.down);    
//     }

//     preUpdate(time,delta)
//     {
//         super.preUpdate(time,delta);

//         //if(this.body.blocked.left || !this.body.blocked.down)
//         if(this.howItpatrols())
//         {
//             this.direction *=-1;
//             this.flipX = !this.flipX;
//             this.body.setVelocityX(ENEMY.SPEED*this.direction);
//         }
//     }
// }