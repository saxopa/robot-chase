// ============================================
// V7 - COMBAT (tir, recharge, switch arme, projectiles)
// Agent "bullets": vitesse projectiles + conflit switch arme
// (le switch remet le chargeur plein à chaque appel -> exploit).
// ============================================

// --- FX explosion lance-roquettes : géométries/matériaux créés UNE fois ---
// (perf : on réutilise, on ne recrée jamais en boucle ; pas de PointLight)
const RFX_DAMAGE_RADIUS = 12;          // doit rester aligné sur le `dist < 12`
const RFX_DURATION = 0.55;             // secondes
const RFX_SHARD_COUNT = 8;

// Sphère de flash (unitaire, on scale dynamiquement)
const RFX_CORE_GEO = new THREE.SphereGeometry(1, 16, 12);
// Anneau de souffle (sphère wireframe unitaire)
const RFX_BLAST_GEO = new THREE.SphereGeometry(1, 16, 10);
// Anneau de zone de dégâts au sol (rayon unitaire dans le plan XZ après rotation)
const RFX_RING_GEO = new THREE.RingGeometry(0.92, 1, 40);
// Petits éclats de désintégration
const RFX_SHARD_GEO = new THREE.TetrahedronGeometry(0.35);

const RFX_DISPOSABLES = [RFX_CORE_GEO, RFX_BLAST_GEO, RFX_RING_GEO, RFX_SHARD_GEO];

