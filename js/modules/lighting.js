// ============================================
// V7 - LIGHTING
// Tunables centralisés dans LIGHTING (agent luminosité).
// ============================================

export const LIGHTING = {
    fogDensity: 0.0025,          // plus bas : on voit plus loin
    ambientMultiplier: 3.5,      // multiplie level.ambientLight (~3-4x)
    ambientColor: 0x8090a8,      // bleu-gris plus clair
    moonIntensity: 0.7,          // lune plus forte
    flashlightIntensity: 5.5,    // base, modulée dans animate()
    flashlightRange: 160,
    cityLightIntensity: 1.2
};

export const LightingMixin = {
    setupLighting() {
        const level = this.LEVELS[this.currentLevel];

        this.scene.add(new THREE.AmbientLight(LIGHTING.ambientColor, level.ambientLight * LIGHTING.ambientMultiplier));

        // Hemisphere light : débouche les ombres sans cramer (ciel bleu-gris / sol sombre)
        const hemiLight = new THREE.HemisphereLight(0x8090a8, 0x202028, 0.45);
        hemiLight.position.set(0, 80, 0);
        this.scene.add(hemiLight);

        const moonLight = new THREE.DirectionalLight(0x9aa5c8, LIGHTING.moonIntensity);
        moonLight.position.set(-50, 100, -50);
        moonLight.castShadow = true;
        this.scene.add(moonLight);

        this.flashlight = new THREE.SpotLight(0xffffee, LIGHTING.flashlightIntensity, LIGHTING.flashlightRange, Math.PI / 5, 0.2, 1);
        this.camera.add(this.flashlight);
        this.flashlight.position.set(0, 0, 0);
        const flashlightTarget = new THREE.Object3D();
        flashlightTarget.position.set(0, 0, -10);
        this.camera.add(flashlightTarget);
        this.flashlight.target = flashlightTarget;

        const colors = [0xff0000, 0x0000ff, 0xff00ff, 0x00ffff, 0xff8800, 0x00ff00];
        for (let i = 0; i < 12; i++) {
            const light = new THREE.PointLight(colors[i % colors.length], LIGHTING.cityLightIntensity, 55);
            const angle = (i / 12) * Math.PI * 2;
            light.position.set(
                Math.cos(angle) * level.mapSize * 0.35,
                14 + Math.random() * 18,
                Math.sin(angle) * level.mapSize * 0.35
            );
            this.scene.add(light);
        }
    }
};
