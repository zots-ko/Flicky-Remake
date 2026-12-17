/**
 * @typedef {object} AiDebugStyle
 * @property {string} font - Clave de la fuente bitmap.
 * @property {number} size - Tamaño del texto.
 * @property {number} offsetY - Distancia del texto sobre el centro de la entidad.
 */

/**
 * Etiquetas de depuración que muestran el estado de IA encima de cada entidad (solo depuración).
 * No sabe qué es cada entidad: la escena le pasa la lista y una función que dice qué texto pintar.
 * Las etiquetas de las entidades destruidas o que ya no se pasan se borran solas.
 */
export class AiDebugOverlay
{
    /** @type {Phaser.Scene} */
    #scene;

    /** @type {AiDebugStyle} */
    #style;

    /** @type {(entity: Phaser.GameObjects.Sprite) => string} */
    #describe;

    /** @type {Map<Phaser.GameObjects.GameObject, Phaser.GameObjects.BitmapText>} */
    #labels = new Map();

    #visible = true;

    /**
     * @param {Phaser.Scene} _scene - Escena donde se pintan las etiquetas.
     * @param {AiDebugStyle} _style - Fuente, tamaño y posición del texto.
     * @param {(entity: Phaser.GameObjects.Sprite) => string} _describe - Texto que se pinta para cada entidad.
     */
    constructor(_scene, _style, _describe)
    {
        this.#scene = _scene;
        this.#style = _style;
        this.#describe = _describe;
    }

    /**
     * Muestra u oculta todas las etiquetas.
     */
    toggle()
    {
        this.#visible = !this.#visible;
    }

    /**
     * Crea, mueve y actualiza una etiqueta por entidad; borra las que sobran. Se llama en cada frame.
     * @param {Phaser.GameObjects.Sprite[]} _entities - Entidades activas que se quieren etiquetar.
     */
    update(_entities)
    {
        const current = new Set(_entities);
        this.#labels.forEach((_label, _entity) =>
        {
            if (!_entity.active || !current.has(_entity))
            {
                _label.destroy();
                this.#labels.delete(_entity);
            }
        });

        _entities.forEach((_entity) =>
        {
            let label = this.#labels.get(_entity);
            if (!label)
            {
                label = this.#scene.add.bitmapText(0, 0, this.#style.font, '', this.#style.size).setOrigin(0.5);
                this.#labels.set(_entity, label);
            }
            label.setVisible(this.#visible)
                .setPosition(_entity.x, _entity.y - this.#style.offsetY)
                .setText(this.#describe(_entity));
        });
    }
}
