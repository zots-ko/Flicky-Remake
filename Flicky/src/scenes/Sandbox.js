import { ANIM_KEYS, ANIMS, ASSET_KEYS, ASSET_PATHS, ENEMY_STATE, FONTS, SANDBOX, SCENE_KEYS, SPRITESHEETS } from '../core/constants.js';
import { EVENTS } from '../core/events.js';
import { StubTarget } from '../entities/StubTarget.js';
import { Player } from '../entities/player.js';
import { Chirp } from '../entities/Chirp.js';
import { FollowChain } from '../entities/FollowChain.js';
import { DummyEnemy } from '../entities/enemies/DummyEnemy.js';
import { Tiger } from '../entities/enemies/Tiger.js';
import { AiDebugOverlay } from '../ui/AiDebugOverlay.js';

/**
 * @typedef {object} SandboxData
 * @property {boolean} [useRealPlayer] - true para usar el Player real (SCRUM-5) en lugar del StubTarget.
 */

/**
 * Escena de pruebas para mecánicas aisladas (solo depuración).
 * Solo se registra si DEBUG.SANDBOX es true.
 *
 * Contiene suelo y plataformas estáticas, un objetivo (StubTarget o el Player real), un grupo `hazards`
 * con los enemigos, un grupo `chirps`, su fila (FollowChain) y una zona de salida. La escena registra
 * colisiones y solapes, inyecta dependencias y emite EVENTS.PLAYER_HIT, como hará cualquier nivel.
 *
 * Teclas: flechas/SPACE mueven al objetivo, 1 crea un DummyEnemy, 2 un Tiger, 3 un Chirp,
 * X aturde y D daña a todos los enemigos, I muestra el estado de IA, P alterna StubTarget/Player,
 * R reinicia y ESC vuelve al menú.
 */
export class Sandbox extends Phaser.Scene
{
    constructor()
    {
        super({key: SCENE_KEYS.SANDBOX});
    }

    /**
     * @param {SandboxData} _data - Datos de `scene.restart()`.
     */
    init(_data)
    {
        this.useRealPlayer = _data.useRealPlayer === true;
    }

    preload()
    {
        this.load.setPath(ASSET_PATHS.SPRITESHEETS);
        const sheets =
        [
            { key: ASSET_KEYS.HERO, sheet: SPRITESHEETS.HERO },
            { key: ASSET_KEYS.SLIME, sheet: SPRITESHEETS.SLIME },
            { key: ASSET_KEYS.TIGER, sheet: SPRITESHEETS.TIGER },
            { key: ASSET_KEYS.CHIRP, sheet: SPRITESHEETS.CHIRP },
            { key: ASSET_KEYS.EXIT, sheet: SPRITESHEETS.EXIT }
        ];
        sheets.forEach(({ key, sheet }) =>
        {
            this.load.spritesheet(key, sheet.FILE, {frameWidth: sheet.FRAME_WIDTH, frameHeight: sheet.FRAME_HEIGHT});
        });

        this.load.setPath(ASSET_PATHS.FONTS);
        this.load.bitmapFont(ASSET_KEYS.UI_FONT, FONTS.UI.PNG, FONTS.UI.FNT);
    }

    create()
    {
        this.cameras.main.setBackgroundColor(SANDBOX.BACKGROUND_COLOR);
        this.enemiesDefeated = 0;
        this.chirpsDelivered = 0;
        this.chirpSpawnIndex = 0;

        this.registerAnimations();
        this.createPlatforms();
        this.createTerrainQuery();
        this.createExitZone();
        this.createTarget();
        this.hazards = this.physics.add.group({collideWorldBounds: true});
        this.chirps = this.physics.add.group({collideWorldBounds: true});
        this.chain = new FollowChain(this.target, this.events);
        this.aiDebug = new AiDebugOverlay(this,
            {font: ASSET_KEYS.UI_FONT, size: SANDBOX.AI_DEBUG_TEXT_SIZE, offsetY: SANDBOX.AI_DEBUG_OFFSET_Y},
            //Enemigos: su modo interno (p. ej. patrol/chase) si están ACTIVE; si no, y en los Chirps, su aiState
            (_entity) => _entity.aiState === ENEMY_STATE.ACTIVE && _entity.mode ? _entity.mode : _entity.aiState);

        this.createHelpText();
        this.registerCollisions();
        this.registerChirpOverlaps();
        this.registerEvents();
        this.registerDebugKeys();
    }

