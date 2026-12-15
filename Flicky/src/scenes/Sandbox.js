import { ANIM_KEYS, ANIMS, ASSET_KEYS, ASSET_PATHS, FONTS, SANDBOX, SCENE_KEYS, SPRITESHEETS } from '../core/constants.js';
import { EVENTS } from '../core/events.js';
import { StubTarget } from '../entities/StubTarget.js';
import { DummyEnemy } from '../entities/enemies/DummyEnemy.js';

/**
 * Escena de pruebas para mecánicas aisladas (solo depuración).
 * Solo se registra si DEBUG.SANDBOX es true.
 *
 * Contiene suelo y plataformas estáticas, un StubTarget que hace de Player
 * y un grupo `hazards` donde van las entidades hostiles. La escena registra
 * colisiones y solapes y emite EVENTS.PLAYER_HIT, como hará cualquier nivel.
 *
 * Teclas: flechas/SPACE mueven al StubTarget, 1/2/3 crean entidades,
 * X aturde y D daña a todos los enemigos, R reinicia y ESC vuelve al menú.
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
        this.load.spritesheet(ASSET_KEYS.SLIME, SPRITESHEETS.SLIME.FILE,
            {frameWidth: SPRITESHEETS.SLIME.FRAME_WIDTH, frameHeight: SPRITESHEETS.SLIME.FRAME_HEIGHT});

        this.load.setPath(ASSET_PATHS.FONTS);
        this.load.bitmapFont(ASSET_KEYS.UI_FONT, FONTS.UI.PNG, FONTS.UI.FNT);
    }

    create()
    {
        this.cameras.main.setBackgroundColor(SANDBOX.BACKGROUND_COLOR);
        this.enemiesDefeated = 0;

        this.registerAnimations();
        this.createPlatforms();
        this.createStubTarget();
        this.hazards = this.physics.add.group({collideWorldBounds: true});

        this.registerCollisions();
        this.registerDebugKeys();
        this.createHelpText();
    }

    /**
     * Registra las animaciones de los enemigos. El AnimationManager es global,
     * así que cada clave se crea una sola vez aunque la escena se reinicie.
     */
    registerAnimations()
    {
        if (!this.anims.exists(ANIM_KEYS.SLIME_RUN))
        {
            this.anims.create(
            {
                key: ANIM_KEYS.SLIME_RUN,
                frames: this.anims.generateFrameNumbers(ASSET_KEYS.SLIME,
                    {start: ANIMS.SLIME_RUN.START, end: ANIMS.SLIME_RUN.END}),
                frameRate: ANIMS.SLIME_RUN.FRAME_RATE,
                repeat: ANIMS.SLIME_RUN.REPEAT
            });
        }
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
     * Un enemigo que no es dañino en ese momento (isHarmful() false, p. ej. aturdido) no emite PLAYER_HIT.
     */
    registerCollisions()
    {
        this.physics.add.collider(this.stubTarget, this.platforms);
        this.physics.add.collider(this.hazards, this.platforms);
        this.physics.add.overlap(this.hazards, this.stubTarget,
            (_a, _b) =>
            {
                this.events.emit(EVENTS.PLAYER_HIT, this.getHazard(_a, _b), this.stubTarget);
            },
            (_a, _b) => this.getHazard(_a, _b).isHarmful?.() ?? true
        );

        //Mientras no exista el Player real, la reacción al golpe es solo visual
        this.events.on(EVENTS.PLAYER_HIT, this.onPlayerHit, this);
        this.events.on(EVENTS.ENEMY_DIED, this.onEnemyDied, this);
        //Los listeners de this.events sobreviven a scene.restart(): se quitan al apagar la escena
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.events.off(EVENTS.PLAYER_HIT, this.onPlayerHit, this);
            this.events.off(EVENTS.ENEMY_DIED, this.onEnemyDied, this);
        });
    }

    /**
     * Devuelve, de los dos objetos de un solape hazards↔StubTarget, el que es hostil.
     * @param {Phaser.GameObjects.GameObject} _a
     * @param {Phaser.GameObjects.GameObject} _b
     * @returns {Phaser.GameObjects.GameObject}
     */
    getHazard(_a, _b)
    {
        return _a === this.stubTarget ? _b : _a;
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
        keyboard.on('keydown-' + SANDBOX.KEYS.STUN, () => this.stunAll(SANDBOX.STUN_TEST_MS));
        keyboard.on('keydown-' + SANDBOX.KEYS.DAMAGE, () => this.damageAll(SANDBOX.DAMAGE_TEST));
    }

    /**
     * Crea la entidad asociada a un hueco (0..2). El hueco 1 crea un DummyEnemy;
     * hasta que existan Tiger (S2) y Chirp (S3), los huecos 2 y 3 crean cajas hostiles de prueba.
     * @param {number} _slot - Índice del hueco de creación.
     */
    spawnEntity(_slot)
    {
        if (_slot === SANDBOX.SPAWN_SLOT.DUMMY_ENEMY)
        {
            this.spawnDummyEnemy();
            return;
        }
        this.spawnProbe(_slot);
    }

    /**
     * Crea un DummyEnemy junto al StubTarget, lo mete en `hazards` y le inyecta el objetivo.
     */
    spawnDummyEnemy()
    {
        const enemy = new DummyEnemy(
            this,
            this.stubTarget.x + SANDBOX.ENEMY_SPAWN_OFFSET_X,
            this.stubTarget.y - SANDBOX.PROBE_DROP_OFFSET_Y
        );
        this.hazards.add(enemy);
        enemy.setTarget(this.stubTarget);
    }

    /**
     * Aturde a todos los hostiles que cumplen Stunnable (`types/contracts.js`).
     * @param {number} _ms - Duración del aturdimiento.
     */
    stunAll(_ms)
    {
        this.hazards.getChildren()
            .filter((_child) => typeof _child.stun === 'function')
            .forEach((_enemy) => _enemy.stun(_ms));
    }

    /**
     * Daña a todos los hostiles que cumplen Damageable (`types/contracts.js`). Se copia la lista
     * porque los que mueren se destruyen y salen del grupo mientras se recorre.
     * @param {number} _amount - Daño a aplicar.
     */
    damageAll(_amount)
    {
        this.hazards.getChildren()
            .filter((_child) => typeof _child.takeDamage === 'function')
            .forEach((_enemy) => _enemy.takeDamage(_amount));
    }

    /**
     * Crea una caja hostil de prueba del color del hueco.
     * @param {number} _slot - Índice del hueco de creación.
     */
    spawnProbe(_slot)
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

    /**
     * Cuenta los enemigos muertos (para comprobar que ENEMY_DIED llega una sola vez).
     * @param {import('../entities/enemies/BaseEnemy.js').BaseEnemy} _enemy - Enemigo que ha muerto.
     */
    onEnemyDied(_enemy)
    {
        this.enemiesDefeated++;
        this.updateHelpText();
    }

    createHelpText()
    {
        this.helpText = this.add.bitmapText(
            SANDBOX.HELP_TEXT_MARGIN,
            SANDBOX.HELP_TEXT_MARGIN,
            ASSET_KEYS.UI_FONT,
            '',
            SANDBOX.HELP_TEXT_SIZE
        );
        this.updateHelpText();
    }

    updateHelpText()
    {
        this.helpText.setText(
            'SANDBOX  1/2/3 spawn  R reset  ESC menu\n'
            + 'X stun  D damage  KO: ' + this.enemiesDefeated
        );
    }
}