export const CombatMixin = {
    // Effet 3D d'explosion + désintégration + zone de dégâts au point d'impact.
    // Animation autonome via requestAnimationFrame ; nettoyage scene en fin.
    spawnRocketFx(point) {
        if (!this.scene || !point) return;

        const grp = new THREE.Group();
        grp.position.copy(point);

        // Coeur lumineux additif
        const coreMat = new THREE.MeshBasicMaterial({
            color: 0xffcc44, transparent: true, opacity: 1,
            blending: THREE.AdditiveBlending, depthWrite: false
        });
        const core = new THREE.Mesh(RFX_CORE_GEO, coreMat);
        grp.add(core);

        // Onde de souffle (wireframe) s'étendant jusqu'au rayon de dégâts
        const blastMat = new THREE.MeshBasicMaterial({
            color: 0xff8800, transparent: true, opacity: 0.9,
            wireframe: true, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const blast = new THREE.Mesh(RFX_BLAST_GEO, blastMat);
        grp.add(blast);

        // Anneau de zone de dégâts au sol (pulse)
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xff5522, transparent: true, opacity: 0.8,
            side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const ring = new THREE.Mesh(RFX_RING_GEO, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = -point.y + 0.06; // posé au sol quel que soit l'impact
        ring.scale.setScalar(RFX_DAMAGE_RADIUS);
        grp.add(ring);

        // Éclats éjectés (désintégration)
        const shards = [];
        for (let i = 0; i < RFX_SHARD_COUNT; i++) {
            const sMat = new THREE.MeshBasicMaterial({
                color: 0xffaa33, transparent: true, opacity: 1,
                blending: THREE.AdditiveBlending, depthWrite: false
            });
            const s = new THREE.Mesh(RFX_SHARD_GEO, sMat);
            const dir = new THREE.Vector3(
                Math.random() - 0.5,
                Math.random() * 0.8 + 0.1,
                Math.random() - 0.5
            ).normalize().multiplyScalar(14 + Math.random() * 10);
            s.userData.vel = dir;
            shards.push(s);
            grp.add(s);
        }

        this.scene.add(grp);

        const scene = this.scene;
        const start = performance.now();

        const tick = () => {
            const t = (performance.now() - start) / 1000;
            const k = Math.min(t / RFX_DURATION, 1); // 0 -> 1

            // Coeur : grossit vite puis fade
            const coreScale = 0.6 + k * 5.5;
            core.scale.setScalar(coreScale);
            coreMat.opacity = Math.max(0, 1 - k * 1.3);

            // Souffle : s'étend jusqu'au rayon de dégâts, fade out
            blast.scale.setScalar(0.5 + k * RFX_DAMAGE_RADIUS);
            blastMat.opacity = Math.max(0, 0.9 * (1 - k));

            // Anneau de zone : léger pulse puis disparaît
            const pulse = 1 + Math.sin(k * Math.PI) * 0.06;
            ring.scale.setScalar(RFX_DAMAGE_RADIUS * pulse);
            ringMat.opacity = 0.8 * (1 - k * k);

            // Éclats : éjectés + gravité + fade
            const dt = 0.016;
            for (const s of shards) {
                s.position.addScaledVector(s.userData.vel, dt);
                s.userData.vel.y -= 32 * dt;
                s.rotation.x += 0.3;
                s.rotation.y += 0.25;
                s.material.opacity = Math.max(0, 1 - k * 1.15);
            }

            if (k < 1) {
                requestAnimationFrame(tick);
            } else {
                scene.remove(grp);
                // Libère uniquement les matériaux par-instance (géométries partagées conservées)
                coreMat.dispose();
                blastMat.dispose();
                ringMat.dispose();
                for (const s of shards) s.material.dispose();
            }
        };
        requestAnimationFrame(tick);
    },

    switchWeapon(weaponKey) {
        if (!this.WEAPONS[weaponKey].unlocked) {
            if (this.energy >= this.WEAPONS[weaponKey].cost) {
                this.energy -= this.WEAPONS[weaponKey].cost;
                this.WEAPONS[weaponKey].unlocked = true;
                this.showAnnouncement(this.WEAPONS[weaponKey].name, 'DÉBLOQUÉ!', '#00ff00');
            } else return;
        }

        if (this.currentWeapon === weaponKey) return;

        // Store paresseux des munitions par arme : chaque arme garde son
        // propre chargeur entre les switchs (corrige l'exploit recharge gratuite).
        this.ammoByWeapon ||= {};

        // Sauvegarde l'ammo de l'arme quittée AVANT de changer.
        if (this.currentWeapon != null) {
            this.ammoByWeapon[this.currentWeapon] = this.ammo;
        }

        // Si la recharge de l'arme quittée était en cours, on l'annule :
        // elle reprendra (via shoot/startReload) quand on reviendra dessus.
        this.isReloading = false;
        this.reloadTimer = 0;
        document.getElementById('crosshair').classList.remove('reloading');

        this.currentWeapon = weaponKey;

        // Première sélection de cette arme -> chargeur plein une seule fois.
        if (this.ammoByWeapon[weaponKey] == null) {
            this.ammoByWeapon[weaponKey] = this.WEAPONS[weaponKey].magSize;
        }
        this.ammo = this.ammoByWeapon[weaponKey];

        document.getElementById('crosshair').className = weaponKey;
        this.updateWeaponUI();

        const switchEl = document.getElementById('weapon-switch');
        switchEl.textContent = this.WEAPONS[weaponKey].icon + ' ' + this.WEAPONS[weaponKey].name;
        switchEl.classList.add('visible');
        setTimeout(() => switchEl.classList.remove('visible'), 1100);

        // V9: ré-applique le zoom/lunette si on changeait d'arme en visant
        if (this.isAiming && this.setAim) this.setAim(true);
        else if (this.refreshSniperScope) this.refreshSniperScope();
    },

    shoot() {
        if (this.isReloading || this.ammo <= 0) {
            if (this.ammo <= 0 && !this.isReloading) this.startReload();
            return;
        }

        const now = performance.now();
        if (now - this.lastShotTime < this.WEAPONS[this.currentWeapon].fireRate) return;
        this.lastShotTime = now;

        // V11: retour haptique manette (pattern par arme) — impl. dans controls.js
        if (this.fireFeedback) this.fireFeedback(this.currentWeapon);

        this.ammo--;
        this.ammoByWeapon ||= {};
        this.ammoByWeapon[this.currentWeapon] = this.ammo;
        this.shotsFired++;
        this.playerHead.rotation.x += 0.025;

        const weapon = this.WEAPONS[this.currentWeapon];

        for (let p = 0; p < weapon.pellets; p++) {
            const spread = new THREE.Vector2(
                (Math.random() - 0.5) * weapon.spread,
                (Math.random() - 0.5) * weapon.spread
            );

            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(spread, this.camera);
            const hits = raycaster.intersectObjects(this.enemies);

            if (hits.length > 0) {
                const hit = hits[0].object;
                this.shotsHit++;
                hit.userData.health -= weapon.damage * (this.activePowerups.damage ? 2.2 : 1);

                document.getElementById('crosshair').classList.add('hit');
                setTimeout(() => document.getElementById('crosshair').classList.remove('hit'), 70);

                const orig = hit.material.emissive.getHex();
                hit.material.emissive.setHex(0xffffff);
                setTimeout(() => hit.material.emissive.setHex(orig), 45);

                this.createExplosion(hits[0].point, 5, '#ffff00');

                if (weapon.explosive) {
                    this.createExplosion(hits[0].point, 25, '#ff8800');
                    this.spawnRocketFx(hits[0].point);
                    this.enemies.forEach(e => {
                        const dist = e.position.distanceTo(hits[0].point);
                        if (dist < 12 && e !== hit) {
                            e.userData.health -= weapon.damage * 0.6;
                            if (e.userData.health <= 0) {
                                this.scene.remove(e);
                                this.enemies = this.enemies.filter(en => en !== e);
                                this.onEnemyKilled(e);
                            }
                        }
                    });
                }

                if (hit.userData.health <= 0) {
                    this.scene.remove(hit);
                    this.enemies = this.enemies.filter(e => e !== hit);
                    this.onEnemyKilled(hit);
                }
            }
        }

        this.updateWeaponUI();
        if (this.ammo <= 0) this.startReload();
    },

    startReload() {
        if (this.isReloading || this.ammo >= this.WEAPONS[this.currentWeapon].magSize) return;
        this.isReloading = true;
        this.reloadTimer = this.WEAPONS[this.currentWeapon].reloadTime;
        document.getElementById('crosshair').classList.add('reloading');
    },

    finishReload() {
        this.ammo = this.WEAPONS[this.currentWeapon].magSize;
        this.ammoByWeapon ||= {};
        this.ammoByWeapon[this.currentWeapon] = this.ammo;
        this.isReloading = false;
        this.reloadTimer = 0;
        document.getElementById('crosshair').classList.remove('reloading');
        this.updateWeaponUI();
    },

    updateProjectiles(delta) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];
            // Vitesse depuis la conf du projectile si l'arme source en fournit
            // une (projSpeed), sinon retombe sur userData.speed (ex: ennemis).
            const confSpeed = proj.userData.weaponKey && this.WEAPONS[proj.userData.weaponKey]
                ? this.WEAPONS[proj.userData.weaponKey].projSpeed
                : undefined;
            const speed = confSpeed ?? proj.userData.speed ?? 38;
            proj.position.add(proj.userData.direction.clone().multiplyScalar(speed * delta));
            proj.userData.lifetime -= delta;

            const dist = proj.position.distanceTo(this.playerBody.position);
            if (dist < 2.2) {
                this.takeDamage(proj.userData.damage);
                this.createExplosion(proj.position, 10, '#ff0088');
                this.scene.remove(proj);
                this.projectiles.splice(i, 1);
                continue;
            }

            if (proj.userData.lifetime <= 0 || this.isInsideBuilding(proj.position.x, proj.position.z, 0.6)) {
                this.scene.remove(proj);
                this.projectiles.splice(i, 1);
            }
        }
    }
};
