// ============================================
// V7 - ENEMIES (vagues, spawn, IA, boss)
// Agent "spawn lag": pooling géométrie/matériau,
// suppression PointLight par ennemi, spawn étalé sans burst.
// ============================================

// --- Caches module (1 seule partie par chargement: location.reload au restart) ---
const ENEMY_CONFIGS = {
    normal:  { size: 3.2, color: 0xff2200, health: 1.2, speed: 11, points: 100, damage: 10, canShoot: false },
    fast:    { size: 2.4, color: 0xff8800, health: 1,   speed: 20, points: 150, damage: 8,  canShoot: false },
    tank:    { size: 4.8, color: 0x880000, health: 5,   speed: 6.5, points: 450, damage: 22, canShoot: false },
    shooter: { size: 3.2, color: 0x8800ff, health: 2.5, speed: 8,  points: 280, damage: 5,  canShoot: true }
};

// Géométries partagées (clé = type pour la box car taille variable par type)
const _boxGeo = {};
const _eyeGeo = {};
for (const t in ENEMY_CONFIGS) {
    const s = ENEMY_CONFIGS[t].size;
    _boxGeo[t] = new THREE.BoxGeometry(s, s, s);
    _eyeGeo[t] = new THREE.SphereGeometry(s * 0.12, 8, 8);
}

// Matériaux partagés par type. Emissive renforcé pour compenser la PointLight retirée.
const _bodyMat = {
    normal:  new THREE.MeshLambertMaterial({ color: 0xff2200, emissive: 0x661500 }),
    fast:    new THREE.MeshLambertMaterial({ color: 0xff8800, emissive: 0x663000 }),
    tank:    new THREE.MeshLambertMaterial({ color: 0x880000, emissive: 0x440000 }),
    shooter: new THREE.MeshLambertMaterial({ color: 0x8800ff, emissive: 0x440088 })
};
const _eyeMatNormal = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const _eyeMatShooter = new THREE.MeshBasicMaterial({ color: 0xff00ff });

const _cannonGeo = new THREE.CylinderGeometry(0.22, 0.35, 1.7, 8);
const _cannonMat = new THREE.MeshLambertMaterial({ color: 0x440066 });

// Boss (un seul par niveau, mais on cache quand même pour rester cohérent)
const _bossGeo = new THREE.BoxGeometry(10, 10, 10);
const _bossMat = new THREE.MeshLambertMaterial({ color: 0x660066, emissive: 0x550055 });
const _bossEyeGeo = new THREE.SphereGeometry(0.6, 8, 8);
const _bossEyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
const _bossCannonGeo = new THREE.CylinderGeometry(0.45, 0.7, 3.5, 8);
const _bossCannonMat = new THREE.MeshLambertMaterial({ color: 0x440044 });

// Projectiles ennemis (géo/mat partagés)
const _projGeo = new THREE.SphereGeometry(0.35, 8, 8);
const _projMatNormal = new THREE.MeshBasicMaterial({ color: 0xff0088 });
const _projMatBoss = new THREE.MeshBasicMaterial({ color: 0xff00ff });

