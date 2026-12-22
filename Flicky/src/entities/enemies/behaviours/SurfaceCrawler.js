import { SURFACE } from '../../../core/constants.js';

/** @typedef {import('../../../types/contracts.js').TerrainQuery} TerrainQuery */
/** @typedef {{X: number, Y: number, ANGLE: number}} Surface - Uno de los valores de SURFACE. */

/**
 * @typedef {object} CrawlPose
 * @property {number} x - X del centro del body.
 * @property {number} y - Y del centro del body.
 * @property {Surface} surface - Superficie a la que está pegado.
 * @property {number} spin - Sentido de giro: 1 anda hacia la derecha en el suelo; -1, hacia la izquierda.
 */

/**
 * Orden en que se recorren las superficies al rodear una plataforma con spin 1.
 * La siguiente es la de una esquina exterior; la anterior, la de una interior.
 */
const SURFACE_ORDER = [SURFACE.FLOOR, SURFACE.WALL_LEFT, SURFACE.CEILING, SURFACE.WALL_RIGHT];

/**
 * Sigue el contorno del terreno con un body cuadrado (DEV_LOG #039). Dos reglas valen para todas las esquinas:
 * - Interior: hay algo sólido delante → esa pared pasa a ser la superficie.
 * - Exterior: se acaba el apoyo → rodea el borde.
 * También busca a qué superficie llegaría si se despegara y siguiera recto (`findLanding`, DEV_LOG #042).
 *
 * Solo calcula posiciones: quien lo usa las aplica. No guarda estado de ningún enemigo,
 * así que una instancia se puede compartir entre todos los de un tipo.
 * Los bordes del terreno tienen que estar en coordenadas enteras.
 */
export class SurfaceCrawler
{
    /** @type {number} Distancia del centro del body a sus lados. */
    #half;

    /** @type {{MAX_STEP: number, SPACING: number, SKIN: number}} */
    #probe;

    /** @type {number[]} Posición de las sondas a lo largo de un lado del body, desde su centro. */
    #offsets;

    /**
     * @param {object} _config
     * @param {number} _config.size - Lado del body (cuadrado).
     * @param {{MAX_STEP: number, SPACING: number, SKIN: number}} _config.probe - Paso máximo y distancias de sondeo.
     */
    constructor(_config)
    {
        this.#half = _config.size / 2;
        this.#probe = _config.probe;
        this.#offsets = this.#createOffsets();
    }

    /**
     * Intenta pegarse a la superficie de la pose y lo alinea con ella.
     * @param {TerrainQuery} _terrain - Terreno del nivel.
     * @param {CrawlPose} _pose - Posición, superficie y sentido.
     * @returns {CrawlPose | null} Pose alineada, o null si ahí no hay superficie.
     */
    attach(_terrain, _pose)
    {
        const pose = this.#alignTo(_pose, _pose.surface);
        return this.#touches(_terrain, pose, pose.surface) ? pose : null;
    }

