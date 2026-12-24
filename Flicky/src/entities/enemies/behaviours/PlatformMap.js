/** Holgura en px para que un body apoyado o pegado a una celda no cuente como metido en ella. */
const SKIN = 0.01;

/**
 * Tramo horizontal de terreno por el que un enemigo puede andar de punta a punta.
 * @typedef {object} Platform
 * @property {number} left - X del borde izquierdo.
 * @property {number} right - X del borde derecho.
 * @property {number} y - Altura del suelo.
 */

/**
 * Mapa de plataformas de un nivel. Lee el terreno (contrato TerrainQuery) una sola vez, en una cuadrícula de celdas,
 * y busca los tramos en los que cabe de pie un enemigo de una altura dada. Fuera de los límites, todo es sólido.
 * Si el terreno cambia, hay que crear otro.
 */
export class PlatformMap
{
    /** @type {boolean[][]} Celdas sólidas, por fila y columna. */
    #solid;

    /** @type {(Platform | undefined)[][]} Plataforma cuyo suelo es la parte de arriba de cada celda. */
    #surfaces;

    /** @type {Phaser.Geom.Rectangle} */
    #bounds;

    /** @type {number} */
    #cell;

    /** @type {Platform[]} */
    #platforms = [];

    /**
     * @param {import('../../../types/contracts.js').TerrainQuery} _terrain - Terreno del nivel.
     * @param {Phaser.Geom.Rectangle} _bounds - Límites del nivel.
     * @param {number} _cell - Lado de la celda en px. No mayor que el grosor mínimo de una plataforma.
     * @param {number} _headroom - Altura libre que hace falta para estar de pie, en px.
     */
    constructor(_terrain, _bounds, _cell, _headroom)
    {
        this.#bounds = _bounds;
        this.#cell = _cell;
        const columns = Math.ceil(_bounds.width / _cell);
        const rows = Math.ceil(_bounds.height / _cell);
        this.#solid = Array.from({ length: rows }, (_, _row) =>
            Array.from({ length: columns }, (__, _column) => _terrain.isSolidAt(
                _bounds.x + (_column + 0.5) * _cell, _bounds.y + (_row + 0.5) * _cell)));
        this.#surfaces = this.#solid.map((_cells, _row) => this.#findPlatforms(_cells, _row, _headroom));
    }

    /** @returns {Platform[]} Todas las plataformas del nivel. */
    get platforms()
    {
        return this.#platforms;
    }

    /**
     * @param {number} _left
     * @param {number} _top
     * @param {number} _width
     * @param {number} _height
     * @returns {boolean} true si el rectángulo no toca nada sólido.
     */
    isFree(_left, _top, _width, _height)
    {
        const lastColumn = this.#column(_left + _width - SKIN);
        const lastRow = this.#row(_top + _height - SKIN);
        for (let row = this.#row(_top + SKIN); row <= lastRow; row++)
        {
            for (let column = this.#column(_left + SKIN); column <= lastColumn; column++)
            {
                if (this.#solid[row]?.[column] ?? true)
                {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * Busca la primera plataforma que hay bajo unos pies, aunque estén en el aire.
     * @param {number} _left - X del lado izquierdo del body.
     * @param {number} _right - X del lado derecho del body.
     * @param {number} _feetY - Altura de los pies.
     * @returns {Platform | null} null si no hay ninguna o si es un hueco en el que no cabe de pie.
     */
    platformUnder(_left, _right, _feetY)
    {
        const columns = [(_left + _right) / 2, _left + SKIN, _right - SKIN].map((_x) => this.#column(_x));
        for (let row = Math.max(0, Math.round((_feetY - this.#bounds.y) / this.#cell)); row < this.#solid.length; row++)
        {
            if (columns.some((_column) => this.#solid[row][_column]))
            {
                const column = columns.find((_column) => this.#surfaces[row][_column]);
                return this.#surfaces[row][column] ?? null;
            }
        }
        return null;
    }

    /**
     * Agrupa las celdas seguidas de una fila en las que se puede estar de pie.
     * @param {boolean[]} _cells - Celdas sólidas de la fila.
     * @param {number} _row
     * @param {number} _headroom
     * @returns {(Platform | undefined)[]} Plataforma de cada celda.
     */
    #findPlatforms(_cells, _row, _headroom)
    {
        const y = this.#bounds.y + _row * this.#cell;
        let current;
        return _cells.map((_isSolid, _column) =>
        {
            const left = this.#bounds.x + _column * this.#cell;
            if (!_isSolid || !this.isFree(left, y - _headroom, this.#cell, _headroom))
            {
                current = undefined;
                return current;
            }
            if (!current)
            {
                current = { left, right: left, y };
                this.#platforms.push(current);
            }
            current.right = left + this.#cell;
            return current;
        });
    }

    /** @param {number} _x @returns {number} Columna de esa X. */
    #column(_x)
    {
        return Math.floor((_x - this.#bounds.x) / this.#cell);
    }

    /** @param {number} _y @returns {number} Fila de esa Y. */
    #row(_y)
    {
        return Math.floor((_y - this.#bounds.y) / this.#cell);
    }
}
