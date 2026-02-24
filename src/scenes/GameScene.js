import Player from '../entities/Player.js';
import Guard from '../entities/Guard.js';
import Camera from '../entities/Camera.js';
import Drone from '../entities/Drone.js';
import SoundManager from '../systems/SoundManager.js';

export default class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    create() {
        // --- Sound System ---
        this.soundManager = new SoundManager(this);

        // --- World Setup ---
        this.lights.enable();
        // Brighter ambient light (was 0x080810, now lighter for better visibility)
        this.lights.setAmbientColor(0x2a2a3e);

        // World bounds
        const worldWidth = 5000;
        const worldHeight = 720;
        this.physics.world.setBounds(0, 0, worldWidth, worldHeight);

        // --- Background ---
        for (let i = 0; i < 5; i++) {
            const bg = this.add.image(i * 1280, 0, 'bg').setOrigin(0).setScrollFactor(0.3);
            bg.setPipeline('Light2D');
            bg.setDisplaySize(1280, 720);
        }

        // --- Rain Particles ---
        this.rain = this.add.particles(0, 0, 'particle', {
            x: { min: 0, max: worldWidth },
            y: -20,
            lifespan: 1200,
            speedY: { min: 400, max: 600 },
            speedX: { min: -40, max: -60 },
            scaleX: 0.08,
            scaleY: { min: 0.4, max: 0.8 },
            quantity: 6,
            frequency: 30,
            tint: 0x6688cc,
            alpha: { start: 0.4, end: 0.1 }
        });
        this.rain.setDepth(100);

        // --- Fog effect at bottom ---
        this.fog = this.add.particles(0, 0, 'particle', {
            x: { min: 0, max: worldWidth },
            y: 700,
            lifespan: 4000,
            speedY: { min: -10, max: -30 },
            speedX: { min: -20, max: 20 },
            scale: { start: 2, end: 0 },
            quantity: 1,
            frequency: 100,
            tint: 0x334455,
            alpha: { start: 0.3, end: 0 }
        });
        this.fog.setDepth(50);

        // --- Platforms ---
        this.platforms = this.physics.add.staticGroup();
        this.createLevel();

        // --- Player ---
        this.player = new Player(this, 150, 500);
        this.player.soundManager = this.soundManager;
        this.physics.add.collider(this.player, this.platforms);

        // --- Guards ---
        this.guards = [];
        this.createGuards();
        this.guards.forEach(guard => {
            this.physics.add.collider(guard, this.platforms);
        });

        // --- Security Cameras ---
        this.cameras_security = [];
        this.createCameras();

        // --- Drones ---
        this.drones = [];
        this.createDrones();

        // --- Lasers ---
        this.lasers = [];
        this.createLasers();

        // --- Checkpoints ---
        this.checkpoints = [];
        this.createCheckpoints();

