/**
 * Contratos compartidos entre módulos (CLAUDE.md §6.1-I). Solo documentación JSDoc:
 * este archivo no se importa en tiempo de ejecución. Para usar un tipo en JSDoc:
 *   @param {import('../types/contracts.js').Stunnable} _enemy
 *
 * Estado de los contratos con el Player y Throwable (SCRUM-5/21): ver DEV_LOG #013.
 */

/**
 * Contrato *Target*: cualquier Arcade Sprite. Enemigos y Chirps solo leen `x`, `y` y `body`.
 * Se inyecta con `setTarget()`.
 * @typedef {Phaser.Physics.Arcade.Sprite} Target
 */

/**
 * Algo que se puede aturdir durante un tiempo. Throwable (SCRUM-21) llama a `stun(ms)` al solapar.
 * @typedef {object} Stunnable
 * @property {(ms: number) => void} stun
 */

/**
 * Algo que puede recibir daño.
 * @typedef {object} Damageable
 * @property {(amount: number) => void} takeDamage
 */

/**
 * Algo que puede hacer daño al jugador, pero no siempre (p. ej. un enemigo aturdido no lo hace).
 * La escena usa `isHarmful()` como processCallback del solape que emite PLAYER_HIT.
 * @typedef {object} Harmful
 * @property {() => boolean} isHarmful
 */

/**
 * Consulta del terreno sólido del nivel. La escena la crea y la inyecta con `setTerrain()`,
 * así la entidad no necesita saber si el nivel usa cuerpos estáticos o un tilemap.
 * Tiene que coincidir al píxel con la colisión real: Iggy se alinea con lo que devuelve.
 * Sandbox la implementa con `physics.overlapRect`; un nivel con tilemap, con `layer.getTileAtWorldXY(x, y)?.collides`.
 * @typedef {object} TerrainQuery
 * @property {(x: number, y: number) => boolean} isSolidAt - true si el punto (en coordenadas de mundo) es sólido.
 */

/**
 * Algo que no siempre choca con el terreno: Iggy pegado a una superficie o cruzando por el fondo, o un Chirp en la fila.
 * La escena usa `collidesWithTerrain()` como processCallback del collider con el terreno; lo que no lo cumple choca siempre.
 * @typedef {object} TerrainCollider
 * @property {() => boolean} collidesWithTerrain
 */

/**
 * Algo que puede ir en una fila detrás de un líder (FollowChain). Chirp lo cumple.
 * La fila solo usa estos miembros, así que no depende de la clase concreta.
 * @typedef {object} Follower
 * @property {boolean} active - false si se ha destruido; la fila lo descarta.
 * @property {() => boolean} canJoin - true si se puede unir ahora.
 * @property {() => void} follow - Pasa a seguir a la fila.
 * @property {(x: number, feetY: number, delta: number) => void} moveTowards - Avanza hacia un punto de la estela (centro y pies).
 * @property {(awayFromX: number) => void} scatter - Sale de la fila despedido en dirección contraria a esa x.
 * @property {() => void} deliver - Se entrega en la salida.
 */

export {};
