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
    ENEMY_DIED: 'enemy:died',

    /**
     * Ha aparecido un enemigo en su punto. Lo emite EnemySpawner después de entregárselo a la escena,
     * así que el enemigo ya tiene su grupo, su objetivo y su terreno.
     * Emisor: `scene.events` (inyectado en EnemySpawner).
     * OJO: quitad el listener en `this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...)`.
     * payload: (enemy: BaseEnemy)
     *
     * Ejemplo de emisión:
     *   this.emitter.emit(EVENTS.ENEMY_SPAWNED, enemy);
     */
    ENEMY_SPAWNED: 'enemy:spawned',

    /**
     * Un Chirp se ha unido al final de la fila. Lo emite FollowChain.add.
     * Emisor: `scene.events` (inyectado en FollowChain).
     * OJO: quitad el listener en `this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...)`.
     * payload: (chirp: Chirp, count: number) — count es el tamaño de la fila después de unirse.
     *
     * Ejemplo de emisión:
     *   this.emitter.emit(EVENTS.CHIRP_JOINED, chirp, this.count);
     */
    CHIRP_JOINED: 'chirp:joined',

    /**
     * Uno o más Chirps han salido de la fila (un enemigo la ha tocado o el jugador ha recibido un golpe).
     * Lo emite FollowChain.scatterFrom, solo si se ha dispersado al menos uno.
     * Emisor: `scene.events` (inyectado en FollowChain).
     * payload: (n: number, remaining: number) — dispersados y los que siguen en la fila.
     *
     * Ejemplo de emisión:
     *   this.emitter.emit(EVENTS.CHIRPS_SCATTERED, scattered.length, this.count);
     */
    CHIRPS_SCATTERED: 'chirps:scattered',

    /**
     * El líder ha entregado la fila en la zona de salida. Lo emite FollowChain.deliverAll,
     * solo si había al menos un Chirp (no se repite aunque el solape dure varios frames).
     * Emisor: `scene.events` (inyectado en FollowChain).
     * payload: (n: number) — Chirps entregados.
     *
     * Ejemplo de emisión:
     *   this.emitter.emit(EVENTS.CHIRPS_DELIVERED, delivered.length);
     */
    CHIRPS_DELIVERED: 'chirps:delivered',

    SCORE_UP: 'score:up',
    SCORE_UPDATED: 'score-updated',
};
