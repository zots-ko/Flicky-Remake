/**
 * @typedef {object} LeaderTrailConfig
 * @property {number} size - Puntos que guarda la estela (buffer circular).
 * @property {number} step - Distancia en px entre dos puntos consecutivos.
 * @property {number} gatherSpeed - Velocidad en px/s a la que la estela avanza hacia el líder mientras está quieto.
 * @property {number} stillSpeed - Por debajo de esta velocidad (px/s) el líder se considera quieto.
 */

/**
 * @typedef {object} TrailPoint
 * @property {number} x
 * @property {number} y
 */

/**
 * Estela del líder de una fila (DEV_LOG #028 y #030). Su única responsabilidad es guardar el camino:
 * no sabe quién la sigue.
 *
 * - **Líder en movimiento:** guarda un punto cada `step` px exactos del camino, así la separación
 *   no depende de la velocidad del líder ni de los FPS.
 * - **Líder quieto:** añade su posición actual a `gatherSpeed`. Los puntos antiguos se van quedando atrás,
 *   así que quien lea un punto fijo de la estela avanza por el camino recorrido hasta el líder y se apila sobre él.
 *   Al volver a moverse, los puntos repetidos hacen que los seguidores se despeguen de uno en uno, en orden.
 */
export class LeaderTrail
{
    /** @type {LeaderTrailConfig} */
    #config;

    /** Buffer circular: coordenadas de cada punto. */
    #xs;
    #ys;

    /** Índice del punto más reciente. */
    #head = 0;

    /** Posición del líder en el frame anterior, para calcular su velocidad. */
    #prevX = 0;
    #prevY = 0;

    /** Distancia de reagrupamiento acumulada que todavía no llega a un punto. */
    #gatherDistance = 0;

    /**
     * @param {LeaderTrailConfig} _config - Tamaño, paso y velocidades de la estela.
     */
    constructor(_config)
    {
        this.#config = _config;
        this.#xs = new Float32Array(_config.size);
        this.#ys = new Float32Array(_config.size);
    }

    /**
     * Llena la estela con una sola posición (al empezar o al cambiar de líder).
     * @param {number} _x
     * @param {number} _y
     */
    reset(_x, _y)
    {
        this.#xs.fill(_x);
        this.#ys.fill(_y);
        this.#head = 0;
        this.#prevX = _x;
        this.#prevY = _y;
        this.#gatherDistance = 0;
    }

    /**
     * Actualiza la estela con la posición actual del líder. Se llama una vez por frame.
     * @param {number} _x - X actual del líder.
     * @param {number} _y - Y actual del líder.
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    update(_x, _y, _delta)
    {
        if (_delta <= 0)
        {
            return;
        }
        const speed = Math.hypot(_x - this.#prevX, _y - this.#prevY) * 1000 / _delta;
        this.#prevX = _x;
        this.#prevY = _y;

        if (speed < this.#config.stillSpeed)
        {
            this.#gather(_x, _y, _delta);
            return;
        }
        this.#gatherDistance = 0;
        this.#record(_x, _y);
    }

    /**
     * @param {number} _stepsBack - Cuántos puntos atrás desde el más reciente (menor que `size`).
     * @returns {TrailPoint} El punto de la estela.
     */
    pointAt(_stepsBack)
    {
        const index = (this.#head - _stepsBack + this.#config.size) % this.#config.size;
        return { x: this.#xs[index], y: this.#ys[index] };
    }

    /**
     * Líder en movimiento: añade un punto cada `step` px del camino entre el último punto y la posición actual.
     * Si ha recorrido más que toda la estela de golpe (p. ej. un teletransporte), la reinicia en su posición.
     * @param {number} _x
     * @param {number} _y
     */
    #record(_x, _y)
    {
        const step = this.#config.step;
        let lastX = this.#xs[this.#head];
        let lastY = this.#ys[this.#head];
        const distance = Math.hypot(_x - lastX, _y - lastY);
        const steps = Math.floor(distance / step);
        if (steps >= this.#config.size)
        {
            this.reset(_x, _y);
            return;
        }

        const stepX = steps > 0 ? (_x - lastX) / distance * step : 0;
        const stepY = steps > 0 ? (_y - lastY) / distance * step : 0;
        for (let i = 0; i < steps; i++)
        {
            lastX += stepX;
            lastY += stepY;
            this.#push(lastX, lastY);
        }
    }

    /**
     * Líder quieto: añade su posición tantas veces como `gatherSpeed` permita en este frame.
     * No pasa de `size`: con la estela entera en el líder, más copias no cambian nada.
     * @param {number} _x
     * @param {number} _y
     * @param {number} _delta - Tiempo desde el frame anterior en ms.
     */
    #gather(_x, _y, _delta)
    {
        const step = this.#config.step;
        this.#gatherDistance += this.#config.gatherSpeed * _delta / 1000;
        const steps = Math.floor(this.#gatherDistance / step);
        this.#gatherDistance -= steps * step;
        for (let i = 0; i < Math.min(steps, this.#config.size); i++)
        {
            this.#push(_x, _y);
        }
    }

    /**
     * @param {number} _x
     * @param {number} _y
     */
    #push(_x, _y)
    {
        this.#head = (this.#head + 1) % this.#config.size;
        this.#xs[this.#head] = _x;
        this.#ys[this.#head] = _y;
    }
}
