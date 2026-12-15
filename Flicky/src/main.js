//Cargamos el Intellisense
/// <reference path="./types/phaser.d.ts" />

//Importamos la configuración del motor
import { buildConfig } from './core/config.js';
//Importamos las escenas
import { Menu } from './scenes/Menu.js';
import { Level1 } from './scenes/Level1.js';

const game = new Phaser.Game(
    buildConfig({
        scenes:[
            Menu,
            Level1
        ]
    })
);
