import { GAME_SIZE, LEVEL_SIZE, HERO } from "../core/constants.js";
import { EVENTS } from '../core/events.js';

import { Hero } from '../entities/Hero.js';
import { Door } from '../entities/Door.js';
import { Gem } from '../entities/Gem.js';
import { Jumper } from '../entities/enemies/Jumper.js';
import { Slime } from '../entities/enemies/Slime.js';


export class Level1 extends Phaser.Scene
{
    constructor()
    {
        super({key:'Level1'});
    }
    
    preload()
    { //Carga assets en memoria
        this.cameras.main.setBackgroundColor('#F00');
        /*
        this.load.setPath('assets/sprites/backgrounds');
        this.load.image('bg','bg_green_tile.png');
        */
        this.load.setPath('assets/sprites/spritesheets');
        //this.load.spritesheet('entry','entry.png',
        //{frameWidth:32,frameHeight:40});
        
        //this.load.spritesheet('hero','hero.png',
        //{frameWidth:32,frameHeight:32});
        
        //this.load.spritesheet('jumper','jumper.png',
        //{frameWidth:32,frameHeight:32});
        
        //this.load.spritesheet('slime','slime.png',
        //{frameWidth:32,frameHeight:32});
        //this.load.spritesheet('gem','gem.png',
        //{frameWidth:32,frameHeight:32});
        /*
        this.load.spritesheet('healthUI','health.png',
        {frameWidth:128,frameHeight:28});
        */
        /*
        this.load.setPath('assets/sprites/ui');
        this.load.image('gemUI','spr_gui_gem_0.png');
        */

        this.load.setPath('assets/tiled/tilesets');
        this.load.image('tileset_walls','tileset_walls.png'); //mantener nombre del TILED
        this.load.image('tileset_moss','tileset_moss.png');   //mantener nombre del TILED


        this.load.setPath('assets/tiled/maps');
        this.load.tilemapTiledJSON('level1','level1.json');
        /*
        this.load.setPath('assets/fonts/');
        this.load.bitmapFont('UIFont','pixelFont.png','pixelFont.fnt');
        */
    }
    create()
    { //Pinta assets en pantalla
        //Pintamos el fondo
        this.add.tileSprite(0,0,LEVEL_SIZE.LEVEL1_WIDTH, LEVEL_SIZE.LEVEL1_HEIGHT,'bg').setOrigin(0); 
        //Pintamos el nivel
        //Paso 1: Cargo el JSON
        this.map = this.make.tilemap({key:'level1'});
        //Paso 2: Cargo los tilesets
        // IMPORTANTE: el primer argumento debe coincidir con el "Nombre del tileset" en Tiled.
        // El segundo argumento es la 'key' del asset cargado con this.load.image(...), que cambiamos
        // por el tileset_object del paso previo
        // Si coinciden, puedo dejar sólo 1
        const ts_walls = this.map.addTilesetImage('tileset_walls');
        const ts_moss = this.map.addTilesetImage('tileset_moss');
        //Paso 3:Pinto las CAPAS/LAYERS
        this.walls = this.map.createLayer('level1_layer_walls',ts_walls);
        this.map.createLayer('level1_layer_moss_up',ts_moss);
        this.map.createLayer('level1_layer_moss_left',ts_moss);
        this.map.createLayer('level1_layer_moss_right',ts_moss);
        this.map.createLayer('level1_layer_moss_down',ts_moss);

        //Defino con qué se colisiona en la layer_walls
        //this.map.setCollisionBetween(1,11,true,true,'layer_walls');
        //Ponemos -1, ya que phaser lo interpreta como un 0 en el json
        //this.map.setCollisionBetween(1,11,true,true,'level1_layer_walls'); //Funciona pero no siempre será facil un intervalo
        this.walls.setCollisionByExclusion([-1]);

        //this.loadAnimations(); //Cargo todas las aniamciones en el menu

        //this.entry = this.physics.add.sprite(65,268,'entry');
        //this.entry.body.setAllowGravity(false); //No le afecta la gravedad 
        //this.entry.body.setImmovable(true);     //No le afectan fuerzas externas
        //this.entry = this.add.sprite(65,268,'entry');
        
        //this.hero = this.physics.add.sprite(65,100,'hero'); 
        //this.hero = new Hero(this,65,100,'hero');
        //this.hero = new Hero(this,65,100,'hero').setOrigin(0.5,1);

        //this.jumper = new Jumper(this,240,304);
        //this.slime = new Slime(this,656,272);

        //this.physics.add.collider(this.hero,this.entry);

        //Leer e instanciar todos las entidades/entities del nivel
        this.entities = this.map.getObjectLayer('level1_entities');
        console.log(this.entities);
        this.entities.objects.forEach(function(entity)
        {
            console.log(entity);
            switch(entity.type)
            {
                case 'Jumper':
                    let _jumper = new Jumper(this,entity.x,entity.y).setOrigin(0.5,1);//entity.type.toLowerCase()
                    _jumper.setHealth(entity.properties[0].value);
                    console.log('JUMPER CREADO');
                break;
                case 'Slime':
                    let _slime = new Slime(this,entity.x,entity.y);//entity.type.toLowerCase()
                    _slime.setHealth(entity.properties[0].value);
                    console.log('SLIME CREADO');
                break;
                case 'Door':
                    let _door = new Door(this,entity.x,entity.y).setOrigin(0.5,1);//entity.type.toLowerCase()
                    _door.openDoor();
                    console.log('PUERTA CREADA');
                    if(!entity.properties[0].value)
                    {
                        //console.log(this.hero);
                        this.hero = new Hero(this,entity.x,entity.y,'hero').setOrigin(0.5,1);
                        //this.hero.body.reset(entity.x,entity.y);
                        console.log('HERO CREADO');
                    }
                break;
                case 'Gem':
                    let _gem = new Gem(this,entity.x,entity.y);
                    _gem.setValue(entity.properties[0].value);
                break;

                default:
                    console.log('Entidad no reconocida');
                break;
            }
        },this);

        this.game.events.emit(EVENTS.HERO_READY, this.hero);
        /*
        this.healthUI = this.add.sprite(10,10,'healthUI',HERO.MAX_LIVES)
        .setOrigin(0)
        .setScrollFactor(0);

        this.gemUI = this.add.sprite(GAME_SIZE.WIDTH-80,20,'gemUI')
        .setScrollFactor(0);

        this.gems = 0;
        */
        /*
        this.gemUIText = this.add.text
        (
            GAME_SIZE.WIDTH-10,
            23,
            "x00",
            {
                fontFamily: 'Arial',
                fill: '#FFFFFF',
                fontSize:30
            }    
        ).setOrigin(1,0).setScrollFactor(0);
        */
        /*
        this.gemUIText = this.add.bitmapText
        (
            GAME_SIZE.WIDTH-10,     //posX
            17,                     //posY
            'UIFont',               //Fuente
            'x00',                  //Texto
            20                      //Tamaño
        ).setOrigin(1,0).setScrollFactor(0);
        */









        //this.physics.add.collider(this.hero,this.walls);

        //Mapeamos los cursores 
        //this.cursors = this.input.keyboard.createCursorKeys(); //<- me lo he llevado al Hero.js

        //Hacemos que la cámara siga al personaje
        //this.cameras.main.startFollow(this.hero);
        //this.cameras.main.setBounds(0,0,LEVEL_SIZE.LEVEL1_WIDTH,LEVEL_SIZE.LEVEL1_HEIGHT);

        this.scene.launch('hud');

        this.cameras.main.startFollow(this.hero).setBounds(0,0,
            LEVEL_SIZE.LEVEL1_WIDTH,LEVEL_SIZE.LEVEL1_HEIGHT);

    }
/*
    loadAnimations()
    {
        this.anims.create(
            {
                key: 'run_hero',
                frames:this.anims.generateFrameNumbers('hero', 
                {start:2, end: 5}),
                frameRate: 10,
                repeat: -1
            });
            
            this.anims.create(
            {
                key: 'run_jumper',
                frames:this.anims.generateFrameNumbers('jumper', 
                {start:0, end: 3}),
                frameRate: 10,
                repeat: -1
            });
    
            this.anims.create(
            {
                key: 'run_slime',
                frames:this.anims.generateFrameNumbers('slime', 
                {start:0, end: 3}),
                frameRate: 10,
                repeat: -1
            });
    
            this.anims.create(
            {
                key: 'openedDoor',
                frames:this.anims.generateFrameNumbers('entry', 
                {start:1, end: 3}),
                frameRate: 10,
                repeat: -1
            });
            
            this.anims.create(
            {
                key: 'gem_idle',
                frames:this.anims.generateFrameNumbers('gem', 
                {start:0, end: 4}),
                frameRate: 10,
                repeat: -1
            });
    }
*/
    update()
    { //Actualiza assets en pantalla
        /* //<- me lo he llevado al Hero.js
        if(this.cursors.left.isDown)
        { //ME MUEVO A LA IZQUIERDA
            this.hero.body.setVelocityX(-HERO.SPEED); // ← negativo a la izquierda    
            this.hero.setFlipX(true);
            this.hero.anims.play('run_hero',true);   
        }else
        if(this.cursors.right.isDown)
        { //ME MUEVO A LA DERECHA
            this.hero.body.setVelocityX(HERO.SPEED); 
            this.hero.setFlipX(false);            
            this.hero.anims.play('run_hero',true);  
        }else
        {
            this.hero.body.setVelocityX(0);
            //this.hero.anims.play('run_idle',true); <- No existe esta animación
            this.hero.anims.stop().setFrame(0);

        }

        if(this.cursors.space.isDown
           //&& this.hero.body.blocked.down)
           && this.hero.body.onFloor()
           && Phaser.Input.Keyboard.DownDuration(this.cursors.space,250))
        {
            this.hero.body.setVelocityY(HERO.JUMP_FORCE);    
        }

        if(!this.hero.body.onFloor())
        {
            this.hero.anims.stop().setFrame(6);
        }  
        */
    }
}