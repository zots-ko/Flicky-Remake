//Cargamos el Intellisense
/// <reference path="./types/phaser.d.ts" />

//Importamos la configuración del motor
import { buildConfig } from './core/config.js';
import { DEBUG } from './core/constants.js';
//Importamos las escenas
import { TitleScreen } from './scenes/TitleScreen.js';
import { Level1 } from './scenes/Level1.js';
import { InstructionsScreen } from './scenes/InstructionsScreen.js';
import { Sandbox } from './scenes/Sandbox.js';
import { WinScreen } from './scenes/WinScreen.js';
import { RoundCompleteUI } from './ui/RoundCompleteUI.js';

//La escena de pruebas solo se registra en modo depuración
const debugScenes = DEBUG.SANDBOX ? [Sandbox] : [];

const game = new Phaser.Game(
    buildConfig({
        scenes:[
            TitleScreen,
            Level1,
            InstructionsScreen,
            WinScreen,
            RoundCompleteUI,
            ...debugScenes
        ]
    })
);
