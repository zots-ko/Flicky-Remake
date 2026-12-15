/**
 * Escena provisional del primer nivel. Aquí se irán montando el mapa,
 * el jugador, los enemigos, etc. Mientras no haya arte definitivo,
 * cargad los recursos desde 'assets/protoArt/...'.
 */
export class Level1 extends Phaser.Scene
{
    constructor()
    {
        super({key:'Level1'});
    }

    preload()
    { //Carga assets en memoria
    }

    create()
    { //Pinta assets en pantalla
        this.cameras.main.setBackgroundColor('#000');
    }
}
