import { GAME_SIZE } from "../core/constants.js";

export class GameOver extends Phaser.Scene
{
    constructor()
    {
        super({key:'GameOver'});
    }
    
    preload()
    { //Carga assets en memoria
        this.cameras.main.setBackgroundColor('#F00');
    }

    create()
    {//Pinta assets en pantalla
        //Pintamos el fondo
        this.add.tileSprite(0,0,GAME_SIZE.WIDTH, GAME_SIZE.HEIGHT,'bg').setOrigin(0); 

        //localStorage.setItem('actualScore',this.gems);
        this.actualScore = localStorage.getItem('actualScore');

        this.actualScoreText = this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            80,
            'UIFont',
            "Has recogido " + this.actualScore + " gemas.",
            24
        )
        .setCenterAlign()
        .setOrigin(.5);

        if(localStorage.getItem('highScore')==null || localStorage.getItem('highScore')<this.actualScore)
        {
            localStorage.setItem('highScore',this.actualScore);   
        }



        this.highScoreText = this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            150,
            'UIFont',
            "Tu record era de " + localStorage.getItem('highScore') + " gemas.",
            24
        )
        .setCenterAlign()
        .setOrigin(.5);
    }
}