    /**
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    update(_time, _delta)
    {
        this.chain.update(_delta);
        this.aiDebug.update([...this.hazards.getChildren(), ...this.chirps.getChildren()]);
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
     * En Sandbox el terreno son las plataformas: se filtran porque la zona de salida también tiene body estático.
     */
    createTerrainQuery()
    {
        const size = SANDBOX.TERRAIN_PROBE_SIZE;
        /** @type {import('../types/contracts.js').TerrainQuery} */
        this.terrain =
        {
            isSolidAt: (_x, _y) => this.physics.overlapRect(_x, _y, size, size, false, true)
                .some((_body) => this.platforms.contains(_body.gameObject))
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
     * Crea la zona de salida de los Chirps: una Zone con body estático y el arte de la puerta encima.
     * En un nivel real saldrá de una capa de objetos de Tiled.
     */
    createExitZone()
    {
        const rect = SANDBOX.EXIT_ZONE;
        this.add.image(rect.x + rect.w / 2, rect.y + rect.h, ASSET_KEYS.EXIT, SPRITESHEETS.EXIT.FRAME).setOrigin(0.5, 1);
        this.exitZone = this.add.zone(rect.x, rect.y, rect.w, rect.h).setOrigin(0);
        this.physics.add.existing(this.exitZone, true);
    }

    /**
     * Crea el objetivo: el Player real (SCRUM-5) si `useRealPlayer`, o el StubTarget con sus teclas inyectadas.
     */
    createTarget()
    {
        if (this.useRealPlayer)
        {
            this.target = new Player(this, SANDBOX.TARGET_SPAWN.x, SANDBOX.TARGET_SPAWN.y, ASSET_KEYS.HERO);
            this.target.setCollideWorldBounds(true);
            return;
        }
        const controls =
        {
            cursors: this.input.keyboard.createCursorKeys(),
            jump: this.input.keyboard.addKey(SANDBOX.KEYS.JUMP)
        };
        this.target = new StubTarget(this, SANDBOX.TARGET_SPAWN.x, SANDBOX.TARGET_SPAWN.y, controls);
    }

    /**
     * Registra colisiones con las plataformas y el solape hostil → PLAYER_HIT.
     * Un enemigo que no es dañino en ese momento (isHarmful() false, p. ej. aturdido) no emite PLAYER_HIT.
     */
    registerCollisions()
    {
        this.physics.add.collider(this.target, this.platforms);
        this.physics.add.collider(this.hazards, this.platforms);
        this.physics.add.overlap(this.hazards, this.target,
            (_a, _b) =>
            {
                this.events.emit(EVENTS.PLAYER_HIT, this.otherThan(_a, _b, this.target), this.target);
            },
            (_a, _b) => this.isHarmful(this.otherThan(_a, _b, this.target))
        );
    }

    /**
     * Conecta los Chirps con el terreno, el objetivo, los enemigos y la salida (DEV_LOG #028):
     * - Chirps ↔ plataformas, solo si `collidesWithTerrain()` (en la fila la atraviesan).
     * - Objetivo ↔ Chirp que `canJoin()` → se une a la fila.
     * - Enemigo dañino ↔ Chirp de la fila → se dispersa desde ese Chirp hasta el final.
     * - Objetivo ↔ salida con la fila no vacía → se entrega la fila.
     */
    registerChirpOverlaps()
    {
        this.physics.add.collider(this.chirps, this.platforms, null,
            (_a, _b) => this.pickChirp(_a, _b).collidesWithTerrain());

        this.physics.add.overlap(this.target, this.chirps,
            (_a, _b) => this.chain.add(this.pickChirp(_a, _b)),
            (_a, _b) => this.pickChirp(_a, _b).canJoin());

        this.physics.add.overlap(this.hazards, this.chirps,
            (_a, _b) =>
            {
                const chirp = this.pickChirp(_a, _b);
                this.chain.scatterFrom(this.chain.indexOf(chirp), this.otherThan(_a, _b, chirp).x);
            },
            (_a, _b) =>
            {
                const chirp = this.pickChirp(_a, _b);
                return this.chain.indexOf(chirp) >= 0 && this.isHarmful(this.otherThan(_a, _b, chirp));
            });

        this.physics.add.overlap(this.target, this.exitZone,
            () => this.chain.deliverAll(),
            () => this.chain.count > 0);
    }

    /**
     * Escucha los eventos que usa la escena y los quita al apagarla:
     * los listeners de this.events sobreviven a scene.restart() (DEV_LOG #014).
     */
    registerEvents()
    {
        const listeners =
        [
            [EVENTS.PLAYER_HIT, this.onPlayerHit],
            [EVENTS.ENEMY_DIED, this.onEnemyDied],
            [EVENTS.CHIRP_JOINED, this.updateHelpText],
            [EVENTS.CHIRPS_SCATTERED, this.updateHelpText],
            [EVENTS.CHIRPS_DELIVERED, this.onChirpsDelivered]
        ];
        listeners.forEach(([_event, _handler]) => this.events.on(_event, _handler, this));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            listeners.forEach(([_event, _handler]) => this.events.off(_event, _handler, this));
        });
    }

