export default class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'player');
        scene.add.existing(this);
        scene.physics.add.existing(this);

        // Physics setup - smaller size, proper hitbox
        this.setCollideWorldBounds(true);
        this.setScale(0.12);  // Slightly smaller anime sprite

        // Set hitbox to match visible sprite (after scaling)
        // Original image is ~1024x1024, scaled to 0.15 = ~154px
        this.body.setSize(300, 600);  // Hitbox size in original pixels
        this.body.setOffset(350, 200);  // Center the hitbox on the character

        this.setDepth(10);

        // Properties
        this.speed = 250;
        this.jumpForce = -550;
        this.isCrouching = false;
        this.isHidden = true;
        this.canTakedown = false;
        this.nearbyEnemy = null;

        // Advanced abilities
        this.canDash = true;
        this.dashCooldown = 1000; // ms
        this.dashSpeed = 600;
        this.isDashing = false;
        this.dashDuration = 150;

        this.isWallSliding = false;
        this.canWallJump = false;
        this.wallDirection = 0;

        this.isClimbing = false;
        this.climbSpeed = 150;

        // Resources
        this.health = 100;
        this.stamina = 100;
        this.maxStamina = 100;
        this.staminaRegen = 20; // per second

        // Checkpoints
        this.lastCheckpoint = { x, y };

        // Input keys
        this.cursors = scene.input.keyboard.createCursorKeys();
        this.keyW = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.keyA = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.keyS = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
        this.keyD = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
        this.keySpace = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.keyShift = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
        this.keyE = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

        // Shadow trail particles
        this.shadowTrail = scene.add.particles(0, 0, 'particle', {
            follow: this,
            lifespan: 300,
            speed: { min: 5, max: 20 },
            scale: { start: 0.3, end: 0 },
            alpha: { start: 0.5, end: 0 },
            tint: 0x222266,
            quantity: 1,
            frequency: 100
        });
        this.shadowTrail.setDepth(9);

        // Dash particles
        this.dashParticles = scene.add.particles(0, 0, 'particle', {
            follow: this,
            lifespan: 150,
            speed: { min: 50, max: 100 },
            scale: { start: 0.4, end: 0 },
            alpha: { start: 0.8, end: 0 },
            tint: 0x00ffff,
            quantity: 3,
            frequency: 20,
            emitting: false
        });
        this.dashParticles.setDepth(9);

        // Player light (very faint)
        this.playerLight = scene.lights.addLight(x, y, 80)
            .setColor(0xff0000)
            .setIntensity(0.5);

        // Reference to sound manager (will be set by scene)
        this.soundManager = null;
    }

    update(delta) {
        const { left, right, up, down } = this.cursors;
        const w = this.keyW;
        const a = this.keyA;
        const s = this.keyS;
        const d = this.keyD;

        // Stamina regeneration
        if (!this.isDashing && !this.isClimbing) {
            this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegen * (delta / 1000));
        }

        // Dashing
        if (Phaser.Input.Keyboard.JustDown(this.keyShift) && this.canDash && this.stamina >= 25) {
            this.performDash();
        }

        if (this.isDashing) {
            return; // Skip other movement during dash
        }

        // Wall sliding detection
        this.checkWallSlide();

        // Crouch / Hide
        if ((down.isDown || s.isDown) && this.body.blocked.down && !this.isWallSliding) {
            if (!this.isCrouching) {
                this.isCrouching = true;
                this.setScale(0.12, 0.08);  // Squish vertically when crouching
                this.body.setSize(300, 300);  // Shorter hitbox
                this.body.setOffset(350, 400);
            }
            this.setVelocityX(0);
        } else {
            if (this.isCrouching) {
                this.isCrouching = false;
                this.setScale(0.12, 0.12);  // Normal scale
                this.body.setSize(300, 600);  // Normal hitbox
                this.body.setOffset(350, 200);
            }

            // Horizontal Movement
            if (left.isDown || a.isDown) {
                this.setVelocityX(-this.speed);
                this.setFlipX(true);
                this.wallDirection = -1;
            } else if (right.isDown || d.isDown) {
                this.setVelocityX(this.speed);
                this.setFlipX(false);
                this.wallDirection = 1;
            } else {
                if (!this.isWallSliding) {
                    this.setVelocityX(0);
                }
            }
        }

        // Wall climbing
        if (this.isWallSliding && (up.isDown || w.isDown) && this.stamina >= 10) {
            this.isClimbing = true;
            this.setVelocityY(-this.climbSpeed);
            this.stamina -= 15 * (delta / 1000);
            if (this.soundManager) this.soundManager.play('wallClimb', 0.3);
        } else {
            this.isClimbing = false;
        }

        // Jump / Wall Jump
        if (Phaser.Input.Keyboard.JustDown(up) || Phaser.Input.Keyboard.JustDown(w)) {
            if (this.body.blocked.down && !this.isCrouching) {
                this.setVelocityY(this.jumpForce);
                if (this.soundManager) this.soundManager.play('jump', 0.5);
            } else if (this.canWallJump && this.isWallSliding) {
                // Wall jump
                this.setVelocityY(this.jumpForce * 0.9);
                this.setVelocityX(-this.wallDirection * 300);
                this.isWallSliding = false;
                this.canWallJump = false;
                if (this.soundManager) this.soundManager.play('jump', 0.6);
            }
        }

        // Takedown
        if (Phaser.Input.Keyboard.JustDown(this.keySpace) && this.canTakedown && this.nearbyEnemy) {
            this.performTakedown();
        }

        // Update player light
        this.playerLight.x = this.x;
        this.playerLight.y = this.y;
        this.playerLight.setIntensity(this.isCrouching ? 0.2 : 0.5);
    }

    checkWallSlide() {
        const touchingWall = this.body.blocked.left || this.body.blocked.right;
        const inAir = !this.body.blocked.down;

        if (touchingWall && inAir && !this.isDashing) {
            this.isWallSliding = true;
            this.canWallJump = true;

            // Slow fall while wall sliding
            if (this.body.velocity.y > 50) {
                this.setVelocityY(50);
            }

            this.wallDirection = this.body.blocked.left ? -1 : 1;
        } else {
            this.isWallSliding = false;
            if (this.body.blocked.down) {
                this.canWallJump = false;
            }
        }
    }

    performDash() {
        if (!this.canDash || this.stamina < 25) return;

        this.isDashing = true;
        this.canDash = false;
        this.stamina -= 25;

        // Dash direction
        const direction = this.flipX ? -1 : 1;
        this.setVelocityX(this.dashSpeed * direction);
        this.setVelocityY(0);
        this.body.setAllowGravity(false);

        // Visual effects
        this.setAlpha(0.6);
        this.dashParticles.emitting = true;
        if (this.soundManager) this.soundManager.play('dash', 0.4);

        // End dash
        this.scene.time.delayedCall(this.dashDuration, () => {
            this.isDashing = false;
            this.body.setAllowGravity(true);
            this.setAlpha(1);
            this.dashParticles.emitting = false;
        });

        // Dash cooldown
        this.scene.time.delayedCall(this.dashCooldown, () => {
            this.canDash = true;
        });
    }

    performTakedown() {
        if (!this.nearbyEnemy) return;

        const enemy = this.nearbyEnemy;
        const scene = this.scene;

        // Particle burst on takedown
        scene.add.particles(enemy.x, enemy.y, 'particle', {
            speed: { min: 50, max: 150 },
            lifespan: 500,
            scale: { start: 0.5, end: 0 },
            tint: [0xff0000, 0x880000],
            quantity: 20,
            emitting: false
        }).explode();

        // Flash effect
        scene.cameras.main.flash(100, 255, 0, 0, true);

        // Sound
        if (this.soundManager) this.soundManager.play('takedown', 0.6);

        // Remove enemy
        enemy.eliminate();
        this.canTakedown = false;
        this.nearbyEnemy = null;
    }

    takeDamage(amount) {
        this.health -= amount;

        // Flash red
        this.setTint(0xff0000);
        this.scene.time.delayedCall(100, () => {
            this.clearTint();
        });

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        // Respawn at checkpoint
        this.health = 100;
        this.x = this.lastCheckpoint.x;
        this.y = this.lastCheckpoint.y;
        this.setVelocity(0, 0);

        // Death effect
        this.scene.cameras.main.shake(300, 0.02);
        this.scene.cameras.main.flash(500, 0, 0, 0);
    }

    setCheckpoint(x, y) {
        this.lastCheckpoint = { x, y };
        if (this.soundManager) this.soundManager.play('checkpoint', 0.5);
    }
}
