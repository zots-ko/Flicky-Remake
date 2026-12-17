import { GAME_SIZE, TITLE_SCREEN } from "../core/constants.js";

export class TitleScreen extends Phaser.Scene
{
    constructor()
    {
        super({key: 'TitleScreen'});
    }

    preload()
    { //Carga assets en memoria
        this.cameras.main.setBackgroundColor(TITLE_SCREEN.BG_COLOR);

        //CAMBIAR IMAGEN TITULO
        this.load.setPath('assets/sprites/title');
        this.load.image('title','title.png');

        //CAMBIAR SPRITESHEETS
        this.load.setPath('assets/sprites/spritesheets');
        this.load.spritesheet('Flicky','cast1.png',
        {frameWidth:32,frameHeight:32});
        this.load.spritesheet('Tiger','cast2.png',
        {frameWidth:32,frameHeight:32});
        this.load.spritesheet('Chirp','cast3.png',
        {frameWidth:32,frameHeight:32});
        this.load.spritesheet('Iggy','cast4.png',
        {frameWidth:32,frameHeight:32});

        this.load.setPath('assets/fonts');
        this.load.bitmapFont('UIFont','pixelFont.png','pixelFont.fnt');
    }

    create()
    { //Pinta assets en pantalla
        this.loadAnimations();

        this.add.image(GAME_SIZE.WIDTH/2,40, 'title')
        .setScale(2)

        this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            80,
            'UIFont',
            'CAST',
            10
        )
        .setOrigin(.5, 0);

        this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT-35,
            'UIFont',
            'PUSH START BUTTON',
            10
        )
        .setOrigin(.5, 1);

        this.addCastMember(GAME_SIZE.WIDTH/2 - 100, GAME_SIZE.HEIGHT/2, 'Flicky', 'FLICKY');
        this.addCastMember(GAME_SIZE.WIDTH/2 - 100, GAME_SIZE.HEIGHT/2 + 40, 'Tiger', 'TIGER');
        this.addCastMember(GAME_SIZE.WIDTH/2 + 30, GAME_SIZE.HEIGHT/2, 'Chirp', 'CHIRP');
        this.addCastMember(GAME_SIZE.WIDTH/2 + 30, GAME_SIZE.HEIGHT/2 + 40, 'Iggy', 'IGGY');

        this.cursores = this.input.keyboard.createCursorKeys();

        this.add.bitmapText
        (
            GAME_SIZE.WIDTH/2,
            GAME_SIZE.HEIGHT-15,
            'UIFont',
            '© SEGA 1991',
            8
        )
        .setOrigin(.5);
    }

    addCastMember(x, y, key, name)
    {
        this.add.sprite(x, y, key); //.anims.play('idle_' + key);

        this.add.bitmapText
        (
            x + 20,
            y-5,
            'UIFont',
            name,
            10
        )
        .setOrigin(0);
    }

    loadAnimations()
    { 
        this.anims.create(
        {
            key: 'idle_Flicky',
            frames:this.anims.generateFrameNumbers('Flicky', 
            {start:0, end: 3}),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create(
        {
            key: 'idle_Tiger',
            frames:this.anims.generateFrameNumbers('Tiger', 
            {start:0, end: 3}),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create(
        {
            key: 'idle_Chirp',
            frames:this.anims.generateFrameNumbers('Chirp', 
            {start:0, end: 3}),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create(
        {
            key: 'idle_Iggy',
            frames:this.anims.generateFrameNumbers('Iggy', 
            {start:0, end: 3}),
            frameRate: 10,
            repeat: -1
        });
    }

    update()
    {
        if(this.cursores.space.isDown)
        {
            //this.scene.launch('RoundCompleteUI', {minutes: 0, seconds: 14, bonus: 20000});
            this.scene.start('InstructionsScreen');
        }
        
    }
}