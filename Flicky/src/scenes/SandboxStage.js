import { ASSET_KEYS, SANDBOX, SPRITESHEETS } from '../core/constants.js';

/**
 * Escenario de la escena Sandbox: plataformas estáticas, zona de salida y consulta del terreno.
 * Solo construye el decorado; los colliders y solapes los registra la escena.
 * Se crea en `create()`, así que se rehace entero cada vez que la escena se reinicia.
 */
export class SandboxStage
{
    /** @type {Phaser.Scene} */
    #scene;

    /**
     * @param {Phaser.Scene} _scene - Escena en la que se construye. Tiene que haber cargado ASSET_KEYS.EXIT.
     */
    constructor(_scene)
    {
        this.#scene = _scene;

        /** @type {Phaser.Physics.Arcade.StaticGroup} Suelo y plataformas de SANDBOX.PLATFORMS. */
        this.platforms = this.#createPlatforms();

        /** @type {Phaser.GameObjects.Zone} Zona de salida de los Chirps, con body estático. */
        this.exitZone = this.#createExitZone();

        /** @type {import('../types/contracts.js').TerrainQuery} Consulta del terreno que se inyecta a los enemigos. */
        this.terrain = this.#createTerrainQuery();
    }

    /**
     * Genera la textura de plataforma (una sola vez) y crea las plataformas estáticas de SANDBOX.PLATFORMS.
     * @returns {Phaser.Physics.Arcade.StaticGroup}
     */
    #createPlatforms()
    {
        if (!this.#scene.textures.exists(ASSET_KEYS.SANDBOX_PLATFORM))
        {
            this.#scene.add.graphics()
                .fillStyle(SANDBOX.PLATFORM_COLOR)
                .fillRect(0, 0, SANDBOX.PLATFORM_TILE, SANDBOX.PLATFORM_TILE)
                .generateTexture(ASSET_KEYS.SANDBOX_PLATFORM, SANDBOX.PLATFORM_TILE, SANDBOX.PLATFORM_TILE)
                .destroy();
        }

        const platforms = this.#scene.physics.add.staticGroup();
        SANDBOX.PLATFORMS.forEach((_rect) =>
        {
            platforms.create(_rect.x, _rect.y, ASSET_KEYS.SANDBOX_PLATFORM)
                .setOrigin(0)
                .setDisplaySize(_rect.w, _rect.h)
                .refreshBody();
        });
        return platforms;
    }

    /**
     * Crea la zona de salida de los Chirps: una Zone con body estático y el arte de la puerta encima.
     * En un nivel real saldrá de una capa de objetos de Tiled.
     * @returns {Phaser.GameObjects.Zone}
     */
    #createExitZone()
    {
        const rect = SANDBOX.EXIT_ZONE;
        this.#scene.add.image(rect.x + rect.w / 2, rect.y + rect.h, ASSET_KEYS.EXIT, SPRITESHEETS.EXIT.FRAME)
            .setOrigin(0.5, 1);
        const exitZone = this.#scene.add.zone(rect.x, rect.y, rect.w, rect.h).setOrigin(0);
        this.#scene.physics.add.existing(exitZone, true);
        return exitZone;
    }

    /**
     * Crea la consulta del terreno (contrato TerrainQuery).
     * El terreno son las plataformas: se filtran porque la zona de salida también tiene body estático.
     * @returns {import('../types/contracts.js').TerrainQuery}
     */
    #createTerrainQuery()
    {
        const size = SANDBOX.TERRAIN_PROBE_SIZE;
        return {
            isSolidAt: (_x, _y) => this.#scene.physics.overlapRect(_x, _y, size, size, false, true)
                .some((_body) => this.platforms.contains(_body.gameObject))
        };
    }
}
