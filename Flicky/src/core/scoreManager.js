// core/ScoreManager.js
import { EVENTS } from './events.js';

class ScoreManager {
    constructor() {
        this.score = 0;
        this.game = null;
        this.isInitialized = false;
    }

    init(game) {
        console.log("ScoreManager init called! Event key:", EVENTS.SCORE_UP);
        // Prevent duplicate listeners if a scene restarts
        if (this.isInitialized) return;
        
        this.game = game;
        this.isInitialized = true;

        // Listen for your events
        this.game.events.on(EVENTS.SCORE_UP, this.onScoreUp, this);
    }

    onScoreUp(points = 10) {
        this.addScore(points);
    }

    addScore(points) {
        this.score += points;
        console.log(`Score: ${this.score} | Diamonds: ${this.diamonds}`);

        //event so a HUD scene can updare text
        this.game.events.emit(EVENTS.SCORE_UPDATED, this.score, this.diamonds);
    }

    reset() {
        this.score = 0;
        this.diamonds = 0;
        if (this.game) {
            this.game.events.emit(EVENTS.SCORE_UPDATED, this.score, this.diamonds);
        }
    }

    getScore() {
        return this.score;
    }

    getDiamonds() {
        return this.diamonds;
    }
}

// Exporting the instance makes it a true singleton across your whole project
export const scoreManager = new ScoreManager();