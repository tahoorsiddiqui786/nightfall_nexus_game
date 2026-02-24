export default class Camera extends Phaser.GameObjects.Container {
    constructor(scene, x, y, options = {}) {
        super(scene, x, y);
        scene.add.existing(this);

        // Camera properties
        this.rotationSpeed = options.rotationSpeed || 0.5;
        this.rotationRange = options.rotationRange || Math.PI / 2;
        this.visionRange = options.visionRange || 300;
        this.startAngle = options.startAngle || -Math.PI / 4;
        this.currentAngle = this.startAngle;
        this.rotationDirection = 1;
        this.isActive = true;
        this.alertLevel = 0;

        // Camera body (visual)
        this.cameraBody = scene.add.graphics();
        this.cameraBody.fillStyle(0x444466, 1);
        this.cameraBody.fillRect(-15, -10, 30, 20);
        this.cameraBody.fillStyle(0x222233, 1);
        this.cameraBody.fillCircle(0, 0, 8);
        this.add(this.cameraBody);

        // LED indicator
        this.led = scene.add.graphics();
        this.updateLED();
        this.add(this.led);

        // Vision cone
        this.visionCone = new Phaser.Geom.Triangle();
        this.visionGraphics = scene.add.graphics();
        this.visionGraphics.setDepth(5);

        // Light for the camera
        this.cameraLight = scene.lights.addLight(x, y, 400)
            .setColor(0x00ff00)
            .setIntensity(1.5);

        this.setDepth(15);
    }

    updateLED() {
        this.led.clear();
        let color = 0x00ff00; // Green - normal
        if (this.alertLevel === 1) color = 0xffff00; // Yellow - suspicious
        if (this.alertLevel === 2) color = 0xff0000; // Red - alert

        this.led.fillStyle(color, 1);
        this.led.fillCircle(0, -15, 4);
    }

    update(time, delta) {
        if (!this.isActive) return;

        // Rotate camera
        this.currentAngle += this.rotationSpeed * this.rotationDirection * (delta / 1000);

        if (this.currentAngle >= this.startAngle + this.rotationRange) {
            this.rotationDirection = -1;
        } else if (this.currentAngle <= this.startAngle) {
            this.rotationDirection = 1;
        }

        // Update vision cone
        const tipX = this.x;
        const tipY = this.y;
        const coneAngle = Math.PI / 6; // 30 degree cone

        const angle1 = this.currentAngle - coneAngle / 2;
        const angle2 = this.currentAngle + coneAngle / 2;

        const x2 = tipX + Math.cos(angle1) * this.visionRange;
        const y2 = tipY + Math.sin(angle1) * this.visionRange;
        const x3 = tipX + Math.cos(angle2) * this.visionRange;
        const y3 = tipY + Math.sin(angle2) * this.visionRange;

        this.visionCone.setTo(tipX, tipY, x2, y2, x3, y3);

        // Draw vision cone
        this.visionGraphics.clear();
        let coneColor = 0x00ff00;
        let alpha = 0.15;

        if (this.alertLevel === 1) {
            coneColor = 0xffff00;
            alpha = 0.25;
        } else if (this.alertLevel === 2) {
            coneColor = 0xff0000;
            alpha = 0.35;
        }

        this.visionGraphics.fillStyle(coneColor, alpha);
        this.visionGraphics.fillTriangleShape(this.visionCone);
        this.visionGraphics.lineStyle(1, coneColor, 0.5);
        this.visionGraphics.strokeTriangleShape(this.visionCone);

        // Update light position
        const lightDist = this.visionRange * 0.5;
        this.cameraLight.x = this.x + Math.cos(this.currentAngle) * lightDist;
        this.cameraLight.y = this.y + Math.sin(this.currentAngle) * lightDist;
        this.cameraLight.setColor(coneColor);
    }

    canSee(target) {
        if (!this.isActive) return false;

        const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
        if (dist > this.visionRange) return false;

        // Crouching reduces detection
        if (target.isCrouching && dist > this.visionRange * 0.3) {
            return false;
        }

        return Phaser.Geom.Triangle.Contains(this.visionCone, target.x, target.y);
    }

    triggerAlert() {
        this.alertLevel = 2;
        this.updateLED();

        // Flash effect
        this.scene.cameras.main.flash(200, 255, 0, 0, true);
    }

    disable() {
        this.isActive = false;
        this.visionGraphics.clear();
        this.cameraLight.setIntensity(0);
        this.led.clear();
        this.led.fillStyle(0x333333, 1);
        this.led.fillCircle(0, -15, 4);
    }
}
