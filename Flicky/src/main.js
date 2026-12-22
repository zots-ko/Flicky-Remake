//Cargamos el Intellisense
/// <reference path="./types/phaser.d.ts" />

//Importamos la configuración del motor
import { buildConfig } from './core/config.js';
import { DEBUG, SCENE_KEYS } from './core/constants.js';
//Importamos las escenas
import { TitleScreen } from './scenes/TitleScreen.js';
import { Level1 } from './scenes/Level1.js';
import { InstructionsScreen } from './scenes/InstructionsScreen.js';
import { Sandbox } from './scenes/Sandbox.js';
import { WinScreen } from './scenes/WinScreen.js';
import { RoundCompleteUI } from './ui/RoundCompleteUI.js';

const gameScenes =
[
    TitleScreen,
    Level1,
    InstructionsScreen,
    WinScreen,
    RoundCompleteUI
];

//La escena de pruebas solo se registra en modo depuración
const debugScenes = DEBUG.SANDBOX ? [Sandbox] : [];

//Phaser arranca la primera escena de la lista: con ?scene=Sandbox en la URL, las de depuración van delante
const requestedScene = new URLSearchParams(window.location.search).get(DEBUG.SCENE_PARAM);
const scenes = requestedScene === SCENE_KEYS.SANDBOX
    ? [...debugScenes, ...gameScenes]
    : [...gameScenes, ...debugScenes];

const game = new Phaser.Game(buildConfig({scenes}));
