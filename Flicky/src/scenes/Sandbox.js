import { ASSET_KEYS, ASSET_PATHS, FONTS, SANDBOX, SCENE_KEYS, SPRITESHEETS } from '../core/constants.js';
import { EVENTS } from '../core/events.js';
import { StubTarget } from '../entities/StubTarget.js';

/**
 * Escena de pruebas para mecánicas aisladas (solo depuración).
 * Solo se registra si DEBUG.SANDBOX es true.
 *
 * Contiene suelo y plataformas estáticas, un StubTarget que hace de Player
 * y un grupo `hazards` donde van las entidades hostiles. La escena registra
 * colisiones y solapes y emite EVENTS.PLAYER_HIT, como hará cualquier nivel.
 *
 * Teclas: flechas/SPACE mueven al StubTarget, 1/2/3 crean entidades,
 * R reinicia y ESC vuelve al menú.
 */
export class Sandbox extends Phaser.Scene
{
    constructor()
    {
        super({key: SCENE_KEYS.SANDBOX});
    }

    preload()
    {
        this.load.setPath(ASSET_PATHS.SPRITESHEETS);
        this.load.spritesheet(ASSET_KEYS.HERO, SPRITESHEETS.HERO.FILE,
            {frameWidth: SPRITESHEETS.HERO.FRAME_WIDTH, frameHeight: SPRITESHEETS.HERO.FRAME_HEIGHT});

        this.load.setPath(ASSET_PATHS.FONTS);
        this.load.bitmapFont(ASSET_KEYS.UI_FONT, FONTS.UI.PNG, FONTS.UI.FNT);
    }

    create()
    {
        this.cameras.main.setBackgroundColor(SANDBOX.BACKGROUND_COLOR);

        this.createPlatforms();
        this.createStubTarget();
        this.hazards = this.physics.add.group({collideWorldBounds: true});

        this.registerCollisions();
        this.registerDebugKeys();
        this.createHelpText();
    }

    /**
     * Genera la textura de plataforma (una sola vez) y crea las plataformas estáticas de SANDBOX.PLATFORMS.
     */
    createPlatforms()
    {
        if (!this.textures.exists(ASSET_KEYS.SANDBOX_PLATFORM))
        {
            this.add.graphics()
                .fillStyle(SANDBOX.PLATFORM_COLOR)
                .fillRect(0, 0, SANDBOX.PLATFORM_TILE, SANDBOX.PLATFORM_TILE)
                .generateTexture(ASSET_KEYS.SANDBOX_PLATFORM, SANDBOX.PLATFORM_TILE, SANDBOX.PLATFORM_TILE)
                .destroy();
        }

        this.platforms = this.physics.add.staticGroup();
        SANDBOX.PLATFORMS.forEach((_rect) =>
        {
            this.platforms.create(_rect.x, _rect.y, ASSET_KEYS.SANDBOX_PLATFORM)
                .setOrigin(0)
                .setDisplaySize(_rect.w, _rect.h)
                .refreshBody();
        });
    }

    /**
     * Crea el StubTarget e inyecta sus teclas.
     */
    createStubTarget()
    {
        const controls =
        {
            cursors: this.input.keyboard.createCursorKeys(),
            jump: this.input.keyboard.addKey(SANDBOX.KEYS.JUMP)
        };
        this.stubTarget = new StubTarget(this, SANDBOX.STUB_SPAWN.x, SANDBOX.STUB_SPAWN.y, controls);
    }

    /**
     * Registra colisiones con las plataformas y el solape hostil → PLAYER_HIT.
     */
    registerCollisions()
    {
        this.physics.add.collider(this.stubTarget, this.platforms);
        this.physics.add.collider(this.hazards, this.platforms);
        this.physics.add.overlap(this.hazards, this.stubTarget, (_a, _b) =>
        {
            const hazard = _a === this.stubTarget ? _b : _a;
            this.events.emit(EVENTS.PLAYER_HIT, hazard, this.stubTarget);
        });

        //Mientras no exista el Player real, la reacción al golpe es solo visual
        this.events.on(EVENTS.PLAYER_HIT, this.onPlayerHit, this);
        //Los listeners de this.events sobreviven a scene.restart(): se quitan al apagar la escena
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.events.off(EVENTS.PLAYER_HIT, this.onPlayerHit, this);
        });
    }

    /**
     * Teclas de depuración: R reinicia, ESC vuelve al menú, 1/2/3 crean entidades.
     */
    registerDebugKeys()
    {
        const keyboard = this.input.keyboard;
        keyboard.once('keydown-' + SANDBOX.KEYS.RESTART, () => this.scene.restart());
        keyboard.once('keydown-' + SANDBOX.KEYS.BACK, () => this.scene.start(SCENE_KEYS.MENU));
        SANDBOX.KEYS.SPAWN.forEach((_keyName, _slot) =>
        {
            keyboard.on('keydown-' + _keyName, () => this.spawnEntity(_slot));
        });
    }

    /**
     * Crea la entidad asociada a un hueco (0..2). Hasta que existan BaseEnemy (S1),
     * Tiger (S2) y Chirp (S3), cada hueco crea una caja hostil de prueba de un color.
     * @param {number} _slot - Índice del hueco de creación.
     */
    spawnEntity(_slot)
    {
        const probe = this.add.rectangle(
            this.stubTarget.x,
            this.stubTarget.y - SANDBOX.PROBE_DROP_OFFSET_Y,
            SANDBOX.PROBE_SIZE,
            SANDBOX.PROBE_SIZE,
            SANDBOX.PROBE_COLORS[_slot]
        );
        this.hazards.add(probe);
    }

    /**
     * Reacción visual provisional del StubTarget al recibir PLAYER_HIT.
     * @param {Phaser.GameObjects.GameObject} _enemy - Entidad que ha tocado al objetivo.
     * @param {StubTarget} _player - Objetivo tocado.
     */
    onPlayerHit(_enemy, _player)
    {
        _player.setTint(SANDBOX.HIT_TINT);
        this.time.delayedCall(SANDBOX.HIT_TINT_MS, () => _player.clearTint());
    }

    createHelpText()
    {
        this.add.bitmapText(
            SANDBOX.HELP_TEXT_MARGIN,
            SANDBOX.HELP_TEXT_MARGIN,
            ASSET_KEYS.UI_FONT,
            'SANDBOX  1/2/3 spawn  R reset  ESC menu',
            SANDBOX.HELP_TEXT_SIZE
        );
    }
}
