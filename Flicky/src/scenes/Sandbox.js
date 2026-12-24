import { ANIM_KEYS, ANIMS, ASSET_KEYS, ASSET_PATHS, ENEMY_STATE, FONTS, SANDBOX, SCENE_KEYS, SPRITESHEETS } from '../core/constants.js';
import { EVENTS } from '../core/events.js';
import { StubTarget } from '../entities/StubTarget.js';
import { Player } from '../entities/player.js';
import { Chirp } from '../entities/Chirp.js';
import { FollowChain } from '../entities/FollowChain.js';
import { DummyEnemy } from '../entities/enemies/DummyEnemy.js';
import { EnemyFactory } from '../entities/enemies/EnemyFactory.js';
import { EnemySpawner } from '../entities/enemies/EnemySpawner.js';
import { Iggy } from '../entities/enemies/Iggy.js';
import { SpawnGate } from '../entities/enemies/SpawnGate.js';
import { Tiger } from '../entities/enemies/Tiger.js';
import { AiDebugOverlay } from '../ui/AiDebugOverlay.js';
import { SandboxStage } from './SandboxStage.js';

/**
 * @typedef {object} SandboxData
 * @property {boolean} [useRealPlayer] - true para usar el Player real (SCRUM-5) en lugar del StubTarget.
 */

