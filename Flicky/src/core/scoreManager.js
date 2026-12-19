// core/ScoreManager.js
import { EVENTS } from './events.js';

const HIGHSCORE_KEY = 'flicky_highscore';

class ScoreManager {
    constructor() 
    {
        this.score = 0;
        this.highscore = Number(localStorage.getItem(HIGHSCORE_KEY)) || 0;
        this.game = null;
        this.isInitialized = false;
    }

    init(game) 
    {
        console.log("ScoreManager init called! Event key:", EVENTS.SCORE_UP);
        // Prevent duplicate listeners if a scene restarts
        if (this.isInitialized) return;
        
        this.game = game;
        this.isInitialized = true;

        // Listen for your events
        this.game.events.on(EVENTS.SCORE_UP, this.onScoreUp, this);
    }

    onScoreUp(points = 10) 
    {
        this.addScore(points);
    }

    addScore(points) 
    {
        this.score += points;
        console.log(`Score: ${this.score} | High Score: ${this.highscore}`);

        if (this.score > this.highscore) 
        {
            this.highscore = this.score;
            localStorage.setItem(HIGHSCORE_KEY, this.highscore);
        }

        //event so a HUD scene can updare text
        this.game.events.emit(EVENTS.SCORE_UPDATED, this.score);
    }

    reset() 
    {
        this.score = 0;
        if (this.game) 
        {
            this.game.events.emit(EVENTS.SCORE_UPDATED, this.score);
        }
    }

    getScore() 
    {
        return this.score;
    }

    getHighScore()
    {
        return this.highscore;
    }
}

// Exporting the instance makes it a true singleton across your whole project
export const scoreManager = new ScoreManager();