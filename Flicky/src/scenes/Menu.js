import { ASSET_KEYS, ASSET_PATHS, DEBUG, FONTS, GAME_SIZE, MENU, SCENE_KEYS } from '../core/constants.js';

/**
 * Escena provisional de menú: sólo sirve para comprobar que el proyecto arranca
 * y para pasar a Level1 (o a Sandbox si DEBUG.SANDBOX está activo). Sustituir por el menú definitivo.
 */
export class Menu extends Phaser.Scene
{
    constructor()
    {
        super({key: SCENE_KEYS.MENU});
    }

    preload()
    { //Carga assets en memoria
        this.load.setPath(ASSET_PATHS.FONTS);
        this.load.bitmapFont(ASSET_KEYS.UI_FONT, FONTS.UI.PNG, FONTS.UI.FNT);
    }

    create()
    { //Pinta assets en pantalla
        this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT/2 - 20,
            ASSET_KEYS.UI_FONT,
            'FLICKY',
            MENU.TITLE_SIZE
        )
        .setCenterAlign()
        .setOrigin(.5);

        this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT - 30,
            ASSET_KEYS.UI_FONT,
            'Press SPACE\nto start!',
            MENU.HINT_SIZE
        )
        .setCenterAlign()
        .setOrigin(.5);

        this.input.keyboard.once('keydown-' + MENU.KEY_START, this.iniciaJuego, this);

        if (DEBUG.SANDBOX)
        {
            this.add.bitmapText
            (
                GAME_SIZE.WIDTH/2,
                GAME_SIZE.HEIGHT - 10,
                ASSET_KEYS.UI_FONT,
                '[S] Sandbox',
                MENU.SANDBOX_HINT_SIZE
            )
            .setOrigin(.5);

            this.input.keyboard.once('keydown-' + MENU.KEY_SANDBOX, this.abreSandbox, this);
        }
    }

    iniciaJuego()
    {
        this.scene.start(SCENE_KEYS.LEVEL1);
    }

    /**
     * Abre la escena de pruebas. Solo se registra el atajo si DEBUG.SANDBOX es true.
     */
    abreSandbox()
    {
        this.scene.start(SCENE_KEYS.SANDBOX);
    }
}
