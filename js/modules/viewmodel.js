// ============================================
// V11 - VIEWMODEL (arme visible à l'écran, simpliste)
// FPS viewmodel : primitives Three.js r128 (THREE global, pas d'import)
// Contrat : setupViewmodel(), updateViewmodel(delta, paused)
// ============================================

// Position de repos du groupe d'armes devant la caméra (bas-droite)
const VM_REST_POS = { x: 0.45, y: -0.35, z: -0.9 };
// Inclinaison légère du groupe
const VM_REST_ROT = { x: 0.05, y: -0.12, z: 0.04 };

// Paramètres d'animation
const BOB_AMP_X = 0.012;   // amplitude horizontale du bob de marche
const BOB_AMP_Y = 0.018;   // amplitude verticale du bob de marche
const BOB_SPEED = 0.011;   // vitesse du bob (multiplie performance.now())
const RECOIL_KICK = 0.10;  // recul max sur Z (vers le joueur)
const RECOIL_RISE = 0.04;  // remontée verticale au tir
const RECOIL_RECOVER = 8;  // vitesse de résorption du recul (lerp factor * delta)

// Construit une arme simpliste pour un type donné.
// Chaque arme = petit Object3D avec primitives, formes/couleurs distinctes.
function buildWeaponModel(type) {
    const grp = new THREE.Object3D();

    const mat = (color) => new THREE.MeshLambertMaterial({ color: color });

    if (type === 'pistol') {
        // Petit pistolet : corps court + poignée
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.26), mat(0x2a2a2e));
        body.position.set(0, 0, -0.05);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10), mat(0x404048));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.015, -0.2);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.08), mat(0x1c1c20));
        grip.position.set(0, -0.11, 0.04);
        grip.rotation.x = 0.18;
        grp.add(body, barrel, grip);
    } else if (type === 'smg') {
        // SMG compact : corps moyen + chargeur + canon court
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.42), mat(0x303036));
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 10), mat(0x4a4a52));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.01, -0.3);
        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.07), mat(0x222226));
        mag.position.set(0, -0.15, 0.02);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.07), mat(0x1c1c20));
        grip.position.set(0, -0.11, 0.16);
        grip.rotation.x = 0.22;
        grp.add(body, barrel, mag, grip);
    } else if (type === 'shotgun') {
        // Fusil à pompe : double tube court côte à côte
        const tubeA = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12), mat(0x5a3a22));
        tubeA.rotation.x = Math.PI / 2;
        tubeA.position.set(-0.035, 0.02, -0.18);
        const tubeB = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12), mat(0x4a3018));
        tubeB.rotation.x = Math.PI / 2;
        tubeB.position.set(0.035, -0.02, -0.18);
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.26), mat(0x3a2614));
        stock.position.set(0, -0.05, 0.18);
        const pump = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.12), mat(0x222226));
        pump.position.set(0, -0.05, -0.05);
        grp.add(tubeA, tubeB, stock, pump);
    } else if (type === 'rifle') {
        // Sniper : canon long et fin + lunette
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.55), mat(0x26301f));
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.55, 10), mat(0x3a3a3a));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.015, -0.45);
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.2, 12), mat(0x111114));
        scope.rotation.x = Math.PI / 2;
        scope.position.set(0, 0.09, -0.02);
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.22), mat(0x1f2818));
        stock.position.set(0, -0.05, 0.3);
        grp.add(body, barrel, scope, stock);
    } else if (type === 'launcher') {
        // Lance-roquettes : gros tube épais
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 16), mat(0x3d4a2a));
        tube.rotation.x = Math.PI / 2;
        tube.position.set(0, 0, -0.15);
        const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.1, 16), mat(0x2a3320));
        muzzle.rotation.x = Math.PI / 2;
        muzzle.position.set(0, 0, -0.48);
        const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.05), mat(0x111114));
        sight.position.set(0, 0.09, -0.1);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.07), mat(0x1c1c20));
        grip.position.set(0, -0.12, 0.05);
        grip.rotation.x = 0.2;
        grp.add(tube, muzzle, sight, grip);
    } else {
        // Fallback : cube générique
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.4), mat(0x808080));
        grp.add(box);
    }

    return grp;
}

