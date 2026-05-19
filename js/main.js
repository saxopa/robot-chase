// ============================================
// ROBOT CHASE V8 - BOOTSTRAP
// ============================================

import { RobotChaseGame } from './core/game.js';

let game;

window.startGame = () => game.startGame();
window.restartGame = () => game.restartGame();
window.nextLevel = () => game.nextLevel();
window.openSettings = () => game.openSettings();
window.closeSettings = () => game.closeSettings();

window.addEventListener('DOMContentLoaded', () => {
    game = new RobotChaseGame();
    game.init();
});
