/**
* Constantes globales del juego.
* No dependen de Phaser ni de instancias específicas.
* Son valores inmutables que describen el "mundo" del juego.
*/

export const GAME_SIZE =
{
    WIDTH: 320,     //Resolución de la Mega Drive (320x224)
    HEIGHT: 224
};

export const PHYSICS =
{
    TYPE: 'arcade',
    GRAVITY: 450,
    DEBUG: true     //Poner a false para builds de entrega
};

export const RENDER =
{
    PIXEL_ART: true
};

export const SCALE =
{
    MODE: 'FIT',                // Phaser.Scale.FIT (responsive)
    AUTO_CENTER: 'CENTER_BOTH', // Phaser.Scale.CENTER_BOTH
    ZOOM: 2                     // Para pixel art: escala lógica x2 sin deformar
};

/**
 * Interruptores de depuración. Revisar antes de integrar en main.
 */
export const DEBUG =
{
    SANDBOX: true   //Si es false, la escena Sandbox no se registra ni se puede abrir
};

/**
 * Claves de las escenas. Se usan en el constructor de cada escena y en scene.start().
 */
export const SCENE_KEYS =
{
    MENU: 'Menu',
    LEVEL1: 'Level1',
    SANDBOX: 'Sandbox'
};

/**
 * Rutas de carga de los assets. Mientras no haya arte definitivo apuntan a protoArt:
 * para cambiar al arte final basta con cambiar ASSET_ROOT.
 */
const ASSET_ROOT = 'assets/protoArt/';

export const ASSET_PATHS =
{
    FONTS: ASSET_ROOT + 'fonts/',
    BACKGROUNDS: ASSET_ROOT + 'sprites/backgrounds/',
    SPRITESHEETS: ASSET_ROOT + 'sprites/spritesheets/',
    UI: ASSET_ROOT + 'sprites/ui/',
    TILESETS: ASSET_ROOT + 'tiled/tilesets/',
    MAPS: ASSET_ROOT + 'tiled/maps/'
};

/**
 * Claves con las que se registran los assets en la caché de Phaser.
 */
export const ASSET_KEYS =
{
    UI_FONT: 'UIFont',
    HERO: 'hero',
    SLIME: 'slime',
    TIGER: 'tiger',
    SANDBOX_PLATFORM: 'sandboxPlatform'     //Textura generada en Sandbox, no se carga de disco
};

/**
 * Ficheros y tamaño de frame de cada spritesheet de protoArt.
 */
