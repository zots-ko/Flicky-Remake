import { ANIM_KEYS, ASSET_KEYS, IGGY, IGGY_MODE, SURFACE } from '../../core/constants.js';
import { BaseEnemy } from './BaseEnemy.js';
import { SurfaceCrawler } from './behaviours/SurfaceCrawler.js';

/** @typedef {import('./behaviours/SurfaceCrawler.js').CrawlPose} CrawlPose */

/**
 * Enemigo que recorre el contorno del terreno: suelo, laterales y parte de abajo de las plataformas (DEV_LOG #039).
 * A veces cruza andando por el fondo, siempre en vertical, hasta otra plataforma cercana (DEV_LOG #042 y #043).
 * No persigue a nadie, así que no usa el objetivo. Mientras está ACTIVE tiene su propia FSM:
 * - FALL: cae con gravedad hasta tocar el suelo. Es el modo inicial.
 * - CRAWL: anda pegado a una superficie y a veces cambia de sentido.
 * - CROSS: va por el fondo hacia una superficie que ya ha elegido. Sin destino no se despega: nunca patrulla por el fondo.
 *
 * En CRAWL y CROSS se mueve por posición, sin velocidad ni gravedad: por eso un stun lo deja quieto donde esté.
 * `direction` es su sentido de giro: RIGHT anda hacia la derecha en el suelo y hacia la izquierda en el techo.
 *
 * Necesita el terreno (`setTerrain`): sin él solo cae. La escena usa `collidesWithTerrain()` como
 * processCallback del collider con el terreno.
 */
export class Iggy extends BaseEnemy
{
    /** Superficie a la que está pegado (en CROSS, la que marca su orientación), o null si está cayendo. */
    #surface = null;

    /** @type {CrawlPose | null} Pose de llegada mientras cruza por el fondo; null si no está cruzando. */
    #landing = null;

    /** Tiempo acumulado desde la última decisión al azar. */
    #decisionElapsed = 0;

    /** Quiere cambiar de sentido y espera a tener apoyo para hacerlo. */
    #turnPending = false;

    /** Calcula el recorrido. No tiene estado, así que lo comparten todos los Iggys. */
    static #CRAWLER = new SurfaceCrawler({ size: IGGY.BODY.SIZE, probe: IGGY.PROBE });

    /**
     * @param {Phaser.Scene} _scene - Escena a la que se añade.
     * @param {number} _x - Posición X inicial (centro del body).
     * @param {number} _y - Posición Y inicial (centro del body).
     */
    constructor(_scene, _x, _y)
    {
        super(_scene, _x, _y,
        {
            texture: ASSET_KEYS.IGGY,
            anims: { move: ANIM_KEYS.IGGY_CRAWL },
            stats: { speed: IGGY.SPEED, health: IGGY.HEALTH },
            body:
            {
                width: IGGY.BODY.SIZE,
                height: IGGY.BODY.SIZE,
                offsetX: IGGY.BODY.OFFSET_X,
                offsetY: IGGY.BODY.OFFSET_Y
            }
        });
        //Con este origen, la posición del sprite es el centro del body y puede girar sobre él
        this.setOrigin(IGGY.ORIGIN.X, IGGY.ORIGIN.Y);
    }