    /**
     * Avanza por el contorno, en pasos de MAX_STEP como máximo. En los límites del mundo da media vuelta.
     * @param {TerrainQuery} _terrain - Terreno del nivel.
     * @param {Phaser.Geom.Rectangle} _bounds - Límites del mundo.
     * @param {CrawlPose} _pose - Pose actual. No se modifica.
     * @param {number} _distance - Distancia a recorrer en px.
     * @param {(edge: CrawlPose) => boolean} [_leavesAt] - Se llama en cada esquina exterior con la pose que acaba de
     *   quedarse sin apoyo. Si devuelve true, se para ahí en lugar de rodearla. Por defecto las rodea todas.
     * @returns {CrawlPose | null} Nueva pose, o null si ha perdido la superficie.
     */
    advance(_terrain, _bounds, _pose, _distance, _leavesAt = () => false)
    {
        let pose = this.#touches(_terrain, _pose, _pose.surface) ? _pose : null;
        for (let remaining = _distance; pose && remaining > 0; remaining -= this.#probe.MAX_STEP)
        {
            pose = this.#step(_terrain, _bounds, pose, Math.min(this.#probe.MAX_STEP, remaining));
            if (!this.#touches(_terrain, pose, pose.surface))
            {
                if (_leavesAt(pose))
                {
                    return pose;
                }
                pose = this.#roundCorner(_terrain, pose);
            }
        }
        return pose;
    }

    /**
     * Pose para separarse de la superficie en perpendicular: se orienta como si subiera por una pared que tuviera delante.
     * @param {CrawlPose} _pose - Pose actual. No se modifica.
     * @returns {CrawlPose}
     */
    turnAway(_pose)
    {
        return { ..._pose, surface: this.#ahead(_pose) };
    }

    /**
     * Busca la primera superficie a la que llegaría avanzando en línea recta por el aire, sin rodear nada.
     * @param {TerrainQuery} _terrain - Terreno del nivel.
     * @param {Phaser.Geom.Rectangle} _bounds - Límites del mundo. No cuentan como superficie.
     * @param {CrawlPose} _pose - Pose de salida, ya sin apoyo. No se modifica.
     * @param {number} _maxDistance - Distancia máxima en px.
     * @returns {CrawlPose | null} Pose de llegada, pegada a lo que tiene delante o a otra superficie como la que ha dejado;
     *   null si no hay ninguna a esa distancia.
     */
    findLanding(_terrain, _bounds, _pose, _maxDistance)
    {
        const ahead = this.#ahead(_pose);
        let pose = _pose;
        for (let travelled = 0; travelled <= _maxDistance && this.#isInside(_bounds, pose); travelled += this.#probe.MAX_STEP)
        {
            if (this.#touches(_terrain, pose, ahead))
            {
                return { ...this.#alignTo(pose, ahead), surface: ahead };
            }
            if (this.#touches(_terrain, pose, pose.surface))
            {
                return this.#alignTo(pose, pose.surface);
            }
            pose = this.#shift(pose, ahead, this.#probe.MAX_STEP);
        }
        return null;
    }

    /**
     * Mira si puede cambiar de sentido sin soltarse: tiene apoyo bajo el centro.
     * Justo al rodear una esquina exterior no lo tiene, y al volver atrás perdería la superficie.
     * @param {TerrainQuery} _terrain - Terreno del nivel.
     * @param {CrawlPose} _pose - Pose actual.
     * @returns {boolean}
     */
    canTurn(_terrain, _pose)
    {
        return this.#isSolidBeside(_terrain, _pose, _pose.surface, 0);
    }

    /**
     * Un paso: esquina interior, media vuelta en el límite del mundo o recto.
     * @param {TerrainQuery} _terrain
     * @param {Phaser.Geom.Rectangle} _bounds
     * @param {CrawlPose} _pose
     * @param {number} _distance
     * @returns {CrawlPose} Si es una esquina exterior, se queda sin apoyo.
     */
    #step(_terrain, _bounds, _pose, _distance)
    {
        const ahead = this.#ahead(_pose);
        if (this.#touches(_terrain, _pose, ahead))
        {
            return { ...this.#alignTo(_pose, ahead), surface: ahead };
        }

        const moved = this.#shift(_pose, ahead, _distance);
        return this.#isInside(_bounds, moved) ? moved : { ..._pose, spin: -_pose.spin };
    }

    /**
     * Esquina exterior: se pega al lado que acaba de dejar atrás y asoma un poco por él, para tener ya apoyo.
     * @param {TerrainQuery} _terrain
     * @param {CrawlPose} _pose - Pose que acaba de quedarse sin apoyo.
     * @returns {CrawlPose | null}
     */
    #roundCorner(_terrain, _pose)
    {
        const side = this.#neighbour(_pose.surface, _pose.spin);
        const pose = { ...this.#shift(this.#alignTo(_pose, side), _pose.surface, 2 * this.#probe.SKIN), surface: side };
        return this.#touches(_terrain, pose, side) ? pose : null;
    }

    /**
     * La superficie de la esquina interior está justo en la dirección en la que avanza, así que sirve para las dos cosas.
     * @param {CrawlPose} _pose
     * @returns {Surface} Dirección en la que avanza.
     */
    #ahead(_pose)
    {
        return this.#neighbour(_pose.surface, -_pose.spin);
    }

    /**
     * @param {Surface} _surface
     * @param {number} _step - 1: la siguiente de SURFACE_ORDER; -1: la anterior.
     * @returns {Surface}
     */
    #neighbour(_surface, _step)
    {
        const count = SURFACE_ORDER.length;
        return SURFACE_ORDER[(SURFACE_ORDER.indexOf(_surface) + _step + count) % count];
    }

    /**
     * @param {CrawlPose} _pose
     * @param {Surface} _direction - Hacia dónde se mueve.
     * @param {number} _distance
     * @returns {CrawlPose} Copia de la pose desplazada.
     */
    #shift(_pose, _direction, _distance)
    {
        return { ..._pose, x: _pose.x + _direction.X * _distance, y: _pose.y + _direction.Y * _distance };
    }

    /**
     * Ajusta al píxel el lado del body que mira hacia _side.
     * @param {CrawlPose} _pose
     * @param {Surface} _side
     * @returns {CrawlPose} Copia de la pose alineada. En el otro eje no cambia.
     */
    #alignTo(_pose, _side)
    {
        const edge = _side.X * (_pose.x + _side.X * this.#half) + _side.Y * (_pose.y + _side.Y * this.#half);
        return this.#shift(_pose, _side, Math.round(edge) - edge);
    }

    /**
     * @param {Phaser.Geom.Rectangle} _bounds
     * @param {CrawlPose} _pose
     * @returns {boolean} true si el body cabe entero dentro de los límites.
     */
    #isInside(_bounds, _pose)
    {
        return _pose.x - this.#half >= _bounds.left && _pose.x + this.#half <= _bounds.right
            && _pose.y - this.#half >= _bounds.top && _pose.y + this.#half <= _bounds.bottom;
    }

    /**
     * @param {TerrainQuery} _terrain
     * @param {CrawlPose} _pose
     * @param {Surface} _side - Lado del body que se mira.
     * @returns {boolean} true si hay terreno pegado a cualquier punto de ese lado.
     */
    #touches(_terrain, _pose, _side)
    {
        return this.#offsets.some((_offset) => this.#isSolidBeside(_terrain, _pose, _side, _offset));
    }

    /**
     * @param {TerrainQuery} _terrain
     * @param {CrawlPose} _pose
     * @param {Surface} _side - Lado del body que se mira.
     * @param {number} _offset - Posición a lo largo del lado, desde su centro.
     * @returns {boolean} true si el punto que está justo fuera del body es sólido.
     */
    #isSolidBeside(_terrain, _pose, _side, _offset)
    {
        const reach = this.#half + this.#probe.SKIN;
        return _terrain.isSolidAt(
            _pose.x + _side.X * reach + _side.Y * _offset,
            _pose.y + _side.Y * reach + _side.X * _offset
        );
    }

    /**
     * Reparte las sondas de extremo a extremo del lado, separadas SPACING como máximo.
     * @returns {number[]}
     */
    #createOffsets()
    {
        const end = this.#half - this.#probe.SKIN;
        const gaps = Math.ceil(2 * end / this.#probe.SPACING);
        return Array.from({ length: gaps + 1 }, (_, _index) => -end + 2 * end * _index / gaps);
    }
}