export const ViewmodelMixin = {

    setupViewmodel() {
        if (!this.camera) return;

        const types = ['pistol', 'smg', 'shotgun', 'rifle', 'launcher'];

        const group = new THREE.Object3D();
        group.position.set(VM_REST_POS.x, VM_REST_POS.y, VM_REST_POS.z);
        group.rotation.set(VM_REST_ROT.x, VM_REST_ROT.y, VM_REST_ROT.z);

        const models = {};
        for (let i = 0; i < types.length; i++) {
            const t = types[i];
            const m = buildWeaponModel(t);
            m.visible = false;
            models[t] = m;
            group.add(m);
        }

        this.camera.add(group);

        this._vmGroup = group;
        this._vmModels = models;

        // État interne d'animation
        this._vmLastWeapon = null;
        this._vmLastShotTime = (typeof this.lastShotTime === 'number') ? this.lastShotTime : 0;
        this._vmRecoil = 0; // [0..1] intensité du recul courant

        // Sélectionne l'arme courante immédiatement
        this._vmSelectWeapon(this.currentWeapon);
    },

    // Affiche uniquement le modèle correspondant au type donné, masque les autres.
    _vmSelectWeapon(type) {
        if (!this._vmModels) return;
        for (const key in this._vmModels) {
            this._vmModels[key].visible = (key === type);
        }
        this._vmLastWeapon = type;
    },

    updateViewmodel(delta, paused) {
        if (!this.camera || !this._vmGroup) return;

        // Changement d'arme -> bascule la visibilité
        if (this.currentWeapon !== this._vmLastWeapon) {
            this._vmSelectWeapon(this.currentWeapon);
        }

        const group = this._vmGroup;

        // Masquage en visée sniper (on est dans la lunette)
        const aimingSniper = (this.isAiming === true && this.currentWeapon === 'rifle');
        group.visible = !aimingSniper;

        // En pause : fige l'animation mais garde le modèle visible
        if (paused) return;
        if (aimingSniper) return;

        const d = (typeof delta === 'number' && delta > 0) ? delta : 0.016;

        // --- Détection d'un nouveau tir -> déclenche le recul ---
        const shotTime = (typeof this.lastShotTime === 'number') ? this.lastShotTime : this._vmLastShotTime;
        if (shotTime !== this._vmLastShotTime) {
            this._vmLastShotTime = shotTime;
            this._vmRecoil = 1; // recul max, va se résorber
        }

        // Résorption progressive du recul (retour vers 0)
        if (this._vmRecoil > 0) {
            this._vmRecoil -= RECOIL_RECOVER * d;
            if (this._vmRecoil < 0) this._vmRecoil = 0;
        }

        // --- Bob de marche (si le joueur se déplace) ---
        const moving = !!(this.moveForward || this.moveBackward || this.moveLeft || this.moveRight);
        let bobX = 0;
        let bobY = 0;
        if (moving) {
            const t = performance.now() * BOB_SPEED;
            bobX = Math.cos(t) * BOB_AMP_X;
            bobY = Math.abs(Math.sin(t)) * BOB_AMP_Y;
        }

        // --- Composition de la position cible ---
        const recoilZ = this._vmRecoil * RECOIL_KICK;
        const recoilY = this._vmRecoil * RECOIL_RISE;

        const targetX = VM_REST_POS.x + bobX;
        const targetY = VM_REST_POS.y - bobY + recoilY;
        const targetZ = VM_REST_POS.z + recoilZ;

        // Lerp doux vers la position cible (mouvement fluide / retour de recul)
        const k = Math.min(1, 12 * d);
        group.position.x += (targetX - group.position.x) * k;
        group.position.y += (targetY - group.position.y) * k;
        group.position.z += (targetZ - group.position.z) * k;

        // Léger tangage au recul
        const targetRotX = VM_REST_ROT.x + this._vmRecoil * 0.12;
        group.rotation.x += (targetRotX - group.rotation.x) * k;
    }
};
