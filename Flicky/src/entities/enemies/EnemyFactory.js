import { ENEMY_TYPE } from '../../core/constants.js';
import { Iggy } from './Iggy.js';
import { Tiger } from './Tiger.js';

/** @typedef {import('./BaseEnemy.js').BaseEnemy} BaseEnemy */
/** @typedef {new (scene: Phaser.Scene, x: number, y: number) => BaseEnemy} EnemyClass */

/** Enemigos del juego. Para añadir uno basta con una línea aquí (y su tipo en ENEMY_TYPE). */
const GAME_ENEMIES =
[
    [ENEMY_TYPE.TIGER, Tiger],
    [ENEMY_TYPE.IGGY, Iggy]
];

/**
 * Crea enemigos a partir de su tipo (DEV_LOG #046). Solo los crea y los coloca:
 * el grupo, el objetivo y el terreno los pone la escena.
 * La escena tiene que haber cargado sus texturas y registrado sus animaciones.
 */
export class EnemyFactory
{
    /** @type {Phaser.Scene} */
    #scene;

    /** @type {Map<string, EnemyClass>} */
    #classes = new Map(GAME_ENEMIES);

    /**
     * @param {Phaser.Scene} _scene - Escena en la que se crean los enemigos.
     */
    constructor(_scene)
    {
        this.#scene = _scene;
    }

    /**
     * Añade un tipo de enemigo, o sustituye la clase de uno que ya existe, solo en esta fábrica.
     * @param {string} _type - Tipo con el que se pedirá.
     * @param {EnemyClass} _enemyClass - Subclase de BaseEnemy con constructor (escena, x, y).
     * @returns {this}
     */
    register(_type, _enemyClass)
    {
        this.#classes.set(_type, _enemyClass);
        return this;
    }

    /**
     * @param {string} _type
     * @returns {boolean} true si sabe crear ese tipo.
     */
    has(_type)
    {
        return this.#classes.has(_type);
    }

    /**
     * Crea un enemigo de pie en un punto.
     * @param {string} _type - Un tipo registrado (ver `has()`).
     * @param {number} _x - Centro del enemigo en horizontal.
     * @param {number} _feetY - Altura del suelo en el que se apoya.
     * @returns {BaseEnemy}
     */
    create(_type, _x, _feetY)
    {
        const EnemyClass = this.#classes.get(_type);
        return new EnemyClass(this.#scene, _x, _feetY).standAt(_x, _feetY);
    }
}
