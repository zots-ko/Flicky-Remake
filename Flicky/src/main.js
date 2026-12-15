//Cargamos el Intellisense
/// <reference path="./types/phaser.d.ts" />

//Importamos la configuración del motor
import { buildConfig } from './core/config.js';
import { DEBUG } from './core/constants.js';
//Importamos las escenas
import { Menu } from './scenes/Menu.js';
import { Level1 } from './scenes/Level1.js';
import { Sandbox } from './scenes/Sandbox.js';

//La escena de pruebas solo se registra en modo depuración
const debugScenes = DEBUG.SANDBOX ? [Sandbox] : [];

const game = new Phaser.Game(
    buildConfig({
        scenes:[
            Menu,
            Level1,
            ...debugScenes
        ]
    })
);
