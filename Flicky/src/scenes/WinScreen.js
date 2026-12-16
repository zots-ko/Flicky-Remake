import { GAME_SIZE} from "../core/constants.js";

export class WinScreen extends Phaser.Scene
{
    constructor()
    {
        super({key: 'WinScreen'});
    }

    preload()
    { //Carga assets en memoria

        this.load.setPath('assets/sprites/backgrounds');
        this.load.image('congratulations','congratulations_bg.png');

        this.load.setPath('assets/fonts');
        this.load.bitmapFont('UIFont','pixelFont.png','pixelFont.fnt');
    }

    create()
    { //Pinta assets en pantalla
        this.add.image(GAME_SIZE.WIDTH/2, GAME_SIZE.HEIGHT/2, 'congratulations');

        this.congratsText = this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT/2-25,
            'UIFont',
            'CONGRATULATIONS!',
            10
        ).setOrigin(0.5)

        this.playerText = this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT/2+8,
            'UIFont',
            'YOU ARE A SUPER PLAYER',
            10
        ).setOrigin(0.5)

        //PARPADEO
        this.blinkState = 0;
        this.blinkEvent = this.time.addEvent
        ({
            delay:80,
            callback:this.blinkTexts,
            callbackScope:this,
            loop:true
        });

        this.time.addEvent
        ({
            delay:3*1000,
            callback:this.goToTitleScreen,
            callbackScope:this,
            repeat:0
        });
    }

    blinkTexts()
    {
        this.blinkState = (this.blinkState + 1) % 3; //0 blanco, 1 rojo, 2 invisible

        const visible = this.blinkState != 2;
        const color = this.blinkState == 1 ? 0xff0000 : 0xffffff;

        this.congratsText.setVisible(visible).setTint(color);
        this.playerText.setVisible(visible).setTint(color);
    }

    goToTitleScreen()
    {
        this.scene.start('TitleScreen')
    }
}
