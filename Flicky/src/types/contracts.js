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

export {};
