import BootScene from './scenes/BootScene.js';
import GameScene from './scenes/GameScene.js';
import MenuScene from './scenes/MenuScene.js';

const config = {
    type: Phaser.AUTO,
    width: 1280,
    height: 720,
    parent: 'game-container',
    backgroundColor: '#000000',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1200 },
            debug: false
        }
    },
    scene: [BootScene, MenuScene, GameScene],
    pixelArt: true,
    antialias: false
};

// Global game reference
window.gameInstance = new Phaser.Game(config);

// Game state
let gameStartTime = 0;
let isFirstPlay = true;
const tutorialHints = [
    "Use A/D or Arrow Keys to MOVE",
    "Press W or Up Arrow to JUMP",
    "Press S to CROUCH and hide in shadows",
    "Press SHIFT to DASH through danger",
    "Get behind enemies and press SPACE for a TAKEDOWN",
    "Avoid the yellow vision cones!",
    "Watch out for cameras and drones!",
    "Find the TARGET marked with ★"
];
let currentHintIndex = 0;
let hintTimeout = null;

// ========== UI FUNCTIONS ==========

function showScreen(screenId) {
    const screens = ['title-screen', 'tutorial-screen', 'story-screen', 'hud', 'game-over', 'win-screen', 'pause-screen', 'game-hints', 'ability-bar', 'controls-reminder'];
    screens.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    const target = document.getElementById(screenId);
    if (target) target.style.display = 'flex';
}

function startGame() {
    showScreen('hud');
    document.getElementById('ability-bar').style.display = 'flex';
    document.getElementById('controls-reminder').style.display = 'flex';

    gameStartTime = Date.now();
    window.gameInstance.scene.start('GameScene');

    // Resume audio context
    const scene = window.gameInstance.scene.getScene('GameScene');
    if (scene && scene.soundManager && scene.soundManager.audioContext) {
        scene.soundManager.audioContext.resume();
    }

    // Show tutorial hints on first play
    if (isFirstPlay) {
        showNextHint();
    }
}

function showNextHint() {
    if (currentHintIndex >= tutorialHints.length) {
        document.getElementById('game-hints').style.display = 'none';
        isFirstPlay = false;
        return;
    }

    const hintBox = document.getElementById('game-hints');
    const hintText = document.getElementById('hint-text');

    hintText.textContent = tutorialHints[currentHintIndex];
    hintBox.style.display = 'block';

    currentHintIndex++;

    // Auto-dismiss after 4 seconds or on key press
    if (hintTimeout) clearTimeout(hintTimeout);
    hintTimeout = setTimeout(() => {
        showNextHint();
    }, 4000);
}

// ========== EVENT LISTENERS ==========

// Start button
document.getElementById('start-btn').addEventListener('click', startGame);

// Tutorial button
document.getElementById('tutorial-btn').addEventListener('click', () => {
    showScreen('tutorial-screen');
});

// Back from tutorial
document.getElementById('back-btn').addEventListener('click', () => {
    showScreen('title-screen');
});

// Story button
document.getElementById('story-btn').addEventListener('click', () => {
    showScreen('story-screen');
});

// Back from story
document.getElementById('story-back-btn').addEventListener('click', () => {
    showScreen('title-screen');
});

// Retry button
document.getElementById('retry-btn').addEventListener('click', () => {
    currentHintIndex = 0;
    const scene = window.gameInstance.scene.getScene('GameScene');
    if (scene) {
        scene.scene.restart();
    }
    startGame();
});

// Next/Play again button
document.getElementById('next-btn').addEventListener('click', () => {
    currentHintIndex = 0;
    isFirstPlay = false;
    const scene = window.gameInstance.scene.getScene('GameScene');
    if (scene) {
        scene.scene.restart();
    }
    startGame();
});

// Resume button
document.getElementById('resume-btn').addEventListener('click', () => {
    document.getElementById('pause-screen').style.display = 'none';
    document.getElementById('hud').style.display = 'flex';
    const scene = window.gameInstance.scene.getScene('GameScene');
    if (scene) {
        scene.scene.resume();
    }
});

