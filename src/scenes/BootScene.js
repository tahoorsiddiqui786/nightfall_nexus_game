export default class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    preload() {
        // Loading bar
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        const progressBar = this.add.graphics();
        const progressBox = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.8);
        progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

        const loadingText = this.add.text(width / 2, height / 2 - 50, 'LOADING...', {
            font: '20px Orbitron',
            fill: '#00d4ff'
        }).setOrigin(0.5);

        this.load.on('progress', (value) => {
            progressBar.clear();
            progressBar.fillStyle(0x00d4ff, 1);
            progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
            loadingText.destroy();
        });

        // Load all assets
        this.load.image('bg', 'assets/bg.png');
        this.load.image('platform', 'assets/platform.png');
        this.load.image('player_raw', 'assets/player.png');
    }

    create() {
        // Create textures
        this.createTextures();

        // Process player image to remove magenta background
        this.createPlayerFromImage();

        this.scene.start('MenuScene');
    }

    createTextures() {
        // Create a simple particle texture
        const particleGraphics = this.make.graphics({ add: false });
        particleGraphics.fillStyle(0xffffff);
        particleGraphics.fillCircle(4, 4, 4);
        particleGraphics.generateTexture('particle', 8, 8);
        particleGraphics.destroy();

        // Create ARMORED GUARD sprite (keep as programmatic)
        this.createGuardTexture();
    }

    createPlayerFromImage() {
        // Get the raw player texture and make magenta transparent
        const sourceTexture = this.textures.get('player_raw');
        const sourceImage = sourceTexture.getSourceImage();

        // Create a canvas to process the image
        const canvas = document.createElement('canvas');
        canvas.width = sourceImage.width;
        canvas.height = sourceImage.height;
        const ctx = canvas.getContext('2d');

        // Draw the image
        ctx.drawImage(sourceImage, 0, 0);

        // Get image data
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Replace magenta (255, 0, 255) with transparent
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Check if pixel is magenta-ish (allowing some tolerance)
            if (r > 200 && g < 100 && b > 200) {
                data[i + 3] = 0; // Set alpha to 0 (transparent)
            }
        }

        // Put the processed data back
        ctx.putImageData(imageData, 0, 0);

        // Create new texture from canvas
        this.textures.addCanvas('player', canvas);
    }

    createPlayerTexture() {
        const g = this.make.graphics({ add: false });
        const w = 70;
        const h = 110;

        // Body - sleek dark jacket
        g.fillStyle(0x1a1a3e);
        g.fillRoundedRect(18, 35, 34, 45, 6);

        // Inner shirt (dark with cyan trim)
        g.fillStyle(0x0a0a1e);
        g.fillRoundedRect(22, 38, 26, 35, 4);
        g.lineStyle(2, 0x00ffff, 1);
        g.strokeRoundedRect(22, 38, 26, 35, 4);

        // Jacket collar
        g.fillStyle(0x1a1a3e);
        g.fillTriangle(18, 35, 28, 45, 18, 50);
        g.fillTriangle(52, 35, 42, 45, 52, 50);

        // Legs - dark pants
        g.fillStyle(0x0a0a1e);
        g.fillRoundedRect(20, 75, 13, 32, 4);
        g.fillRoundedRect(37, 75, 13, 32, 4);

        // Boots with cyan accent
        g.fillStyle(0x1a1a2e);
        g.fillRoundedRect(19, 98, 15, 10, 3);
        g.fillRoundedRect(36, 98, 15, 10, 3);
        g.fillStyle(0x00ffff);
        g.fillRect(21, 100, 11, 2);
        g.fillRect(38, 100, 11, 2);

        // Arms
        g.fillStyle(0x1a1a3e);
        g.fillRoundedRect(8, 38, 12, 35, 4);
        g.fillRoundedRect(50, 38, 12, 35, 4);

        // Hands (skin)
        g.fillStyle(0xffdbac);
        g.fillCircle(14, 75, 6);
        g.fillCircle(56, 75, 6);

        // Glowing cyan bracelet/watch
        g.fillStyle(0x00ffff);
        g.fillRect(10, 68, 8, 4);
        g.fillRect(52, 68, 8, 4);

        // Neck
        g.fillStyle(0xffdbac);
        g.fillRect(30, 25, 10, 12);

        // Head/Face (anime protagonist style)
        g.fillStyle(0xffdbac);
        g.fillCircle(35, 15, 14);

        // Spiky anime hair (dark blue-black, heroic style)
        g.fillStyle(0x0a0a2e);
        // Main hair shape
        g.fillEllipse(35, 8, 18, 12);
        // Spiky bangs
        g.fillTriangle(20, 12, 28, -5, 30, 15);
        g.fillTriangle(28, 8, 35, -8, 35, 12);
        g.fillTriangle(35, 8, 42, -6, 40, 12);
        g.fillTriangle(42, 10, 50, -2, 45, 15);
        // Side hair
        g.fillTriangle(18, 18, 12, 10, 22, 12);
        g.fillTriangle(52, 18, 58, 10, 48, 12);

        // Face details
        // Eyes (large anime style - determined look)
        g.fillStyle(0xffffff);
        g.fillEllipse(29, 14, 5, 4);
        g.fillEllipse(41, 14, 5, 4);

        // Iris (cyan-blue - hero eyes)
        g.fillStyle(0x00aaff);
        g.fillCircle(30, 14, 3);
        g.fillCircle(42, 14, 3);

        // Pupils
        g.fillStyle(0x000033);
        g.fillCircle(30, 14, 1.5);
        g.fillCircle(42, 14, 1.5);

        // Eye shine (anime sparkle)
        g.fillStyle(0xffffff);
        g.fillCircle(31, 13, 1);
        g.fillCircle(43, 13, 1);

        // Eyebrows (determined expression)
        g.lineStyle(2, 0x0a0a2e, 1);
        g.lineBetween(25, 9, 33, 10);
        g.lineBetween(39, 10, 47, 9);

        // Nose
        g.lineStyle(1, 0xe8c9a0, 1);
        g.lineBetween(35, 16, 36, 19);

        // Mouth (slight confident smile)
        g.lineStyle(1.5, 0xcc8888, 1);
        g.lineBetween(32, 23, 38, 23);
        g.lineBetween(38, 23, 39, 22);

        // Slight blush (anime style)
        g.fillStyle(0xffaaaa, 0.3);
        g.fillCircle(25, 18, 3);
        g.fillCircle(45, 18, 3);

        // Sword/Katana on back
        g.fillStyle(0x2a2a2a);
        g.fillRect(55, 10, 5, 60);
        g.fillStyle(0xffcc00);  // Gold handle wrap
        g.fillRect(55, 10, 5, 12);
        g.fillStyle(0xdddddd);  // Blade
        g.fillRect(56, 22, 3, 46);

        g.generateTexture('player', w, h);
        g.destroy();
    }

    createGuardTexture() {
        const g = this.make.graphics({ add: false });
        const w = 70;
        const h = 110;

        // Heavy armor body
        g.fillStyle(0x2a2a3a);
        g.fillRoundedRect(15, 30, 40, 50, 8);

        // Chest armor plate
        g.fillStyle(0x3a3a4a);
        g.fillRoundedRect(18, 35, 34, 40, 5);

        // Red LED lights on armor
        g.fillStyle(0xff0000);
        g.fillCircle(25, 45, 3);
        g.fillCircle(45, 45, 3);
        g.fillRect(30, 55, 10, 3);

        // Legs (armored)
        g.fillStyle(0x2a2a3a);
        g.fillRoundedRect(18, 75, 14, 33, 4);
        g.fillRoundedRect(38, 75, 14, 33, 4);

        // Knee pads
        g.fillStyle(0x3a3a4a);
        g.fillCircle(25, 85, 6);
        g.fillCircle(45, 85, 6);

        // Arms (armored)
        g.fillStyle(0x2a2a3a);
        g.fillRoundedRect(5, 35, 12, 40, 4);
        g.fillRoundedRect(53, 35, 12, 40, 4);

        // Shoulder pads
        g.fillStyle(0x3a3a4a);
        g.fillRoundedRect(3, 30, 16, 12, 3);
        g.fillRoundedRect(51, 30, 16, 12, 3);

        // Red accent on shoulders
        g.fillStyle(0xff0000);
        g.fillRect(5, 32, 12, 3);
        g.fillRect(53, 32, 12, 3);

        // Helmet
        g.fillStyle(0x2a2a3a);
        g.fillRoundedRect(15, 5, 40, 28, 10);

        // Visor (red glowing)
        g.fillStyle(0x110000);
        g.fillRoundedRect(20, 12, 30, 10, 3);
        g.fillStyle(0xff0000, 0.8);
        g.fillRoundedRect(22, 14, 26, 6, 2);

        // Weapon (rifle)
        g.fillStyle(0x444444);
        g.fillRect(0, 50, 8, 25);
        g.fillStyle(0x333333);
        g.fillRect(-10, 55, 12, 6);

        g.generateTexture('guard', w, h);
        g.destroy();
    }
}
