/**
 * Sensor de saltos para enemigos que suben a repisas (DEV_LOG #021, #023, #025).
 * Consulta el terreno (contrato TerrainQuery) alrededor de un body de Arcade para saber
 * si hay una repisa alcanzable delante y si el salto quedaría libre, sin darse con la cabeza.
 * No guarda estado de ningún enemigo: una instancia se puede compartir entre todos los de un tipo.
 */
export class JumpProbe
{
    /** @type {number} Altura que alcanza el salto (física del tiro vertical). */
    #jumpHeight;

    /** @type {number} Altura máxima de una repisa a la que merece la pena saltar. */
    #maxLedgeHeight;

    /** @type {{LEDGE_AHEAD_X: number, CLEARANCE_AHEAD_X: number, LEDGE_MIN_Y: number, STEP_Y: number}} */
    #probe;

    /**
     * @param {object} _config
     * @param {number} _config.jumpForce - Velocidad vertical inicial del salto.
     * @param {number} _config.gravity - Gravedad del mundo.
     * @param {number} _config.jumpMargin - Margen para que los pies superen el borde de la repisa.
     * @param {{LEDGE_AHEAD_X: number, CLEARANCE_AHEAD_X: number, LEDGE_MIN_Y: number, STEP_Y: number}} _config.probe - Distancias de sondeo.
     */
    constructor(_config)
    {
        this.#jumpHeight = _config.jumpForce ** 2 / (2 * _config.gravity);
        this.#maxLedgeHeight = this.#jumpHeight - _config.jumpMargin;
        this.#probe = _config.probe;
    }

    /**
     * Mira si puede saltar ya a una repisa que tiene delante: hay repisa alcanzable a LEDGE_AHEAD_X
     * y la columna está libre sobre él y a CLEARANCE_AHEAD_X. Pensado para llamarse en cada frame,
     * así salta justo cuando la repisa entra en la sonda y le da tiempo a subir antes de llegar a ella.
     * @param {import('../../../types/contracts.js').TerrainQuery} _terrain - Terreno del nivel.
     * @param {Phaser.Physics.Arcade.Body} _body - Body del que salta.
     * @param {number} _dir - Dirección horizontal (-1 o 1).
     * @returns {boolean}
     */
    canJumpToLedgeAhead(_terrain, _body, _dir)
    {
        const front = this.#frontX(_body, _dir);
        return this.#hasLedgeAt(_terrain, _body, front + _dir * this.#probe.LEDGE_AHEAD_X)
            && this.#isColumnClear(_terrain, _body, _body.center.x)
            && this.#isColumnClear(_terrain, _body, front + _dir * this.#probe.CLEARANCE_AHEAD_X);
    }

    /**
     * Mira si yendo en esa dirección tendría sitio para saltar: la columna justo delante está libre.
     * Es false si está debajo de una plataforma o pegado a su borde, donde se daría con la cabeza.
     * @param {import('../../../types/contracts.js').TerrainQuery} _terrain - Terreno del nivel.
     * @param {Phaser.Physics.Arcade.Body} _body - Body del que salta.
     * @param {number} _dir - Dirección horizontal (-1 o 1).
     * @returns {boolean}
     */
    hasRoomToJump(_terrain, _body, _dir)
    {
        return this.#isColumnClear(_terrain, _body, this.#frontX(_body, _dir) + _dir * this.#probe.CLEARANCE_AHEAD_X);
    }

    /**
     * @param {Phaser.Physics.Arcade.Body} _body
     * @param {number} _dir
     * @returns {number} X del lado del body que mira hacia _dir.
     */
    #frontX(_body, _dir)
    {
        return _dir > 0 ? _body.right : _body.left;
    }

    /**
     * Barre hacia arriba desde LEDGE_MIN_Y hasta la altura máxima de repisa y busca un punto sólido con hueco encima.
     * @param {import('../../../types/contracts.js').TerrainQuery} _terrain
     * @param {Phaser.Physics.Arcade.Body} _body
     * @param {number} _x - X (mundo) de la columna a barrer.
     * @returns {boolean}
     */
    #hasLedgeAt(_terrain, _body, _x)
    {
        for (let height = this.#probe.LEDGE_MIN_Y; height <= this.#maxLedgeHeight; height += this.#probe.STEP_Y)
        {
            const y = _body.bottom - height;
            if (_terrain.isSolidAt(_x, y) && !_terrain.isSolidAt(_x, y - this.#probe.STEP_Y))
            {
                return true;
            }
        }
        return false;
    }

    /**
     * Comprueba que sobre la cabeza no haya nada sólido en toda la altura del salto.
     * @param {import('../../../types/contracts.js').TerrainQuery} _terrain
     * @param {Phaser.Physics.Arcade.Body} _body
     * @param {number} _x - X (mundo) de la columna.
     * @returns {boolean}
     */
    #isColumnClear(_terrain, _body, _x)
    {
        for (let rise = this.#probe.STEP_Y; rise <= this.#jumpHeight; rise += this.#probe.STEP_Y)
        {
            if (_terrain.isSolidAt(_x, _body.top - rise))
            {
                return false;
            }
        }
        return true;
    }
}