/**
 * Escena de pruebas para mecánicas aisladas (solo depuración).
 * Solo se registra si DEBUG.SANDBOX es true. Se abre con `?scene=Sandbox` en la URL (ver main.js).
 *
 * Contiene el escenario (SandboxStage), un objetivo (StubTarget o el Player real), un grupo `hazards`
 * con los enemigos, un EnemySpawner, un grupo `chirps` y su fila (FollowChain). La escena registra
 * colisiones y solapes, inyecta dependencias y emite EVENTS.PLAYER_HIT, como hará cualquier nivel.
 *
 * Teclas: flechas/SPACE mueven al objetivo, 1 crea un DummyEnemy, 2 un Tiger, 3 un Chirp, 4 un Iggy,
 * S arranca o para el spawner, X aturde y D daña a todos los enemigos, I muestra el estado de IA,
 * P alterna StubTarget/Player, R reinicia y ESC vuelve a la pantalla de título.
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
        const sheets =
        [
            { key: ASSET_KEYS.HERO, sheet: SPRITESHEETS.HERO },
            { key: ASSET_KEYS.SLIME, sheet: SPRITESHEETS.SLIME },
            { key: ASSET_KEYS.TIGER, sheet: SPRITESHEETS.TIGER },
            { key: ASSET_KEYS.IGGY, sheet: SPRITESHEETS.IGGY, path: ASSET_PATHS.GAME_SPRITESHEETS },
            { key: ASSET_KEYS.CHIRP, sheet: SPRITESHEETS.CHIRP },
            { key: ASSET_KEYS.EXIT, sheet: SPRITESHEETS.EXIT },
            { key: ASSET_KEYS.SPAWN_GATE, sheet: SPRITESHEETS.SPAWN_GATE, path: ASSET_PATHS.GAME_SPRITESHEETS }
        ];
        sheets.forEach(({ key, sheet, path = ASSET_PATHS.SPRITESHEETS }) =>
        {
            this.load.setPath(path);
            this.load.spritesheet(key, sheet.FILE,
                {frameWidth: sheet.FRAME_WIDTH, frameHeight: sheet.FRAME_HEIGHT, spacing: sheet.SPACING ?? 0});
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
        this.stage = new SandboxStage(this);
        this.createTarget();
        this.hazards = this.physics.add.group({collideWorldBounds: true});
        this.chirps = this.physics.add.group({collideWorldBounds: true});
        this.chain = new FollowChain(this.target, this.events);
        this.spawner = this.createSpawner();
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
        this.spawner.update(_delta);
        this.aiDebug.update([...this.hazards.getChildren(), ...this.chirps.getChildren()]);
        this.updateHelpText();
    }

    /**
     * Registra las animaciones de los enemigos y de las puertas. El AnimationManager es global,
     * así que cada clave se crea una sola vez aunque la escena se reinicie.
     */
    registerAnimations()
    {
        const sheetAnims =
        [
            { key: ANIM_KEYS.SLIME_RUN, texture: ASSET_KEYS.SLIME, frames: ANIMS.SLIME_RUN },
            { key: ANIM_KEYS.TIGER_RUN, texture: ASSET_KEYS.TIGER, frames: ANIMS.TIGER_RUN },
            { key: ANIM_KEYS.IGGY_CRAWL, texture: ASSET_KEYS.IGGY, frames: ANIMS.IGGY_CRAWL },
            { key: ANIM_KEYS.SPAWN_GATE_WARNING, texture: ASSET_KEYS.SPAWN_GATE, frames: ANIMS.SPAWN_GATE_WARNING }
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
     * Crea el spawner con los puntos de SANDBOX.ENEMY_SPAWNS. Empieza parado: lo arranca la tecla S.
     * En un nivel real los puntos saldrán de los objetos EnemySpawn de Tiled.
     * @returns {EnemySpawner}
     */
    createSpawner()
    {
        return new EnemySpawner(
        {
            points: SANDBOX.ENEMY_SPAWNS,
            factory: new EnemyFactory(this),
            emitter: this.events,
            target: this.target,
            onSpawn: (_enemy) => this.addEnemy(_enemy),
            createGate: (_point) => new SpawnGate(this, _point.x, _point.y).setDepth(SANDBOX.GATE_DEPTH)
        });
    }

    /**
     * Registra colisiones con las plataformas y el solape hostil → PLAYER_HIT.
     * Un enemigo que no es dañino en ese momento (isHarmful() false, p. ej. aturdido) no emite PLAYER_HIT.
     * Un enemigo con collidesWithTerrain() decide cuándo choca con las plataformas; los demás, siempre.
     */
    registerCollisions()
    {
        this.physics.add.collider(this.target, this.stage.platforms);
        this.physics.add.collider(this.hazards, this.stage.platforms, null,
            (_a, _b) => this.pickHazard(_a, _b).collidesWithTerrain?.() ?? true);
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
        this.physics.add.collider(this.chirps, this.stage.platforms, null,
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

        this.physics.add.overlap(this.target, this.stage.exitZone,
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
            [EVENTS.CHIRPS_DELIVERED, this.onChirpsDelivered]
        ];
        listeners.forEach(([_event, _handler]) => this.events.on(_event, _handler, this));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            listeners.forEach(([_event, _handler]) => this.events.off(_event, _handler, this));
        });
    }

    /**
     * Teclas de depuración: R reinicia, P reinicia alternando el objetivo, ESC vuelve al título, 1/2/3/4 crean entidades.
     */
    registerDebugKeys()
    {
        const keyboard = this.input.keyboard;
        keyboard.once('keydown-' + SANDBOX.KEYS.RESTART,
            () => this.scene.restart({useRealPlayer: this.useRealPlayer}));
        keyboard.once('keydown-' + SANDBOX.KEYS.SWAP_TARGET,
            () => this.scene.restart({useRealPlayer: !this.useRealPlayer}));
        keyboard.once('keydown-' + SANDBOX.KEYS.BACK, () => this.scene.start(SCENE_KEYS.TITLE));

        const spawners = new Map(
        [
            [SANDBOX.SPAWN_SLOT.DUMMY_ENEMY, () => this.addEnemy(new DummyEnemy(this, this.enemySpawnX(), this.enemySpawnY()))],
            [SANDBOX.SPAWN_SLOT.TIGER, () => this.addEnemy(new Tiger(this, this.enemySpawnX(), this.enemySpawnY()))],
            [SANDBOX.SPAWN_SLOT.CHIRP, () => this.spawnChirp()],
            [SANDBOX.SPAWN_SLOT.IGGY, () => this.addEnemy(new Iggy(this, this.enemySpawnX(), this.enemySpawnY()))]
        ]);
        SANDBOX.KEYS.SPAWN.forEach((_keyName, _slot) =>
        {
            keyboard.on('keydown-' + _keyName, () => spawners.get(_slot)?.());
        });

        keyboard.on('keydown-' + SANDBOX.KEYS.STUN, () => this.stunAll(SANDBOX.STUN_TEST_MS));
        keyboard.on('keydown-' + SANDBOX.KEYS.DAMAGE, () => this.damageAll(SANDBOX.DAMAGE_TEST));
        keyboard.on('keydown-' + SANDBOX.KEYS.AI_DEBUG, () => this.aiDebug.toggle());
        keyboard.on('keydown-' + SANDBOX.KEYS.SPAWNER, () => this.toggleSpawner());
    }

    /** Arranca el spawner, o lo para si está en marcha. */
    toggleSpawner()
    {
        if (this.spawner.isRunning)
        {
            this.spawner.stop();
        }
        else
        {
            this.spawner.start();
        }
    }

    /**
     * Mete un enemigo en `hazards` y le inyecta el objetivo y el terreno, como hará cualquier nivel.
     * @param {import('../entities/enemies/BaseEnemy.js').BaseEnemy} _enemy - Enemigo recién creado.
     */
    addEnemy(_enemy)
    {
        this.hazards.add(_enemy);
        _enemy.setTarget(this.target).setTerrain(this.stage.terrain);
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
     * @param {Phaser.GameObjects.GameObject} _a
     * @param {Phaser.GameObjects.GameObject} _b
     * @returns {Phaser.GameObjects.GameObject} El enemigo de los dos objetos de un choque.
     */
    pickHazard(_a, _b)
    {
        return this.hazards.contains(_a) ? _a : _b;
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
    }

    /**
     * Suma los Chirps entregados (para comprobar el número que llega en CHIRPS_DELIVERED).
     * @param {number} _count - Chirps entregados.
     */
    onChirpsDelivered(_count)
    {
        this.chirpsDelivered += _count;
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
    }

    /** Se llama en cada frame; el texto solo se vuelve a dibujar si ha cambiado. */
    updateHelpText()
    {
        this.helpText.setText(
            '1 dummy 2 tiger 3 chirp 4 iggy R reset\n'
            + 'X stun D dmg I ai P swap ESC title\n'
            + 'S spawner ' + (this.spawner.isRunning ? 'ON' : 'OFF')
            + '  ALIVE ' + this.spawner.aliveCount + '\n'
            + (this.useRealPlayer ? 'PLAYER' : 'STUB')
            + '  KO ' + this.enemiesDefeated
            + '  LINE ' + this.chain.count
            + '  SAVED ' + this.chirpsDelivered
        );
    }
}