    /**
     * Modo actual de la FSM interna (IGGY_MODE). Solo lectura; útil para depurar.
     * @returns {string}
     */
    get mode()
    {
        if (!this.#surface)
        {
            return IGGY_MODE.FALL;
        }
        return this.#landing ? IGGY_MODE.CROSS : IGGY_MODE.CRAWL;
    }

    /**
     * @returns {boolean} true si choca con el terreno. Pegado a una superficie o en el fondo, no: el collider lo separaría de ella.
     */
    collidesWithTerrain()
    {
        return this.mode === IGGY_MODE.FALL;
    }

    /**
     * @param {number} _time - Tiempo total en ms.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    updateBehaviour(_time, _delta)
    {
        switch (this.mode)
        {
            case IGGY_MODE.FALL:
                this.#tryToLand();
                break;
            case IGGY_MODE.CROSS:
                this.#cross(_delta);
                break;
            default:
                if (!this.#decideToLeave(_delta))
                {
                    this.#turnIfPending();
                    this.#crawl(_delta);
                }
        }
    }

    /**
     * Al tocar el suelo se pega a él. En el límite inferior del mundo, si no hay terreno, no pasa a CRAWL.
     */
    #tryToLand()
    {
        if (!this.terrain || !this.isOnGround())
        {
            return;
        }
        const pose = Iggy.#CRAWLER.attach(this.terrain, this.#poseOn(SURFACE.FLOOR));
        if (pose)
        {
            this.body.setAllowGravity(false);
            this.setVelocity(0, 0);
            this.#applyPose(pose);
        }
    }

    /**
     * Cada IGGY.DECISION_MS decide al azar si cambia de sentido y si se despega hacia lo que tenga enfrente.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     * @returns {boolean} true si se ha despegado: ahora está en CROSS.
     */
    #decideToLeave(_delta)
    {
        this.#decisionElapsed += _delta;
        if (this.#decisionElapsed < IGGY.DECISION_MS)
        {
            return false;
        }
        this.#decisionElapsed = 0;
        this.#turnPending = Math.random() < IGGY.TURN_CHANCE;

        const away = Iggy.#CRAWLER.turnAway(this.#poseOn(this.#surface));
        const leaves = this.#tryToCross(away, IGGY.CROSS.LEAVE_CHANCE);
        if (leaves)
        {
            this.#applyPose(away);
        }
        return leaves;
    }

    /** Si quiere cambiar de sentido, lo hace en cuanto tiene apoyo. */
    #turnIfPending()
    {
        if (this.#turnPending && this.terrain && Iggy.#CRAWLER.canTurn(this.terrain, this.#poseOn(this.#surface)))
        {
            this.#turnPending = false;
            this.flipToDirection(-this.direction);
        }
    }

    /**
     * Avanza por el contorno. En el borde de una plataforma puede empezar a cruzar. Si se queda sin superficie, cae.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    #crawl(_delta)
    {
        const pose = this.terrain && Iggy.#CRAWLER.advance(
            this.terrain, this.body.customBoundsRectangle, this.#poseOn(this.#surface), this.#distanceIn(_delta),
            (_edge) => this.#tryToCross(_edge, IGGY.CROSS.EDGE_CHANCE));
        if (pose)
        {
            this.#applyPose(pose);
        }
        else
        {
            this.#fall();
        }
    }

    /**
     * Decide al azar si cruza por el fondo desde una pose. Solo cruza en vertical y si hay una superficie cerca en línea recta.
     * @param {CrawlPose} _from - Pose de salida, orientada hacia donde cruzaría.
     * @param {number} _chance - Probabilidad de cruzar, de 0 a 1.
     * @returns {boolean} true si empieza a cruzar.
     */
    #tryToCross(_from, _chance)
    {
        //Se mueve en vertical cuando está orientado como en una pared
        const isVertical = _from.surface.Y === 0;
        if (this.terrain && isVertical && Math.random() < _chance)
        {
            this.#landing = Iggy.#CRAWLER.findLanding(
                this.terrain, this.body.customBoundsRectangle, _from, IGGY.CROSS.MAX_DISTANCE);
        }
        return this.#landing !== null;
    }

    /**
     * Anda en vertical por el fondo hasta la pose de llegada y allí vuelve a CRAWL.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    #cross(_delta)
    {
        const offset = new Phaser.Math.Vector2(this.#landing.x - this.x, this.#landing.y - this.y);
        const distance = this.#distanceIn(_delta);
        if (distance >= offset.length())
        {
            this.#applyPose(this.#landing);
            this.#landing = null;
            return;
        }
        offset.setLength(distance);
        this.setPosition(this.x + offset.x, this.y + offset.y);
    }

    /**
     * @param {number} _delta - Tiempo en ms.
     * @returns {number} Distancia que recorre en ese tiempo, en px.
     */
    #distanceIn(_delta)
    {
        return this.config.stats.speed * _delta / 1000;
    }

    /** Pasa a FALL: se suelta, se endereza y recupera la gravedad. */
    #fall()
    {
        this.#surface = null;
        this.setAngle(SURFACE.FLOOR.ANGLE);
        this.body.setAllowGravity(true);
    }

    /**
     * @param {import('./behaviours/SurfaceCrawler.js').Surface} _surface
     * @returns {CrawlPose} Pose en su posición actual sobre esa superficie.
     */
    #poseOn(_surface)
    {
        return { x: this.x, y: this.y, surface: _surface, spin: this.direction };
    }

    /**
     * Coloca el sprite en la pose y lo gira para que apoye los pies en la superficie.
     * @param {CrawlPose} _pose
     */
    #applyPose(_pose)
    {
        this.#surface = _pose.surface;
        this.setPosition(_pose.x, _pose.y);
        this.setAngle(_pose.surface.ANGLE);
        this.flipToDirection(_pose.spin);
    }
}
