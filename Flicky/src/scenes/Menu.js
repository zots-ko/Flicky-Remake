import { GAME_SIZE } from '../core/constants.js';

/**
 * Escena provisional de menú: sólo sirve para comprobar que el proyecto arranca
 * y para pasar a Level1. Sustituir por el menú definitivo.
 */
export class Menu extends Phaser.Scene
{
    constructor()
    {
        super({key:'Menu'});
    }

    preload()
    { //Carga assets en memoria
        this.load.setPath('assets/protoArt/fonts/');
        this.load.bitmapFont('UIFont','pixelFont.png','pixelFont.fnt');
    }

    create()
    { //Pinta assets en pantalla
        this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT/2 - 20,
            'UIFont',
            'FLICKY',
            24
        )
        .setCenterAlign()
        .setOrigin(.5);

        this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT - 30,
            'UIFont',
            'Press SPACE\nto start!',
            10
        )
        .setCenterAlign()
        .setOrigin(.5);

        this.input.keyboard.once('keydown-SPACE', this.iniciaJuego, this);
    }

    iniciaJuego()
    {
        this.scene.start('Level1');
    }
}