export const SPRITESHEETS =
{
    HERO: { FILE: 'hero.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },
    SLIME: { FILE: 'slime.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },
    TIGER: { FILE: 'jumper.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 }    //Arte provisional
};

/**
 * Claves de las animaciones. Cada clave se registra una sola vez (comprobando anims.exists).
 */
export const ANIM_KEYS =
{
    SLIME_RUN: 'slimeRun',
    TIGER_RUN: 'tigerRun'
};

/**
 * Frames y velocidad de cada animación, indexados igual que ANIM_KEYS.
 * REPEAT: -1 = bucle infinito.
 */
export const ANIMS =
{
    SLIME_RUN: { START: 0, END: 3, FRAME_RATE: 10, REPEAT: -1 },
    TIGER_RUN: { START: 0, END: 3, FRAME_RATE: 8, REPEAT: -1 }
};

export const FONTS =
{
    UI: { PNG: 'pixelFont.png', FNT: 'pixelFont.fnt' }
};

/**
 * Menú provisional.
 */
export const MENU =
{
    KEY_START: 'SPACE',
    KEY_SANDBOX: 'S',
    TITLE_SIZE: 24,
    HINT_SIZE: 10,
    SANDBOX_HINT_SIZE: 8
};

/**
 * Escena de pruebas Sandbox (solo depuración).
 * PLATFORMS: rectángulos {x, y, w, h} con origen en la esquina superior izquierda.
 */
export const SANDBOX =
{
    BACKGROUND_COLOR: '#1d2b53',
    PLATFORM_COLOR: 0x83769c,
    PLATFORM_TILE: 8,               //Lado de la textura generada para las plataformas
    PLATFORMS:
    [
        { x: 0,   y: 208, w: 320, h: 16 },  //Suelo
        { x: 24,  y: 160, w: 88,  h: 8 },
        { x: 208, y: 160, w: 88,  h: 8 },
        { x: 112, y: 112, w: 96,  h: 8 }
    ],
    STUB_SPAWN: { x: 160, y: 180 },
    PROBE_SIZE: 12,                 //Caja de prueba que crean las teclas 1/2/3 hasta que existan enemigos
    PROBE_COLORS: [0xff004d, 0xffa300, 0x00e436],
    PROBE_DROP_OFFSET_Y: 40,        //Las cajas aparecen sobre el StubTarget, a esta distancia
    HIT_TINT: 0xff0000,
    HIT_TINT_MS: 150,
    HELP_TEXT_SIZE: 8,
    HELP_TEXT_MARGIN: 4,
    KEYS:
    {
        RESTART: 'R',
        BACK: 'ESC',
        SPAWN: ['ONE', 'TWO', 'THREE'],     //Índice 0..2 → hueco de creación 1..3 (ver SPAWN_SLOT)
        JUMP: 'SPACE',
        STUN: 'X',                          //Aturde a todos los enemigos
        DAMAGE: 'D',                        //Quita vida a todos los enemigos
        AI_DEBUG: 'I'                       //Muestra u oculta el modo de IA sobre cada enemigo
    },
    SPAWN_SLOT: { DUMMY_ENEMY: 0, TIGER: 1 },   //Qué crea cada hueco; los que no aparecen crean cajas de prueba
    AI_DEBUG_TEXT_SIZE: 8,
    AI_DEBUG_OFFSET_Y: 20,                  //Distancia del texto de depuración sobre el centro del enemigo
    TERRAIN_PROBE_SIZE: 1,                  //Lado del rectángulo con el que el TerrainQuery consulta un punto
    STUN_TEST_MS: 1000,
    DAMAGE_TEST: 1,
    ENEMY_SPAWN_OFFSET_X: 48                //Los enemigos aparecen a esta distancia horizontal del StubTarget
};

/**
 * Objetivo de pruebas que sustituye al Player en Sandbox.
 */
export const STUB_TARGET =
{
    SPEED: 90,
    JUMP_FORCE: 330,
    BODY: { WIDTH: 14, HEIGHT: 24, OFFSET_X: 9, OFFSET_Y: 8 }
};

/**
 * Dirección horizontal: multiplica la velocidad y decide el flipX.
 */
export const DIRECTION =
{
    LEFT: -1,
    RIGHT: 1
};

/**
 * Estados de IA comunes a todos los enemigos (aiState de BaseEnemy).
 * Las subclases pueden tener su propia FSM interna mientras estén en ACTIVE.
 */
export const ENEMY_STATE =
{
    ACTIVE: 'active',
    STUNNED: 'stunned',
    DEAD: 'dead'
};

/**
 * Valores comunes a todos los enemigos (BaseEnemy).
 */
export const ENEMY =
{
    STUN_TINT: 0x6fa8ff,                //Tinte mientras está aturdido si no tiene anim 'stunned'
    INITIAL_DIRECTION: DIRECTION.RIGHT,
    EDGE_PROBE: { AHEAD_X: 4, DOWN_Y: 2 }   //isEdgeAhead(): punto delante del body y bajo los pies
};

/**
 * Enemigo mínimo de pruebas (solo Sandbox): patrulla y se gira al chocar.
 */
export const DUMMY_ENEMY =
{
    SPEED: 40,
    HEALTH: 3,
    BODY: { WIDTH: 16, HEIGHT: 14, OFFSET_X: 8, OFFSET_Y: 18 }
};

/**
 * Modos de la FSM interna del Tiger (solo mientras su aiState es ACTIVE).
 */
export const TIGER_MODE =
{
    PATROL: 'patrol',
    CHASE: 'chase'
};

/**
 * Tiger: patrulla y persigue al objetivo cambiando de plataforma (DEV_LOG #021).
 * Distancias en px, velocidades en px/s, tiempos en ms. Los niveles del Sandbox están separados 48 px.
 */
export const TIGER =
{
    SPEED: 35,                  //Patrulla
    CHASE_SPEED: 60,            //Menor que la del jugador, para que pueda escapar
    HEALTH: 1,                  //Provisional: falta decidir si muere o solo se aturde
    DETECT_X: 120,              //Pasa a CHASE si el objetivo está a esta distancia o menos...
    DETECT_Y: 56,               //...y a esta en vertical (su nivel y el adyacente)
    LOSE_X: 160,                //Vuelve a PATROL si el objetivo se aleja más que esto (histéresis)
    LOSE_Y: 104,
    JUMP_FORCE: 240,            //≈64 px de altura: sube un nivel, nunca dos
    JUMP_MARGIN: 8,             //Se resta a la altura de salto al buscar repisas (la columna libre se mira entera)
    SAME_LEVEL_Y: 16,           //Diferencia vertical por debajo de la cual se considera la misma altura
    CHASE_DEADZONE_X: 8,        //Si el objetivo está así de cerca en horizontal, no cambia de dirección
    DECISION_MS: 400,           //Cada cuánto reevalúa (retraso de reacción)
    MISTAKE_CHANCE: 0.15,       //Probabilidad de ignorar una decisión
    PROBE:
    {
        LEDGE_AHEAD_X: 20,      //Repisa: distancia delante del borde delantero del body (así le da tiempo a subir antes de llegar)
        CLEARANCE_AHEAD_X: 12,  //Columna que tiene que estar libre durante el salto, delante del borde delantero
        LEDGE_MIN_Y: 16,        //Repisa: altura mínima sobre los pies
        STEP_Y: 8               //Paso de los barridos verticales (no mayor que el grosor mínimo de una plataforma)
    },
    BODY: { WIDTH: 16, HEIGHT: 22, OFFSET_X: 8, OFFSET_Y: 10 }
};

export const CHIRP = {};

export const PLAYER = 
{
    ACCELERATION: 300,
    MAX_SPEED: 125,
    DECELERATION: .05, // 0-1
    JUMP_FORCE: 335, //en flicky se salta 4 veces el tamaño del player, habra que ajustarlo a medida 
};

//UI CONSTS ANDREA PQ NO ME ACLARO NEN
export const TITLE_SCREEN = 
{
    BG_COLOR: '#000000',
    KEY_START: 'SPACE'
}