    /**
     * Teclas de depuración: R reinicia, P reinicia alternando el objetivo, ESC vuelve al menú, 1/2/3 crean entidades.
     */
    registerDebugKeys()
    {
        const keyboard = this.input.keyboard;
        keyboard.once('keydown-' + SANDBOX.KEYS.RESTART,
            () => this.scene.restart({useRealPlayer: this.useRealPlayer}));
        keyboard.once('keydown-' + SANDBOX.KEYS.SWAP_TARGET,
            () => this.scene.restart({useRealPlayer: !this.useRealPlayer}));
        keyboard.once('keydown-' + SANDBOX.KEYS.BACK, () => this.scene.start(SCENE_KEYS.MENU));

        const spawners = new Map(
        [
            [SANDBOX.SPAWN_SLOT.DUMMY_ENEMY, () => this.addEnemy(new DummyEnemy(this, this.enemySpawnX(), this.enemySpawnY()))],
            [SANDBOX.SPAWN_SLOT.TIGER, () => this.addEnemy(new Tiger(this, this.enemySpawnX(), this.enemySpawnY()))],
            [SANDBOX.SPAWN_SLOT.CHIRP, () => this.spawnChirp()]
        ]);
        SANDBOX.KEYS.SPAWN.forEach((_keyName, _slot) =>
        {
            keyboard.on('keydown-' + _keyName, () => spawners.get(_slot)?.());
        });

        keyboard.on('keydown-' + SANDBOX.KEYS.STUN, () => this.stunAll(SANDBOX.STUN_TEST_MS));
        keyboard.on('keydown-' + SANDBOX.KEYS.DAMAGE, () => this.damageAll(SANDBOX.DAMAGE_TEST));
        keyboard.on('keydown-' + SANDBOX.KEYS.AI_DEBUG, () => this.aiDebug.toggle());
    }

    /**
     * Mete un enemigo en `hazards` y le inyecta el objetivo y el terreno, como hará cualquier nivel.
     * @param {import('../entities/enemies/BaseEnemy.js').BaseEnemy} _enemy - Enemigo recién creado.
     */
    addEnemy(_enemy)
    {
        this.hazards.add(_enemy);
        _enemy.setTarget(this.target).setTerrain(this.terrain);
    }

    /**
     * Crea un Chirp en el siguiente punto de SANDBOX.CHIRP_SPAWNS (por turnos).
     */
    spawnChirp()
    {
        const point = SANDBOX.CHIRP_SPAWNS[this.chirpSpawnIndex];
        this.chirpSpawnIndex = (this.chirpSpawnIndex + 1) % SANDBOX.CHIRP_SPAWNS.length;
        this.chirps.add(new Chirp(this, point.x, point.y));
    }

    /** @returns {number} X de aparición de los enemigos: junto al objetivo. */
    enemySpawnX()
    {
        return this.target.x + SANDBOX.ENEMY_SPAWN_OFFSET_X;
    }

    /** @returns {number} Y de aparición de los enemigos: sobre el objetivo. */
    enemySpawnY()
    {
        return this.target.y - SANDBOX.ENEMY_SPAWN_OFFSET_Y;
    }

    /**
     * De los dos objetos de un solape, devuelve el que no es `_known`.
     * Phaser puede pasar los objetos en cualquier orden según sean sprites o grupos.
     * @param {Phaser.GameObjects.GameObject} _a
     * @param {Phaser.GameObjects.GameObject} _b
     * @param {Phaser.GameObjects.GameObject} _known
     * @returns {Phaser.GameObjects.GameObject}
     */
    otherThan(_a, _b, _known)
    {
        return _a === _known ? _b : _a;
    }

    /**
     * @param {Phaser.GameObjects.GameObject} _a
     * @param {Phaser.GameObjects.GameObject} _b
     * @returns {Chirp} El Chirp de los dos objetos de un solape.
     */
    pickChirp(_a, _b)
    {
        return _a instanceof Chirp ? _a : _b;
    }

    /**
     * @param {Phaser.GameObjects.GameObject} _hazard
     * @returns {boolean} true si hace daño ahora (contrato Harmful); lo que no lo cumple, siempre.
     */
    isHarmful(_hazard)
    {
        return _hazard.isHarmful?.() ?? true;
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
     * Reacción al golpe: tinte provisional en el objetivo y, como se decidió en DEV_LOG #028, se dispersa toda la fila.
     * @param {Phaser.GameObjects.GameObject} _enemy - Entidad que ha tocado al objetivo.
     * @param {Phaser.Physics.Arcade.Sprite} _player - Objetivo tocado.
     */
    onPlayerHit(_enemy, _player)
    {
        this.chain.scatterFrom(0, _enemy.x);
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

    /**
     * Suma los Chirps entregados (para comprobar el número que llega en CHIRPS_DELIVERED).
     * @param {number} _count - Chirps entregados.
     */
    onChirpsDelivered(_count)
    {
        this.chirpsDelivered += _count;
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
            'SANDBOX 1 dummy 2 tiger 3 chirp R reset\n'
            + 'X stun D dmg I ai P swap ESC menu\n'
            + (this.useRealPlayer ? 'PLAYER' : 'STUB')
            + '  KO ' + this.enemiesDefeated
            + '  LINE ' + this.chain.count
            + '  SAVED ' + this.chirpsDelivered
        );
    }
}
