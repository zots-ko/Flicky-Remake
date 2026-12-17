import { ANIM_KEYS, ANIMS, ASSET_KEYS, ASSET_PATHS, ENEMY_STATE, FONTS, SANDBOX, SCENE_KEYS, SPRITESHEETS } from '../core/constants.js';
import { EVENTS } from '../core/events.js';
import { StubTarget } from '../entities/StubTarget.js';
import { DummyEnemy } from '../entities/enemies/DummyEnemy.js';
import { Tiger } from '../entities/enemies/Tiger.js';

/**
 * Escena de pruebas para mecánicas aisladas (solo depuración).
 * Solo se registra si DEBUG.SANDBOX es true.
 *
 * Contiene suelo y plataformas estáticas, un StubTarget que hace de Player
 * y un grupo `hazards` donde van las entidades hostiles. La escena registra
 * colisiones y solapes, inyecta objetivo y terreno a los enemigos y emite
 * EVENTS.PLAYER_HIT, como hará cualquier nivel.
 *
 * Teclas: flechas/SPACE mueven al StubTarget, 1 crea un DummyEnemy, 2 un Tiger, 3 una caja de prueba,
 * X aturde y D daña a todos los enemigos, I muestra el estado de IA, R reinicia y ESC vuelve al menú.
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
        this.load.spritesheet(ASSET_KEYS.TIGER, SPRITESHEETS.TIGER.FILE,
            {frameWidth: SPRITESHEETS.TIGER.FRAME_WIDTH, frameHeight: SPRITESHEETS.TIGER.FRAME_HEIGHT});

        this.load.setPath(ASSET_PATHS.FONTS);
        this.load.bitmapFont(ASSET_KEYS.UI_FONT, FONTS.UI.PNG, FONTS.UI.FNT);
    }

    create()
    {
        this.cameras.main.setBackgroundColor(SANDBOX.BACKGROUND_COLOR);
        this.enemiesDefeated = 0;
        this.aiDebugVisible = true;
        /** @type {Map<Phaser.GameObjects.GameObject, Phaser.GameObjects.BitmapText>} */
        this.aiDebugLabels = new Map();

        this.registerAnimations();
        this.createPlatforms();
        this.createTerrainQuery();
        this.createStubTarget();
        this.hazards = this.physics.add.group({collideWorldBounds: true});

        this.registerCollisions();
        this.registerDebugKeys();
        this.createHelpText();
    }

    update()
    {
        this.updateAiDebugLabels();
    }

    /**
     * Registra las animaciones de los enemigos. El AnimationManager es global,
     * así que cada clave se crea una sola vez aunque la escena se reinicie.
     */
    registerAnimations()
    {
        const sheetAnims =
        [
            { key: ANIM_KEYS.SLIME_RUN, texture: ASSET_KEYS.SLIME, frames: ANIMS.SLIME_RUN },
            { key: ANIM_KEYS.TIGER_RUN, texture: ASSET_KEYS.TIGER, frames: ANIMS.TIGER_RUN }
        ];
        sheetAnims
            .filter((_anim) => !this.anims.exists(_anim.key))
            .forEach((_anim) =>
            {
                this.anims.create(
                {
                    key: _anim.key,
                    frames: this.anims.generateFrameNumbers(_anim.texture,
                        {start: _anim.frames.START, end: _anim.frames.END}),
                    frameRate: _anim.frames.FRAME_RATE,
                    repeat: _anim.frames.REPEAT
                });
            });
    }

    /**
     * Crea la consulta del terreno (contrato TerrainQuery) que se inyecta a los enemigos.
     * En Sandbox el terreno son las plataformas, los únicos cuerpos estáticos de la escena.
     */
    createTerrainQuery()
    {
        const size = SANDBOX.TERRAIN_PROBE_SIZE;
        /** @type {import('../types/contracts.js').TerrainQuery} */
        this.terrain =
        {
            isSolidAt: (_x, _y) => this.physics.overlapRect(_x, _y, size, size, false, true).length > 0
        };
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
        keyboard.on('keydown-' + SANDBOX.KEYS.AI_DEBUG, () =>
        {
            this.aiDebugVisible = !this.aiDebugVisible;
        });
    }

    /**
     * Crea la entidad asociada a un hueco (0..2). El hueco 1 crea un DummyEnemy y el 2 un Tiger;
     * hasta que exista Chirp (S3), el hueco 3 crea una caja hostil de prueba.
     * @param {number} _slot - Índice del hueco de creación.
     */
    spawnEntity(_slot)
    {
        if (_slot === SANDBOX.SPAWN_SLOT.DUMMY_ENEMY)
        {
            this.addEnemy(new DummyEnemy(this, this.enemySpawnX(), this.enemySpawnY()));
            return;
        }
        if (_slot === SANDBOX.SPAWN_SLOT.TIGER)
        {
            this.addEnemy(new Tiger(this, this.enemySpawnX(), this.enemySpawnY()));
            return;
        }
        this.spawnProbe(_slot);
    }

    /**
     * Mete un enemigo en `hazards` y le inyecta el objetivo y el terreno, como hará cualquier nivel.
     * @param {import('../entities/enemies/BaseEnemy.js').BaseEnemy} _enemy - Enemigo recién creado.
     */
    addEnemy(_enemy)
    {
        this.hazards.add(_enemy);
        _enemy.setTarget(this.stubTarget).setTerrain(this.terrain);
    }

    /** @returns {number} X de aparición de los enemigos: junto al StubTarget. */
    enemySpawnX()
    {
        return this.stubTarget.x + SANDBOX.ENEMY_SPAWN_OFFSET_X;
    }

    /** @returns {number} Y de aparición de los enemigos: sobre el StubTarget. */
    enemySpawnY()
    {
        return this.stubTarget.y - SANDBOX.PROBE_DROP_OFFSET_Y;
    }

    /**
     * Pinta sobre cada enemigo su estado de IA: el modo interno si lo tiene y está ACTIVE
     * (p. ej. patrol/chase del Tiger), o su aiState si no. Borra las etiquetas de los enemigos destruidos.
     */
    updateAiDebugLabels()
    {
        this.aiDebugLabels.forEach((_label, _enemy) =>
        {
            if (!_enemy.active)
            {
                _label.destroy();
                this.aiDebugLabels.delete(_enemy);
            }
        });

        this.hazards.getChildren()
            .filter((_child) => typeof _child.aiState === 'string')
            .forEach((_enemy) =>
            {
                let label = this.aiDebugLabels.get(_enemy);
                if (!label)
                {
                    label = this.add.bitmapText(0, 0, ASSET_KEYS.UI_FONT, '', SANDBOX.AI_DEBUG_TEXT_SIZE).setOrigin(0.5);
                    this.aiDebugLabels.set(_enemy, label);
                }
                const text = _enemy.aiState === ENEMY_STATE.ACTIVE && _enemy.mode ? _enemy.mode : _enemy.aiState;
                label.setVisible(this.aiDebugVisible)
                    .setPosition(_enemy.x, _enemy.y - SANDBOX.AI_DEBUG_OFFSET_Y)
                    .setText(text);
            });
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
            'SANDBOX 1 dummy 2 tiger 3 box R reset\n'
            + 'X stun D dmg I ai ESC menu KO: ' + this.enemiesDefeated
        );
    }
}
