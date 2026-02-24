export default class Guard extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, options = {}) {
        super(scene, x, y, 'guard');
        scene.add.existing(this);
        scene.physics.add.existing(this);

        // Physics
        this.setCollideWorldBounds(true);
        this.setSize(50, 100);
        this.setOffset(80, 30);
        this.setScale(0.35);
        // Removed Light2D pipeline - causes box rendering with transparent PNGs
        this.setDepth(10);

        // Patrol properties
        this.startX = x;
        this.patrolDistance = options.patrolDistance || 250;
        this.direction = 1;
        this.walkSpeed = options.speed || 60;
        this.isTarget = options.isTarget || false;
        this.isAlive = true;

        // Vision properties
        this.visionRange = options.visionRange || 280;
        this.visionAngle = Phaser.Math.DegToRad(60);
        this.visionCone = new Phaser.Geom.Triangle();

        // Vision cone graphics
        this.visionGraphics = scene.add.graphics();
        this.visionGraphics.setDepth(5);

        // Flashlight
        this.flashlight = scene.lights.addLight(x, y, 350).setColor(0xffaa44).setIntensity(2.5);

        // Alert state
        this.alertLevel = 0; // 0 = calm, 1 = suspicious, 2 = alerted
        this.alertTimer = 0;

        // Target indicator
        if (this.isTarget) {
            this.targetMarker = scene.add.text(x, y - 80, '★ TARGET', {
                fontSize: '16px',
                fill: '#ff0055',
                fontFamily: 'Orbitron'
            }).setOrigin(0.5);
            this.targetMarker.setDepth(20);
        }
    }

    update(time, delta, player) {
        if (!this.isAlive) return;

        // Patrolling
        if (this.alertLevel < 2) {
            if (this.x >= this.startX + this.patrolDistance) {
                this.direction = -1;
                this.setFlipX(true);
            } else if (this.x <= this.startX) {
                this.direction = 1;
                this.setFlipX(false);
            }
            this.setVelocityX(this.walkSpeed * this.direction);
        } else {
            // Chase player
            if (player && player.x < this.x) {
                this.setVelocityX(-this.walkSpeed * 2);
                this.setFlipX(true);
            } else if (player) {
                this.setVelocityX(this.walkSpeed * 2);
                this.setFlipX(false);
            }
        }

        // Update vision cone
        this.updateVisionCone();

        // Update flashlight
        const facingOffset = this.direction === 1 ? 50 : -50;
        this.flashlight.x = this.x + facingOffset;
        this.flashlight.y = this.y - 30;

        // Update target marker
        if (this.targetMarker) {
            this.targetMarker.setPosition(this.x, this.y - 80);
        }

        // Alert decay
        if (this.alertLevel > 0 && this.alertTimer > 0) {
            this.alertTimer -= delta;
            if (this.alertTimer <= 0) {
                this.alertLevel = Math.max(0, this.alertLevel - 1);
                this.alertTimer = 3000;
            }
        }
    }

    updateVisionCone() {
        const facingAngle = this.direction === 1 ? 0 : Math.PI;

        const tipX = this.x;
        const tipY = this.y - 30;

        const angle1 = facingAngle - this.visionAngle / 2;
        const angle2 = facingAngle + this.visionAngle / 2;

        const x2 = tipX + Math.cos(angle1) * this.visionRange;
        const y2 = tipY + Math.sin(angle1) * this.visionRange;
        const x3 = tipX + Math.cos(angle2) * this.visionRange;
        const y3 = tipY + Math.sin(angle2) * this.visionRange;

        this.visionCone.setTo(tipX, tipY, x2, y2, x3, y3);

        // Draw cone
        this.visionGraphics.clear();

        let coneColor = 0xffff00;
        let coneAlpha = 0.15;

        if (this.alertLevel === 1) {
            coneColor = 0xff8800;
            coneAlpha = 0.25;
        } else if (this.alertLevel === 2) {
            coneColor = 0xff0000;
            coneAlpha = 0.35;
        }

        this.visionGraphics.fillStyle(coneColor, coneAlpha);
        this.visionGraphics.fillTriangleShape(this.visionCone);

        // Outline
        this.visionGraphics.lineStyle(1, coneColor, 0.5);
        this.visionGraphics.strokeTriangleShape(this.visionCone);
    }

    canSee(target) {
        if (!this.isAlive) return false;

        const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
        if (dist > this.visionRange) return false;

        // If player is crouching, reduce effective detection
        if (target.isCrouching && dist > this.visionRange * 0.4) {
            return false;
        }

        return Phaser.Geom.Triangle.Contains(this.visionCone, target.x, target.y);
    }

    alert() {
        this.alertLevel = 2;
        this.alertTimer = 5000;
        this.flashlight.setColor(0xff0000);
    }

    eliminate() {
        this.isAlive = false;
        this.setVelocity(0, 0);
        this.setTint(0x333333);
        this.visionGraphics.clear();
        this.flashlight.setIntensity(0);

        if (this.targetMarker) {
            this.targetMarker.destroy();
        }

        // Fade out
        this.scene.tweens.add({
            targets: this,
            alpha: 0,
            duration: 1000,
            onComplete: () => {
                this.destroy();
            }
        });

        // Check win condition
        if (this.isTarget) {
            this.scene.time.delayedCall(1500, () => {
                if (window.showWinScreen) window.showWinScreen();
            });
        }
    }

    checkTakedownPossible(player) {
        if (!this.isAlive) return false;

        const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);

        // Increased distance for easier takedowns
        if (dist > 100) return false;

        // Check if player is behind the guard (opposite direction guard is facing)
        // direction 1 = facing right, so behind means player.x < this.x
        // direction -1 = facing left, so behind means player.x > this.x
        const isBehind = (this.direction === 1 && player.x < this.x - 10) ||
            (this.direction === -1 && player.x > this.x + 10);

        // Or player is above (drop assassin style)
        const isAbove = player.y < this.y - 40 && Math.abs(player.x - this.x) < 60;

        // Or very close and guard hasn't seen player (sneak attack)
        const isSneakAttack = dist < 50 && !this.alertLevel;

        return isBehind || isAbove || isSneakAttack;
    }
}
