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
    CHIRP: 'chirp',
    EXIT: 'exit',
    SANDBOX_PLATFORM: 'sandboxPlatform'     //Textura generada en Sandbox, no se carga de disco
};

/**
 * Ficheros y tamaño de frame de cada spritesheet de protoArt.
 */
export const SPRITESHEETS =
{
    HERO: { FILE: 'hero.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },
    SLIME: { FILE: 'slime.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },
    TIGER: { FILE: 'jumper.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },   //Arte provisional
    CHIRP: { FILE: 'enemigos-objetos.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32, FRAME: 3 },  //Arte provisional: el bichito azul
    EXIT: { FILE: 'entry.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 40, FRAME: 0 }               //Arte provisional de la zona de salida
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
    TARGET_SPAWN: { x: 160, y: 180 },          //Donde aparece el objetivo (StubTarget o Player)
    EXIT_ZONE: { x: 8, y: 168, w: 24, h: 40 },  //Zona de salida de los Chirps, sobre el suelo a la izquierda
    CHIRP_SPAWNS:                   //La tecla 3 crea los Chirps en estos puntos, por turnos
    [
        { x: 68,  y: 145 },         //Plataforma izquierda
        { x: 252, y: 145 },         //Plataforma derecha
        { x: 160, y: 97 },          //Plataforma central
        { x: 96,  y: 193 },         //Suelo
        { x: 240, y: 193 }          //Suelo
    ],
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
        AI_DEBUG: 'I',                      //Muestra u oculta el estado de IA sobre cada entidad
        SWAP_TARGET: 'P'                    //Reinicia alternando entre StubTarget y el Player real
    },
    SPAWN_SLOT: { DUMMY_ENEMY: 0, TIGER: 1, CHIRP: 2 },   //Qué crea cada hueco
    AI_DEBUG_TEXT_SIZE: 8,
    AI_DEBUG_OFFSET_Y: 20,                  //Distancia del texto de depuración sobre el centro del enemigo
    TERRAIN_PROBE_SIZE: 1,                  //Lado del rectángulo con el que el TerrainQuery consulta un punto
    STUN_TEST_MS: 1000,
    DAMAGE_TEST: 1,
    ENEMY_SPAWN_OFFSET_X: 48,               //Los enemigos aparecen a esta distancia horizontal del objetivo...
    ENEMY_SPAWN_OFFSET_Y: 40                //...y a esta por encima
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

/**
 * Estados de IA de un Chirp (aiState de Chirp). No son enemigos: no comparten ENEMY_STATE (DEV_LOG #028).
 */
export const CHIRP_STATE =
{
    IDLE: 'idle',               //Espera dando saltitos; se puede recoger
    FOLLOWING: 'following',     //En la fila, detrás del líder
    SCATTERED: 'scattered',     //Despedido; vuelve a IDLE al tocar el suelo
    DELIVERED: 'delivered'      //Entregado en la salida; se destruye
};

/**
 * Chirps y su fila (Chirp y FollowChain, DEV_LOG #028).
 * Distancias en px, velocidades en px/s, tiempos en ms.
 * El historial de la estela no es una constante: se calcula como MAX_FOLLOWERS · SPACING_STEPS + 1.
 */
export const CHIRP =
{
    TRAIL_STEP: 2,              //La estela guarda un punto cada vez que el líder recorre esta distancia
    SPACING_STEPS: 8,           //Puntos de estela entre dos chirps de la fila (8 · 2 = 16 px)
    MAX_FOLLOWERS: 8,
    CATCH_UP_SPEED: 220,        //Velocidad máxima hacia su sitio en la fila (mayor que la del Player)
    GATHER_SPEED: 90,           //Con el líder quieto, la fila avanza por la estela a esta velocidad hasta apilarse sobre él
    STILL_SPEED: 20,            //Por debajo de esta velocidad el líder se considera quieto (el Player frena con inercia: DEV_LOG #031)
    SCATTER_SPEED_X: 80,
    SCATTER_SPEED_Y: 200,
    SCATTER_SPREAD: 0.3,        //Variación aleatoria (±30 %) de la velocidad de dispersión
    IDLE_HOP_MS: 900,           //Tiempo en el suelo entre dos saltitos...
    IDLE_HOP_JITTER_MS: 300,    //...más un extra aleatorio de hasta esto, para que no salten a la vez
    IDLE_HOP_FORCE: 120,        //≈16 px de altura
    BODY: { WIDTH: 10, HEIGHT: 14, OFFSET_X: 10, OFFSET_Y: 10 }
};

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
