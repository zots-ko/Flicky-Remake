/**
 * Tabla centralizada de nombres de eventos del juego.
 * Evita "strings mágicos" repartidos por el código.
 *
 * Documentad cada evento con su payload, el emisor por el que viaja y un ejemplo de emisión.
 */

export const EVENTS =
{
    PLAYER_READY: 'player:ready',
    /**
     * Un enemigo ha tocado al jugador. Lo emite la escena (o nivel) al detectar el solape
     * enemigo↔jugador; la escena no aplica el daño: el Player escucha y decide qué pasa.
     * Emisor: `scene.events` de la escena donde están jugador y enemigos.
     * OJO: los listeners de `scene.events` sobreviven a `scene.restart()`; quitadlos en
     * `this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...)`.
     * payload: (enemy: Phaser.Physics.Arcade.Sprite, player: Phaser.Physics.Arcade.Sprite)
     *
     * Ejemplo de emisión:
     *   this.events.emit(EVENTS.PLAYER_HIT, enemy, player);
     *
     * Estado del contrato: pendiente de confirmar con Joel (SCRUM-5). Ver DEV_LOG.
     */
    PLAYER_HIT: 'player:hit',

    /**
     * Un enemigo ha muerto. Lo emite el propio enemigo (BaseEnemy.die) una sola vez,
     * justo antes de destruirse, así que en el listener todavía tiene `x` e `y`.
     * Emisor: `scene.events` de la escena del enemigo.
     * OJO: quitad el listener en `this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...)`.
     * payload: (enemy: BaseEnemy)
     *
     * Ejemplo de emisión:
     *   this.scene.events.emit(EVENTS.ENEMY_DIED, this);
     */
    ENEMY_DIED: 'enemy:died'
};
