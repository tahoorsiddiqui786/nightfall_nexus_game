export default class Drone extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, options = {}) {
        super(scene, x, y, 'guard'); // Reusing guard texture, will be tinted
        scene.add.existing(this);
        scene.physics.add.existing(this);

        // Visual setup
        this.setTint(0x0088ff);
        this.setScale(0.2);
        this.setPipeline('Light2D');
        this.setDepth(15);

        // No gravity for drones
        this.body.setAllowGravity(false);
        this.setCollideWorldBounds(true);

        // Patrol properties
        this.startX = x;
        this.startY = y;
        this.patrolType = options.patrolType || 'horizontal'; // 'horizontal', 'vertical', 'circular'
        this.patrolDistance = options.patrolDistance || 300;
        this.speed = options.speed || 100;
        this.direction = 1;
        this.angle = 0;
        this.isActive = true;
        this.alertLevel = 0;

        // Vision
        this.visionRange = 200;
        this.visionGraphics = scene.add.graphics();
        this.visionGraphics.setDepth(4);

        // Spotlight
        this.spotlight = scene.lights.addLight(x, y, 250)
            .setColor(0x0088ff)
            .setIntensity(2);

        // Hover animation
        scene.tweens.add({
            targets: this,
            y: y - 10,
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Propeller effect (particles)
        this.propellerParticles = scene.add.particles(x, y, 'particle', {
            speed: { min: 20, max: 50 },
            lifespan: 200,
            scale: { start: 0.1, end: 0 },
            quantity: 1,
            frequency: 50,
            angle: { min: 80, max: 100 },
            tint: 0x0088ff,
            alpha: { start: 0.5, end: 0 }
        });
        this.propellerParticles.setDepth(14);
    }

    update(time, delta) {
        if (!this.isActive) return;

        // Patrol movement
        switch (this.patrolType) {
            case 'horizontal':
                if (this.x >= this.startX + this.patrolDistance) {
                    this.direction = -1;
                } else if (this.x <= this.startX - this.patrolDistance) {
                    this.direction = 1;
                }
                this.setVelocityX(this.speed * this.direction);
                this.setVelocityY(0);
                break;

            case 'vertical':
                if (this.y >= this.startY + this.patrolDistance) {
                    this.direction = -1;
                } else if (this.y <= this.startY - this.patrolDistance) {
                    this.direction = 1;
                }
                this.setVelocityY(this.speed * this.direction);
                this.setVelocityX(0);
                break;

            case 'circular':
                this.angle += this.speed * 0.001 * (delta / 16);
                const targetX = this.startX + Math.cos(this.angle) * this.patrolDistance;
                const targetY = this.startY + Math.sin(this.angle) * this.patrolDistance * 0.5;
                this.setVelocity(
                    (targetX - this.x) * 2,
                    (targetY - this.y) * 2
                );
                break;
        }

        // Update spotlight
        this.spotlight.x = this.x;
        this.spotlight.y = this.y + 100;

        // Update propeller particles
        this.propellerParticles.setPosition(this.x, this.y + 10);

        // Draw detection radius
        this.visionGraphics.clear();
        let color = 0x0088ff;
        let alpha = 0.1;

        if (this.alertLevel === 1) {
            color = 0xffff00;
            alpha = 0.2;
        } else if (this.alertLevel === 2) {
            color = 0xff0000;
            alpha = 0.3;
        }

        this.visionGraphics.fillStyle(color, alpha);
        this.visionGraphics.fillCircle(this.x, this.y, this.visionRange);
        this.visionGraphics.lineStyle(1, color, 0.4);
        this.visionGraphics.strokeCircle(this.x, this.y, this.visionRange);

        // Searchlight beam
        this.visionGraphics.fillStyle(color, 0.15);
        this.visionGraphics.beginPath();
        this.visionGraphics.moveTo(this.x, this.y);
        this.visionGraphics.lineTo(this.x - 50, this.y + 200);
        this.visionGraphics.lineTo(this.x + 50, this.y + 200);
        this.visionGraphics.closePath();
        this.visionGraphics.fillPath();
    }

    canSee(target) {
        if (!this.isActive) return false;

        const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);

        // Direct radius check
        if (dist <= this.visionRange) {
            // Crouching helps but less effective against drones
            if (target.isCrouching && dist > this.visionRange * 0.5) {
                return false;
            }
            return true;
        }

        // Searchlight beam check (below drone)
        if (target.y > this.y && target.y < this.y + 200) {
            const beamWidth = 50 + (target.y - this.y) * 0.3;
            if (Math.abs(target.x - this.x) < beamWidth) {
                return true;
            }
        }

        return false;
    }

    triggerAlert() {
        this.alertLevel = 2;
        this.spotlight.setColor(0xff0000);
        this.setTint(0xff0000);
    }

    destroy() {
        this.visionGraphics.destroy();
        this.propellerParticles.destroy();
        this.spotlight.setIntensity(0);
        super.destroy();
    }
}
