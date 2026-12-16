import { GAME_SIZE } from "../core/constants.js";

export class RoundCompleteUI extends Phaser.Scene
{
    constructor()
    {
        super({key: 'RoundCompleteUI'});
    }

    init(data)
    { //Recibe los números al lanzar la escena (si no llegan, valen 0)
        this.minutes = data.minutes || 0;
        this.seconds = data.seconds || 0;
        this.bonus = data.bonus || 0;
    }

    preload()
    { //Carga assets en memoria
        this.load.setPath('assets/fonts');
        this.load.bitmapFont('UIFont','pixelFont.png','pixelFont.fnt');
    }

    create()
    { //Pinta assets en pantalla
        this.addLine
        (
            GAME_SIZE.HEIGHT*0.2,
            'ROUND TIME',
            this.minutes + ' MIN. ' + this.seconds + ' SEC.'
        );

        this.addLine
        (
            GAME_SIZE.HEIGHT*0.34,
            'TIME BONUS',
            this.bonus + ' PTS.'
        );
    }

    addLine(y, leftText, rightText)
    { //Franja negra con un texto a la izquierda y otro a la derecha
        this.add.rectangle
        (
            GAME_SIZE.WIDTH*0.11,
            y,
            GAME_SIZE.WIDTH*0.78,
            GAME_SIZE.HEIGHT*0.05,
            0x000000
        )
        .setOrigin(0, .5);

        this.add.bitmapText
        (
            GAME_SIZE.WIDTH*0.11,
            y,
            'UIFont',
            leftText,
            10
        )
        .setOrigin(0, .5);

        this.add.bitmapText
        (
            GAME_SIZE.WIDTH*0.89,
            y,
            'UIFont',
            rightText,
            10
        )
        .setOrigin(1, .5);
    }
}
