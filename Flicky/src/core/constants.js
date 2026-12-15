/**
* Constantes globales del juego.
* No dependen de Phaser ni de instancias específicas.
* Son valores inmutables que describen el "mundo" del juego.
*/

export const GAME_SIZE =
{
    WIDTH: 320,     //Resolución de la Mega Drive (320x224)
    HEIGHT: 224
};

export const PHYSICS =
{
    TYPE: 'arcade',
    GRAVITY: 1000,
    DEBUG: true     //Poner a false para builds de entrega
};

export const RENDER =
{
    PIXEL_ART: true
};

export const SCALE =
{
    MODE: 'FIT',                // Phaser.Scale.FIT (responsive)
    AUTO_CENTER: 'CENTER_BOTH', // Phaser.Scale.CENTER_BOTH
    ZOOM: 2                     // Para pixel art: escala lógica x2 sin deformar
};