// Main Menu button
document.getElementById('mainmenu-btn').addEventListener('click', () => {
    document.getElementById('pause-screen').style.display = 'none';
    document.getElementById('ability-bar').style.display = 'none';
    document.getElementById('controls-reminder').style.display = 'none';
    document.getElementById('game-hints').style.display = 'none';
    document.getElementById('title-screen').style.display = 'flex';

    // Stop the game scene
    const scene = window.gameInstance.scene.getScene('GameScene');
    if (scene) {
        scene.scene.stop();
    }
});

// Pause button (purple ESC button in HUD)
document.getElementById('pause-btn').addEventListener('click', () => {
    document.getElementById('pause-screen').style.display = 'flex';
    document.getElementById('hud').style.display = 'none';
    const scene = window.gameInstance.scene.getScene('GameScene');
    if (scene && scene.scene.isActive()) {
        scene.scene.pause();
    }
});

// Keyboard events
document.addEventListener('keydown', (e) => {
    // Dismiss hint on any key
    if (document.getElementById('game-hints').style.display !== 'none') {
        if (hintTimeout) clearTimeout(hintTimeout);
        showNextHint();
    }

    // Pause/Resume with ESC
    if (e.key === 'Escape') {
        const pauseScreen = document.getElementById('pause-screen');
        const hud = document.getElementById('hud');

        if (hud.style.display !== 'none' && pauseScreen.style.display === 'none') {
            // Pause
            pauseScreen.style.display = 'flex';
            hud.style.display = 'none';
            const scene = window.gameInstance.scene.getScene('GameScene');
            if (scene && scene.scene.isActive()) {
                scene.scene.pause();
            }
        } else if (pauseScreen.style.display !== 'none') {
            // Resume
            pauseScreen.style.display = 'none';
            hud.style.display = 'flex';
            const scene = window.gameInstance.scene.getScene('GameScene');
            if (scene) {
                scene.scene.resume();
            }
        }
    }
});

// ========== EXPOSED FUNCTIONS FOR PHASER ==========

window.showGameOver = () => {
    document.getElementById('hud').style.display = 'none';
    document.getElementById('ability-bar').style.display = 'none';
    document.getElementById('controls-reminder').style.display = 'none';
    document.getElementById('game-hints').style.display = 'none';
    document.getElementById('game-over').style.display = 'flex';
};

window.showWinScreen = () => {
    document.getElementById('hud').style.display = 'none';
    document.getElementById('ability-bar').style.display = 'none';
    document.getElementById('controls-reminder').style.display = 'none';
    document.getElementById('game-hints').style.display = 'none';
    document.getElementById('win-screen').style.display = 'flex';

    // Calculate time
    const elapsed = Date.now() - gameStartTime;
    const minutes = Math.floor(elapsed / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    document.getElementById('completion-time').textContent =
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

window.updateStatus = (isHidden) => {
    const indicator = document.getElementById('status-indicator');
    const text = document.getElementById('status-text');
    const icon = document.getElementById('visibility-icon');

    if (isHidden) {
        indicator.className = 'hidden';
        text.textContent = 'HIDDEN';
        icon.textContent = '👁';
    } else {
        indicator.className = 'seen';
        text.textContent = 'DETECTED!';
        icon.textContent = '⚠';
    }
};

window.updateHealth = (health) => {
    const healthEl = document.getElementById('health-value');
    if (healthEl) {
        healthEl.textContent = Math.max(0, Math.round(health));
    }
};

window.updateDashCooldown = (ready, percent) => {
    const dashAbility = document.getElementById('dash-ability');
    const cooldownBar = dashAbility.querySelector('.ability-cooldown');

    if (ready) {
        dashAbility.classList.add('ready');
        dashAbility.classList.remove('cooldown');
        cooldownBar.style.width = '100%';
    } else {
        dashAbility.classList.remove('ready');
        dashAbility.classList.add('cooldown');
        cooldownBar.style.width = (percent * 100) + '%';
    }
};

window.updateTakedownAvailable = (available) => {
    const takedownAbility = document.getElementById('takedown-ability');
    if (available) {
        takedownAbility.classList.add('ready');
        takedownAbility.style.borderColor = 'var(--neon-green)';
    } else {
        takedownAbility.classList.remove('ready');
        takedownAbility.style.borderColor = '';
    }
};
