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
    SANDBOX: true,          //Si es false, la escena Sandbox no se registra ni se puede abrir
    SCENE_PARAM: 'scene'    //Parámetro de la URL para arrancar en Sandbox: ?scene=Sandbox
};

/**
 * Claves de las escenas. Se usan en el constructor de cada escena y en scene.start().
 */
export const SCENE_KEYS =
{
    TITLE: 'TitleScreen',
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
    GAME_SPRITESHEETS: 'assets/sprites/spritesheets/',  //Arte del juego (fuera de protoArt)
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
    IGGY: 'iggy',
    CHIRP: 'chirp',
    EXIT: 'exit',
    SPAWN_GATE: 'spawnGate',
    SANDBOX_PLATFORM: 'sandboxPlatform'     //Textura generada en Sandbox, no se carga de disco
};

/**
 * Ficheros y tamaño de frame de cada spritesheet. Son de protoArt, salvo IGGY y SPAWN_GATE (GAME_SPRITESHEETS).
 * SPACING (opcional): píxeles de separación entre frames.
 */
export const SPRITESHEETS =
{
    HERO: { FILE: 'hero.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },
    SLIME: { FILE: 'slime.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },
    TIGER: { FILE: 'jumper.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32 },   //Arte provisional
    IGGY: { FILE: 'iggy.png', FRAME_WIDTH: 16, FRAME_HEIGHT: 16, SPACING: 1 },  //La hoja no es regular: solo sirven los frames 4-7
    CHIRP: { FILE: 'enemigos-objetos.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 32, FRAME: 3 },  //Arte provisional: el bichito azul
    EXIT: { FILE: 'entry.png', FRAME_WIDTH: 32, FRAME_HEIGHT: 40, FRAME: 0 },              //Arte provisional de la zona de salida
    SPAWN_GATE: { FILE: 'cat_spawner.png', FRAME_WIDTH: 16, FRAME_HEIGHT: 16, FRAME: 0 }    //FRAME: puerta vacía
};

/**
 * Claves de las animaciones. Cada clave se registra una sola vez (comprobando anims.exists).
 */
export const ANIM_KEYS =
{
    SLIME_RUN: 'slimeRun',
    TIGER_RUN: 'tigerRun',
    IGGY_CRAWL: 'iggyCrawl',
    SPAWN_GATE_WARNING: 'spawnGateWarning'
};

/**
 * Frames y velocidad de cada animación, indexados igual que ANIM_KEYS.
 * REPEAT: -1 = bucle infinito.
 */
export const ANIMS =
{
    SLIME_RUN: { START: 0, END: 3, FRAME_RATE: 10, REPEAT: -1 },
    TIGER_RUN: { START: 0, END: 3, FRAME_RATE: 8, REPEAT: -1 },
    IGGY_CRAWL: { START: 4, END: 7, FRAME_RATE: 8, REPEAT: -1 },
    SPAWN_GATE_WARNING: { START: 1, END: 6, FRAME_RATE: 6, REPEAT: -1 }     //Una vuelta dura SPAWNER.WARNING_MS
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
 * Dirección horizontal: multiplica la velocidad y decide el flipX.
 */
export const DIRECTION =
{
    LEFT: -1,
    RIGHT: 1
};

/**
 * Tipos de enemigo que conoce EnemyFactory. Son los valores de la propiedad `enemyType` de los objetos EnemySpawn de Tiled.
 */
export const ENEMY_TYPE =
{
    TIGER: 'tiger',
    IGGY: 'iggy'
};

/**
 * Escena de pruebas Sandbox (solo depuración).
 * PLATFORMS: rectángulos {x, y, w, h} con origen en la esquina superior izquierda.
 * ENEMY_SPAWNS: puntos de aparición (contrato SpawnPoint en types/contracts.js).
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
        { x: 112, y: 112, w: 96,  h: 8 },
        { x: 156, y: 120, w: 8,   h: 16 },  //Poste bajo la plataforma central: esquinas interiores con el techo
        { x: 304, y: 192, w: 16,  h: 16 },  //Escalón a la derecha: esquina interior con el suelo
        { x: 0,   y: 112, w: 40,  h: 8 },   //Encima de las laterales: Iggy cruza entre ellas por el fondo, en vertical
        { x: 280, y: 112, w: 40,  h: 8 }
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
    ENEMY_SPAWNS:
    [
        { x: 48,  y: 160, enemyType: ENEMY_TYPE.TIGER },                                                    //Plataforma izquierda
        { x: 272, y: 160, enemyType: ENEMY_TYPE.TIGER, direction: DIRECTION.LEFT, firstDelayMs: 3000 },     //Plataforma derecha
        { x: 160, y: 112, enemyType: ENEMY_TYPE.IGGY },                                                     //Plataforma central
        { x: 20,  y: 112, enemyType: ENEMY_TYPE.IGGY, direction: DIRECTION.LEFT, firstDelayMs: 2000 }       //Repisa izquierda
    ],
    GATE_DEPTH: -1,                 //Las puertas, detrás del objetivo y de los enemigos
    HIT_TINT: 0xff0000,
    HIT_TINT_MS: 150,
    HELP_TEXT_SIZE: 8,
    HELP_TEXT_MARGIN: 4,
    KEYS:
    {
        RESTART: 'R',
        BACK: 'ESC',
        SPAWN: ['ONE', 'TWO', 'THREE', 'FOUR'],     //Índice 0..3 → hueco de creación 1..4 (ver SPAWN_SLOT)
        JUMP: 'SPACE',
        STUN: 'X',                          //Aturde a todos los enemigos
        DAMAGE: 'D',                        //Quita vida a todos los enemigos
        AI_DEBUG: 'I',                      //Muestra u oculta el estado de IA sobre cada entidad
        SWAP_TARGET: 'P',                   //Reinicia alternando entre StubTarget y el Player real
        SPAWNER: 'S'                        //Arranca o para el EnemySpawner
    },
    SPAWN_SLOT: { DUMMY_ENEMY: 0, TIGER: 1, CHIRP: 2, IGGY: 3 },   //Qué crea cada hueco
    AI_DEBUG_TEXT_SIZE: 8,
    AI_DEBUG_OFFSET_Y: 20,                  //Distancia del texto de depuración sobre el centro del enemigo
    TERRAIN_PROBE_SIZE: 0,                  //Lado del rectángulo con el que el TerrainQuery consulta un punto (con 1 sobraba 1 px arriba y a la izquierda)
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
 * Estados de un punto de aparición de EnemySpawner.
 */
export const SPAWN_STATE =
{
    WAITING: 'waiting',     //Vacío: espera su tiempo, a que haya cupo y a que el jugador esté lejos
    WARNING: 'warning',     //Avisa de que va a aparecer un enemigo
    OCCUPIED: 'occupied'    //Su enemigo sigue existiendo, aunque esté aturdido
};

/**
 * Aparición y reaparición de enemigos (EnemySpawner, DEV_LOG #046). Distancias en px, tiempos en ms.
 */
export const SPAWNER =
{
    FIRST_DELAY_MS: 1000,   //Desde start() hasta el primer aviso, si el punto no indica firstDelayMs
    RESPAWN_MS: 5000,       //Desde que desaparece el enemigo hasta el siguiente aviso de su punto
    WARNING_MS: 1000,       //Duración mínima del aviso
    SAFE_DISTANCE: 48,      //No aparece nadie con el jugador más cerca que esto (3 tiles)
    MAX_ALIVE: 4            //Enemigos del spawner a la vez, contando los avisos. Provisional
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
 * Tiger: patrulla y persigue al objetivo de plataforma en plataforma (DEV_LOG #021 y #048).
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
    CHASE_DEADZONE_X: 8,        //Si el objetivo está así de cerca en horizontal, no cambia de dirección
    DECISION_MS: 400,           //Cada cuánto reevalúa (retraso de reacción)
    MISTAKE_CHANCE: 0.15,       //Probabilidad de ignorar una decisión
    ROUTE:                      //Búsqueda de rutas entre plataformas (RoutePlanner)
    {
        CELL: 8,                //Celda con la que lee el terreno (no mayor que el grosor mínimo de una plataforma)
        LAUNCH_STEP: 2,         //Separación entre los puntos de salto que prueba
        LAUNCH_TOLERANCE: 1,    //Salta cuando está así de cerca del punto de salto
        FPS: 60                 //Pasos de física por segundo con los que simula los saltos: los de Arcade por defecto
    },
    BODY: { WIDTH: 16, HEIGHT: 22, OFFSET_X: 8, OFFSET_Y: 10 }
};

/**
 * Superficies a las que se puede pegar un enemigo. X, Y: dirección desde el enemigo hacia la superficie.
 * ANGLE: giro del sprite, en grados, para que apoye los pies en ella.
 * WALL_LEFT es una pared que queda a su izquierda; WALL_RIGHT, a su derecha.
 */
export const SURFACE =
{
    FLOOR: { X: 0, Y: 1, ANGLE: 0 },
    WALL_LEFT: { X: -1, Y: 0, ANGLE: 90 },
    CEILING: { X: 0, Y: -1, ANGLE: 180 },
    WALL_RIGHT: { X: 1, Y: 0, ANGLE: -90 }
};

/**
 * Modos de la FSM interna de Iggy (solo mientras su aiState es ACTIVE).
 */
export const IGGY_MODE =
{
    CRAWL: 'crawl',     //Pegado a una superficie
    CROSS: 'cross',     //Cruzando por el fondo, en vertical, hacia otra superficie
    FALL: 'fall'        //En el aire, con gravedad
};

/**
 * Iggy: recorre el contorno del terreno sin perseguir a nadie y cruza en vertical por el fondo a plataformas cercanas (DEV_LOG #039, #042 y #043).
 * Distancias en px, velocidades en px/s, tiempos en ms.
 */
export const IGGY =
{
    SPEED: 40,
    HEALTH: 1,                  //Provisional, como el Tiger
    DECISION_MS: 3000,          //Cada cuánto decide si cambia de sentido o se despega de la superficie
    TURN_CHANCE: 0.2,           //Probabilidad de cambiar de sentido en cada decisión
    CROSS:
    {
        MAX_DISTANCE: 96,       //Solo cruza por el fondo si llega a otra superficie en esta distancia (6 tiles)
        EDGE_CHANCE: 0.5,       //Probabilidad de seguir recto por el fondo al acabarse el lateral de una plataforma
        LEAVE_CHANCE: 0.25      //Probabilidad de despegarse de un suelo o un techo en cada decisión (única salida si no tienen bordes)
    },
    PROBE:
    {
        MAX_STEP: 1,            //Avanza en pasos de esto como máximo, para no saltarse esquinas con pocos FPS
        SPACING: 4,             //Separación máxima entre sondas (menor que el grosor mínimo de una plataforma)
        SKIN: 0.5               //Distancia de las sondas al borde del body
    },
    ORIGIN: { X: 0.5, Y: 0.25 },                    //Eje de giro del sprite: tiene que coincidir con el centro del body
    BODY: { SIZE: 10, OFFSET_X: 3, OFFSET_Y: -1 }   //Cuadrado, porque los bodies de Arcade no rotan. El dibujo mide 14x8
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
    JUMP_FORCE: 300, //en flicky se salta 4 veces el tamaño del player, habra que ajustarlo a medida 
};

//UI CONSTS ANDREA PQ NO ME ACLARO NEN
export const TITLE_SCREEN = 
{
    BG_COLOR: '#000000',
    KEY_START: 'SPACE'
}
