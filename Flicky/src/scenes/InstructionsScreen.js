import { GAME_SIZE } from "../core/constants.js";

export class InstructionsScreen extends Phaser.Scene
{
    constructor()
    {
        super({key: 'InstructionsScreen'});
    }

    preload()
    { //Carga assets en memoria
        
        this.load.setPath('assets/sprites/backgrounds');
        this.load.image('instructions','InstructionsScreen.png');
    }

    create()
    { //Pinta assets en pantalla
        this.add.image(GAME_SIZE.WIDTH/2, GAME_SIZE.HEIGHT/2, 'instructions').setScale(0.31);

        //A los 3 segundos empieza el fade out
        this.time.addEvent
        ({
            delay:3*1000,
            callback:this.fadeOut,
            callbackScope:this,
            repeat:0
        });
    }

    fadeOut()
    {
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () =>
        {
            this.scene.start('Sandbox');
        });
    }

}
