import { Player } from '../entities/player.js';
import { Throwable } from '../entities/throwable.js';
import { Diamond } from '../entities/Diamond.js';
import { scoreManager } from '../core/scoreManager.js';


/**
 * Escena provisional del primer nivel. Aquí se irán montando el mapa,
 * el jugador, los enemigos, etc. Mientras no haya arte definitivo,
 * cargad los recursos desde 'assets/protoArt/...'.
 */

const groundWidth = 2000;
const groundHeight = 32;
const groundX = groundWidth / 2;
const groundY = 580; // Y position of the floor

export class Level1 extends Phaser.Scene
{

    
    constructor()
    {
        super({key:'Level1'});
    }

    preload()
    { //Carga assets en memoria
        this.load.setPath("assets/protoArt/sprites/spritesheets/");
        this.load.spritesheet('hero', "hero.png",
        {frameWidth: 32, frameHeight: 32});
        this.load.spritesheet('gem', "gem.png",
        {frameWidth: 32, frameHeight: 32});
    }

    create()
    { //Pinta assets en pantalla

        // Start listening to game-wide events
        scoreManager.init(this.game);
        
        // Reset score if starting a fresh run
        scoreManager.reset();

        this.cameras.main.setBackgroundColor('#000');

        this.throwable = new Throwable(this, 200, 100, 'gem');
        this.diamond = new Diamond(this, 300, 100, 'gem');
        this.diamond2 = new Diamond(this, 250, 100, 'gem');
        this.player = new Player(this, 100, 100, 'hero');

        // Place the floor 20px above the bottom of the game canvas
        const floorY = this.scale.height - 20;
        this.tempGround = this.add.zone(this.scale.width / 2, floorY, this.scale.width, 32);

        // Give it a static physics body
        this.physics.add.existing(this.tempGround, true);

        // Add collider
        this.physics.add.collider(this.player, this.tempGround)
        this.physics.add.collider(this.throwable, this.tempGround)
    }
}
