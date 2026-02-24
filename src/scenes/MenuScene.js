export default class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        // Background ambience
        this.add.rectangle(640, 360, 1280, 720, 0x000000);

        // Animated particles in the background
        const particles = this.add.particles(0, 0, 'particle', {
            x: { min: 0, max: 1280 },
            y: -10,
            lifespan: 6000,
            speedY: { min: 20, max: 50 },
            scale: { start: 0.2, end: 0 },
            quantity: 1,
            frequency: 200,
            tint: [0x00d4ff, 0xa855f7, 0xff0055],
            alpha: { start: 0.6, end: 0 }
        });

        // Rain effect
        const rain = this.add.particles(0, 0, 'particle', {
            x: { min: 0, max: 1280 },
            y: -10,
            lifespan: 1500,
            speedY: { min: 300, max: 500 },
            speedX: { min: -30, max: -50 },
            scaleX: 0.1,
            scaleY: 0.5,
            quantity: 3,
            frequency: 50,
            tint: 0x4488ff,
            alpha: { start: 0.3, end: 0.1 }
        });

        // Wait for player to click start (handled by HTML)
    }
}