        // --- Camera ---
        this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
        this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);

        // --- Ambient Lights ---
        this.createAmbientLights();

        // --- Detection System ---
        this.detectionMeter = 0;
        this.maxDetection = 100;
        this.isGameOver = false;

        // Detection meter UI (in-game)
        this.detectionBar = this.add.graphics();
        this.detectionBar.setScrollFactor(0);
        this.detectionBar.setDepth(200);

        // Stamina bar
        this.staminaBar = this.add.graphics();
        this.staminaBar.setScrollFactor(0);
        this.staminaBar.setDepth(200);

        // Ability cooldown indicators
        this.createAbilityUI();

        // Takedown prompt - made more visible
        this.takedownPrompt = this.add.text(0, 0, '⚔ PRESS SPACE ⚔', {
            fontSize: '18px',
            fill: '#00ff00',
            fontFamily: 'Orbitron',
            backgroundColor: '#000000',
            padding: { x: 10, y: 5 },
            stroke: '#00ff00',
            strokeThickness: 2
        }).setOrigin(0.5).setDepth(100).setVisible(false);

        // Pulsing animation for takedown prompt
        this.tweens.add({
            targets: this.takedownPrompt,
            scale: { from: 1, to: 1.1 },
            alpha: { from: 1, to: 0.7 },
            duration: 300,
            yoyo: true,
            repeat: -1
        });

        // Control hints
        this.controlHints = this.add.text(16, 680, 'SHIFT: Dash | Wall: Slide/Climb | E: Interact', {
            fontSize: '12px',
            fill: '#888',
            fontFamily: 'Share Tech Mono'
        }).setScrollFactor(0).setDepth(200);
    }

    createLevel() {
        // Main ground segments
        for (let x = 0; x < 5000; x += 400) {
            const ground = this.platforms.create(x + 200, 690, 'platform');
            ground.setScale(0.8, 0.2).refreshBody();
            ground.setPipeline('Light2D');
        }

        // Elevated platforms - more complex layout
        const platformConfigs = [
            // Section 1: Training area
            { x: 400, y: 550 },
            { x: 650, y: 450 },
            { x: 350, y: 350 },

            // Section 2: First challenge
            { x: 1000, y: 500 },
            { x: 1250, y: 420 },
            { x: 1500, y: 350 },
            { x: 1750, y: 450 },

            // Section 3: Verticality
            { x: 2100, y: 550 },
            { x: 2100, y: 400 },
            { x: 2100, y: 250 },
            { x: 2350, y: 300 },

            // Section 4: Long jumps
            { x: 2700, y: 500 },
            { x: 3000, y: 450 },
            { x: 3300, y: 400 },

            // Section 5: Final approach
            { x: 3700, y: 500 },
            { x: 4000, y: 450 },
            { x: 4300, y: 500 },
            { x: 4600, y: 400 },
        ];

        platformConfigs.forEach(config => {
            const plat = this.platforms.create(config.x, config.y, 'platform');
            plat.setScale(0.25, 0.12).refreshBody();
            plat.setPipeline('Light2D');
        });

        // Cover walls
        const walls = [
            { x: 600, y: 600, scaleY: 0.6 },
            { x: 1300, y: 600, scaleY: 0.5 },
            { x: 1900, y: 600, scaleY: 0.7 },
            { x: 2500, y: 600, scaleY: 0.5 },
            { x: 3200, y: 600, scaleY: 0.6 },
            { x: 3900, y: 600, scaleY: 0.8 },
        ];

        walls.forEach(config => {
            const wall = this.platforms.create(config.x, config.y, 'platform');
            wall.setScale(0.12, config.scaleY).refreshBody();
            wall.setPipeline('Light2D');
            wall.setTint(0x333344);
        });

        // Climbable walls (visual markers)
        const climbWalls = [
            { x: 2100, y: 450 },
            { x: 3700, y: 550 },
        ];

        climbWalls.forEach(config => {
            const marker = this.add.rectangle(config.x, config.y, 20, 200, 0x0088ff, 0.3);
            marker.setPipeline('Light2D');
        });
    }

    createGuards() {
        const guardConfigs = [
            { x: 700, y: 600, patrolDistance: 200 },
            { x: 1200, y: 600, patrolDistance: 250 },
            { x: 1800, y: 600, patrolDistance: 200 },
            { x: 2400, y: 600, patrolDistance: 300 },
            { x: 3100, y: 600, patrolDistance: 250 },
            { x: 3600, y: 600, patrolDistance: 200 },
            { x: 4200, y: 600, patrolDistance: 150 },
            { x: 4700, y: 500, patrolDistance: 100, isTarget: true, visionRange: 400 },
        ];

        guardConfigs.forEach(config => {
            const guard = new Guard(this, config.x, config.y, config);
            this.guards.push(guard);
        });
    }

    createCameras() {
        const cameraConfigs = [
            { x: 900, y: 200, rotationRange: Math.PI * 0.6 },
            { x: 1600, y: 180, rotationRange: Math.PI * 0.5 },
            { x: 2300, y: 200, rotationRange: Math.PI * 0.7 },
            { x: 3000, y: 180, rotationRange: Math.PI * 0.5 },
            { x: 3800, y: 200, rotationRange: Math.PI * 0.6 },
            { x: 4500, y: 180, rotationRange: Math.PI * 0.8 },
        ];

        cameraConfigs.forEach(config => {
            const cam = new Camera(this, config.x, config.y, config);
            this.cameras_security.push(cam);
        });
    }

    createDrones() {
        const droneConfigs = [
            { x: 1100, y: 300, patrolType: 'horizontal', patrolDistance: 150 },
            { x: 2000, y: 350, patrolType: 'vertical', patrolDistance: 100 },
            { x: 2800, y: 280, patrolType: 'horizontal', patrolDistance: 200 },
            { x: 3500, y: 320, patrolType: 'circular', patrolDistance: 100 },
            { x: 4400, y: 300, patrolType: 'horizontal', patrolDistance: 180 },
        ];

        droneConfigs.forEach(config => {
            const drone = new Drone(this, config.x, config.y, config);
            this.drones.push(drone);
        });
    }

    createLasers() {
        const laserConfigs = [
            { x: 800, y1: 650, y2: 450, speed: 2500, color: 0xff0000 },
            { x: 1450, y1: 650, y2: 500, speed: 2000, color: 0xff0000 },
            { x: 2200, y1: 650, y2: 400, speed: 1800, color: 0xff0000 },
            { x: 2900, y1: 650, y2: 480, speed: 2200, color: 0xff0000 },
            { x: 3400, y1: 650, y2: 420, speed: 1600, color: 0xff0000 },
            { x: 4100, y1: 650, y2: 380, speed: 2000, color: 0xff0000 },
        ];

        laserConfigs.forEach(config => {
            const laserGraphics = this.add.graphics();
            laserGraphics.setDepth(8);

            const laser = {
                graphics: laserGraphics,
                x: config.x,
                y1: config.y1,
                y2: config.y2,
                active: true,
                toggleTimer: 0,
                toggleSpeed: config.speed,
                color: config.color
            };

            this.lasers.push(laser);
        });
    }

    createCheckpoints() {
        const checkpointPositions = [
            { x: 1000, y: 600 },
            { x: 2000, y: 600 },
            { x: 3000, y: 600 },
            { x: 4000, y: 600 },
        ];

        checkpointPositions.forEach((pos, index) => {
            // Checkpoint marker
            const marker = this.add.container(pos.x, pos.y);

            const base = this.add.rectangle(0, -30, 10, 60, 0x00ff00, 0.3);
            const light = this.lights.addLight(pos.x, pos.y - 30, 100)
                .setColor(0x00ff00)
                .setIntensity(0.8);

            const text = this.add.text(0, -70, `CP${index + 1}`, {
                fontSize: '12px',
                fill: '#0f0',
                fontFamily: 'Orbitron'
            }).setOrigin(0.5);

            marker.add([base, text]);
            marker.setDepth(6);

            this.checkpoints.push({
                x: pos.x,
                y: pos.y,
                marker: marker,
                light: light,
                activated: false
            });
        });
    }

    createAmbientLights() {
        const lightConfigs = [
            { x: 200, y: 300, color: 0x00d4ff, intensity: 1.5, radius: 200 },
            { x: 600, y: 250, color: 0xa855f7, intensity: 1.2, radius: 180 },
            { x: 1000, y: 280, color: 0x00d4ff, intensity: 1.4, radius: 190 },
            { x: 1400, y: 300, color: 0xff0055, intensity: 1.0, radius: 150 },
            { x: 1800, y: 260, color: 0xa855f7, intensity: 1.3, radius: 180 },
            { x: 2200, y: 290, color: 0x00d4ff, intensity: 1.5, radius: 200 },
            { x: 2600, y: 250, color: 0xff0055, intensity: 1.2, radius: 160 },
            { x: 3000, y: 280, color: 0xa855f7, intensity: 1.4, radius: 190 },
            { x: 3400, y: 300, color: 0x00d4ff, intensity: 1.3, radius: 180 },
            { x: 3800, y: 260, color: 0xff0055, intensity: 1.5, radius: 200 },
            { x: 4200, y: 290, color: 0xa855f7, intensity: 1.2, radius: 170 },
            { x: 4600, y: 250, color: 0xff0055, intensity: 2.0, radius: 250 },
        ];

        lightConfigs.forEach(config => {
            this.lights.addLight(config.x, config.y, config.radius)
                .setColor(config.color)
                .setIntensity(config.intensity);
        });
    }

    createAbilityUI() {
        // Dash indicator
        this.dashIndicator = this.add.container(1200, 680);
        const dashBg = this.add.rectangle(0, 0, 60, 25, 0x222233, 0.8);
        const dashText = this.add.text(0, 0, 'DASH', {
            fontSize: '10px',
            fill: '#0ff',
            fontFamily: 'Orbitron'
        }).setOrigin(0.5);
        this.dashIndicator.add([dashBg, dashText]);
        this.dashIndicator.setScrollFactor(0);
        this.dashIndicator.setDepth(200);
    }

    update(time, delta) {
        if (this.isGameOver) return;

        // Player update
        if (this.player) {
            this.player.update(delta);
        }

        // Detection logic
        let isSpotted = false;
        let canDoTakedown = false;
        let targetEnemy = null;
        let detectionSources = [];

        // Check guards
        this.guards.forEach(guard => {
            if (!guard.isAlive) return;
            guard.update(time, delta, this.player);

            if (guard.canSee(this.player)) {
                isSpotted = true;
                guard.alert();
                detectionSources.push('Guard');
            }

            if (guard.checkTakedownPossible(this.player)) {
                canDoTakedown = true;
                targetEnemy = guard;
            }
        });

        // Check cameras
        this.cameras_security.forEach(cam => {
            cam.update(time, delta);
            if (cam.canSee(this.player)) {
                isSpotted = true;
                cam.triggerAlert();
                detectionSources.push('Camera');
            }
        });

        // Check drones
        this.drones.forEach(drone => {
            drone.update(time, delta);
            if (drone.canSee(this.player)) {
                isSpotted = true;
                drone.triggerAlert();
                detectionSources.push('Drone');
            }
        });

        // Takedown prompt
        if (canDoTakedown && targetEnemy) {
            this.takedownPrompt.setVisible(true);
            this.takedownPrompt.setPosition(this.player.x, this.player.y - 60);
            this.player.canTakedown = true;
            this.player.nearbyEnemy = targetEnemy;
        } else {
            this.takedownPrompt.setVisible(false);
            this.player.canTakedown = false;
            this.player.nearbyEnemy = null;
        }

        // Laser update
        this.lasers.forEach(laser => {
            laser.toggleTimer += delta;
            if (laser.toggleTimer >= laser.toggleSpeed) {
                laser.toggleTimer = 0;
                laser.active = !laser.active;
                if (laser.active) {
                    this.soundManager.play('laser', 0.2);
                }
            }

            laser.graphics.clear();
            if (laser.active) {
                // Core beam
                laser.graphics.lineStyle(3, laser.color, 0.9);
                laser.graphics.lineBetween(laser.x, laser.y1, laser.x, laser.y2);

                // Glow
                laser.graphics.lineStyle(10, laser.color, 0.2);
                laser.graphics.lineBetween(laser.x, laser.y1, laser.x, laser.y2);

                // Outer glow
                laser.graphics.lineStyle(20, laser.color, 0.05);
                laser.graphics.lineBetween(laser.x, laser.y1, laser.x, laser.y2);

                // Collision check
                if (this.player.x > laser.x - 15 && this.player.x < laser.x + 15 &&
                    this.player.y > laser.y2 && this.player.y < laser.y1) {
                    isSpotted = true;
                    detectionSources.push('Laser');

                    // Damage player if touching laser
                    if (this.player.x > laser.x - 5 && this.player.x < laser.x + 5) {
                        this.player.takeDamage(1);
                    }
                }
            }
        });

        // Checkpoint activation
        this.checkpoints.forEach(cp => {
            if (!cp.activated) {
                const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, cp.x, cp.y);
                if (dist < 50) {
                    cp.activated = true;
                    this.player.setCheckpoint(cp.x, cp.y);
                    cp.light.setColor(0x00ffff);
                    cp.light.setIntensity(1.5);

                    // Visual feedback
                    this.cameras.main.flash(200, 0, 255, 255, true);
                }
            }
        });

        // Detection meter
        if (isSpotted) {
            const detectionRate = detectionSources.length * 30; // Faster with more sources
            this.detectionMeter = Math.min(this.maxDetection, this.detectionMeter + detectionRate * (delta / 1000));
            this.player.isHidden = false;

            if (this.detectionMeter > 30 && !this.alertSoundPlayed) {
                this.soundManager.play('alert', 0.5);
                this.alertSoundPlayed = true;
            }
        } else {
            this.detectionMeter = Math.max(0, this.detectionMeter - 20 * (delta / 1000));
            this.player.isHidden = true;
            this.alertSoundPlayed = false;
        }

        // Update UI
        this.updateUI();

        // Game over if fully detected
        if (this.detectionMeter >= this.maxDetection) {
            this.triggerGameOver();
        }
    }

    updateUI() {
        // Detection bar
        this.detectionBar.clear();

        const barWidth = 200;
        const barHeight = 8;
        const barX = 540;
        const barY = 60;

        // Background
        this.detectionBar.fillStyle(0x222222, 0.8);
        this.detectionBar.fillRect(barX, barY, barWidth, barHeight);

        // Fill
        const fillPercent = this.detectionMeter / this.maxDetection;
        let fillColor = 0x00ff00;
        if (fillPercent > 0.3) fillColor = 0xffff00;
        if (fillPercent > 0.6) fillColor = 0xff8800;
        if (fillPercent > 0.85) fillColor = 0xff0000;

        this.detectionBar.fillStyle(fillColor, 1);
        this.detectionBar.fillRect(barX, barY, barWidth * fillPercent, barHeight);

        // Border
        this.detectionBar.lineStyle(1, 0x444444, 1);
        this.detectionBar.strokeRect(barX, barY, barWidth, barHeight);

        // Stamina bar
        this.staminaBar.clear();

        const stamBarY = barY + 15;
        const stamPercent = this.player.stamina / this.player.maxStamina;

        this.staminaBar.fillStyle(0x222222, 0.8);
        this.staminaBar.fillRect(barX, stamBarY, barWidth, barHeight - 2);

        this.staminaBar.fillStyle(0x00aaff, 1);
        this.staminaBar.fillRect(barX, stamBarY, barWidth * stamPercent, barHeight - 2);

        // Update HTML UI
        if (window.updateStatus) {
            window.updateStatus(this.detectionMeter < 30);
        }

        if (window.updateHealth) {
            window.updateHealth(this.player.health);
        }

        if (window.updateDashCooldown) {
            window.updateDashCooldown(this.player.canDash, stamPercent);
        }

        if (window.updateTakedownAvailable) {
            window.updateTakedownAvailable(this.player.canTakedown);
        }

        // In-game dash indicator
        if (this.player.canDash) {
            this.dashIndicator.setAlpha(1);
        } else {
            this.dashIndicator.setAlpha(0.3);
        }
    }

    triggerGameOver() {
        this.isGameOver = true;
        this.soundManager.play('detected', 0.7);
        this.cameras.main.shake(500, 0.02);
        this.cameras.main.fade(1000, 50, 0, 0);

        this.time.delayedCall(1000, () => {
            if (window.showGameOver) window.showGameOver();
        });
    }
}