// V10 - télégraphe de spawn (anneau au sol avant apparition)
const _tgGeo = new THREE.RingGeometry(2.6, 3.4, 24);
const _tgMat = new THREE.MeshBasicMaterial({ color: 0xff3333, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
const SPAWN_TELEGRAPH_MS = 600;

export const EnemiesMixin = {
    startWave() {
        const level = this.LEVELS[this.currentLevel];
        if (this.currentWave >= level.waves) {
            if (level.spawnBoss && !this.bossSpawned) this.spawnBoss();
            else this.checkLevelComplete();
            return;
        }

        this.waveInProgress = true;
        this.enemiesKilledThisWave = 0;
        this.enemiesToSpawn = level.enemiesPerWave[this.currentWave];

        const hasShooters = this.currentWave + 1 >= level.shooterWave;
        let subtitle = this.enemiesToSpawn + ' ennemis';
        if (hasShooters) subtitle += ' (TIREURS!)';

        this.showAnnouncement(`VAGUE ${this.currentWave + 1}`, subtitle, '#ff8800');
        document.getElementById('wave-display').textContent = `VAGUE ${this.currentWave + 1}/${level.waves}`;

        // Spawn étalé: 1 ennemi par tick court, sans burst -> pas de pic à l'ouverture.
        let spawned = 0;
        const interval = setInterval(() => {
            if (spawned < this.enemiesToSpawn && this.isLocked) {
                this.spawnEnemy();
                spawned++;
            }
            if (spawned >= this.enemiesToSpawn) clearInterval(interval);
        }, 220);
    },

    spawnEnemy() {
        const level = this.LEVELS[this.currentLevel];
        const hasShooters = this.currentWave + 1 >= level.shooterWave;

        let types;
        if (this.currentWave < 2) types = ['normal'];
        else if (this.currentWave < 4) types = hasShooters ? ['normal', 'normal', 'fast', 'shooter'] : ['normal', 'normal', 'fast'];
        else types = hasShooters ? ['normal', 'fast', 'fast', 'tank', 'shooter', 'shooter'] : ['normal', 'fast', 'tank'];

        const type = types[Math.floor(Math.random() * types.length)];
        const pos = this.findValidSpawnPosition(55, 100);

        // V10: télégraphe au sol pendant 600ms, PUIS l'ennemi apparaît
        const tg = new THREE.Mesh(_tgGeo, _tgMat.clone());
        tg.rotation.x = -Math.PI / 2;
        tg.position.set(pos.x, 0.12, pos.z);
        this.scene.add(tg);
        const start = performance.now();
        const pulse = () => {
            const t = (performance.now() - start) / SPAWN_TELEGRAPH_MS;
            if (t >= 1 || !tg.parent) { this.scene.remove(tg); return; }
            const s = 1 + Math.sin(t * Math.PI * 3) * 0.18;
            tg.scale.set(s, s, s);
            tg.material.opacity = 0.7 * (1 - t * 0.4);
            requestAnimationFrame(pulse);
        };
        requestAnimationFrame(pulse);

        setTimeout(() => {
            this.scene.remove(tg);
            const enemy = this.createEnemy(type);
            enemy.position.set(pos.x, enemy.userData.size / 2, pos.z);
            this.enemies.push(enemy);
            this.scene.add(enemy);
        }, SPAWN_TELEGRAPH_MS);
    },

    // V9 - montée de difficulté progressive (vague + niveau)
    difficultyScale() {
        const w = this.currentWave;          // 0,1,2... dans le niveau
        const lv = this.currentLevel;        // 0,1,2 niveaux
        return {
            speed:  Math.min(2.0, 1 + w * 0.05 + lv * 0.12),
            health: Math.min(3.0, 1 + w * 0.09 + lv * 0.22),
            damage: Math.min(2.2, 1 + w * 0.05 + lv * 0.15)
        };
    },

    createEnemy(type) {
        const cfg = ENEMY_CONFIGS[type];
        const d = this.difficultyScale();

        // Géométrie + matériau partagés (réutilisés, pas de réallocation par spawn).
        const enemy = new THREE.Mesh(_boxGeo[type], _bodyMat[type]);

        const eyeMat = type === 'shooter' ? _eyeMatShooter : _eyeMatNormal;
        const eyeGeo = _eyeGeo[type];
        for (let i = 0; i < 2; i++) {
            const offset = i === 0 ? -0.3 : 0.3;
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(offset * cfg.size, cfg.size * 0.15, cfg.size * 0.52);
            enemy.add(eye);
        }

        if (type === 'shooter') {
            const cannon = new THREE.Mesh(_cannonGeo, _cannonMat);
            cannon.rotation.x = Math.PI / 2;
            cannon.position.set(0, 0, cfg.size / 2 + 0.6);
            enemy.add(cannon);
        }

        // Pas de PointLight par ennemi (coût lumière dynamique = cause majeure du lag).
        // L'effet lumineux est conservé via l'emissive renforcé du matériau.

        const hp = cfg.health * d.health;
        enemy.userData = { type, size: cfg.size, health: hp, maxHealth: hp, speed: cfg.speed * d.speed, points: Math.round(cfg.points * (1 + (d.health - 1) * 0.6)), damage: cfg.damage * d.damage, canShoot: cfg.canShoot, lastAttack: 0, lastShot: 0, isBoss: false };
        return enemy;
    },

    spawnBoss() {
        this.bossSpawned = true;
        this.showAnnouncement('⚠ BOSS ⚠', 'Préparez-vous!', '#ff0000');

        setTimeout(() => {
            const boss = this.createBoss();
            const pos = this.findValidSpawnPosition(75, 110);
            boss.position.set(pos.x, boss.userData.size / 2, pos.z);
            this.enemies.push(boss);
            this.scene.add(boss);
        }, 2800);
    },

    createBoss() {
        const size = 10;
        const boss = new THREE.Mesh(_bossGeo, _bossMat);

        const eyes = [[-2.5, 1.8], [2.5, 1.8], [-1.2, -1.2], [1.2, -1.2], [0, 3]];
        for (let i = 0; i < eyes.length; i++) {
            const eye = new THREE.Mesh(_bossEyeGeo, _bossEyeMat);
            eye.position.set(eyes[i][0], eyes[i][1], size / 2);
            boss.add(eye);
        }

        [-2.5, 2.5].forEach(x => {
            const cannon = new THREE.Mesh(_bossCannonGeo, _bossCannonMat);
            cannon.rotation.x = Math.PI / 2;
            cannon.position.set(x, -1.2, size / 2 + 1.2);
            boss.add(cannon);
        });

        // Le boss garde sa PointLight (unique sur l'écran -> coût négligeable, effet marquant).
        boss.add(new THREE.PointLight(0xff00ff, 2.5, 60));

        const bHp = 40 * (1 + this.currentLevel * 0.35);
        boss.userData = { type: 'boss', size, health: bHp, maxHealth: bHp, speed: 7 * (1 + this.currentLevel * 0.12), points: 10000, damage: 28 * (1 + this.currentLevel * 0.15), canShoot: true, lastAttack: 0, lastShot: 0, isBoss: true };
        return boss;
    },

    enemyShoot(enemy) {
        const now = performance.now();
        const cooldown = enemy.userData.isBoss ? 700 : 1400;

        if (now - enemy.userData.lastShot < cooldown) return;
        enemy.userData.lastShot = now;

        const direction = new THREE.Vector3().subVectors(this.playerBody.position, enemy.position).normalize();

        const projectile = new THREE.Mesh(
            _projGeo,
            enemy.userData.isBoss ? _projMatBoss : _projMatNormal
        );
        // Pas de PointLight sur les projectiles ennemis (mat basic déjà bien visible).

        projectile.position.copy(enemy.position);
        projectile.position.y = enemy.userData.size / 2;
        projectile.position.add(direction.clone().multiplyScalar(enemy.userData.size / 2 + 1.2));

        projectile.userData = { direction: direction.clone(), speed: 38, damage: enemy.userData.isBoss ? 22 : 14, lifetime: 5.5 };
        this.projectiles.push(projectile);
        this.scene.add(projectile);
    },

    onEnemyKilled(enemy) {
        const points = Math.floor(enemy.userData.points * (1 + this.combo * 0.18));
        this.score += points;
        this.kills++;
        this.enemiesKilledThisWave++;

        if (enemy.userData.isBoss) {
            this.bossKills++;
            this.bossDefeated = true;
            this.showAnnouncement('BOSS VAINCU!', '+' + points, '#00ff00');
        }

        const energyGain = enemy.userData.isBoss ? 35 : (enemy.userData.type === 'shooter' ? 10 : 6);
        this.energy = Math.min(this.maxEnergy, this.energy + energyGain);

        this.combo++;
        this.comboTimer = 4;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        this.updateComboDisplay();

        this.createExplosion(enemy.position, enemy.userData.isBoss ? 40 : 18, enemy.userData.type === 'shooter' ? '#ff00ff' : '#ff4400');

        if (Math.random() < (enemy.userData.isBoss ? 1 : 0.12)) {
            this.spawnPowerup(enemy.position.clone());
        }

        // Comptage sans réallocation de tableau (pas de .filter() dans le hot path).
        let alive = 0;
        for (let i = 0; i < this.enemies.length; i++) {
            if (this.enemies[i].userData.health > 0) alive++;
        }
        if (alive === 0 && this.enemiesKilledThisWave >= this.enemiesToSpawn) {
            this.waveComplete();
        }

        this.updateUI();
        this.checkObjectives();
    },

    waveComplete() {
        this.waveInProgress = false;
        this.currentWave++;
        this.score += this.currentWave * 600;

        setTimeout(() => {
            if (this.isLocked) this.startWave();
        }, 3500);
    },

    updateEnemies(delta, now) {
        this.enemies.forEach(enemy => {
            const toPlayer = new THREE.Vector3().subVectors(this.playerBody.position, enemy.position);
            toPlayer.y = 0;
            const dist = toPlayer.length();
            toPlayer.normalize();

            if (enemy.userData.canShoot && dist < 65 && dist > 10) {
                this.enemyShoot(enemy);
            }

            if (dist < 4 && now - enemy.userData.lastAttack > 1000) {
                this.takeDamage(enemy.userData.damage);
                enemy.userData.lastAttack = now;
            }

            const spd = enemy.userData.speed * delta;
            const stopDist = enemy.userData.canShoot ? 18 : 2.5;

            if (dist > stopDist) {
                const nx = enemy.position.x + toPlayer.x * spd;
                const nz = enemy.position.z + toPlayer.z * spd;
                if (!this.isInsideBuilding(nx, nz, enemy.userData.size / 2 + 0.5)) {
                    enemy.position.x = nx;
                    enemy.position.z = nz;
                } else if (!this.isInsideBuilding(nx, enemy.position.z, enemy.userData.size / 2 + 0.5)) {
                    enemy.position.x = nx;
                } else if (!this.isInsideBuilding(enemy.position.x, nz, enemy.userData.size / 2 + 0.5)) {
                    enemy.position.z = nz;
                }
            }

            enemy.lookAt(this.playerBody.position.x, enemy.position.y, this.playerBody.position.z);
        });
    }
};
