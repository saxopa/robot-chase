// ============================================
// V7 - HUD (UI, minimap, particules, objectifs, fins)
// Agent "perf": createExplosion crée N divs DOM + une
// boucle rAF par particule; updateUI tourne chaque frame.
// Pooler les particules, throttler updateUI -> réduit le
// lag aux spawns/explosions.
// ============================================

export const HudMixin = {
    updateUI() {
        // Cache mémoïsation valeurs scalaires : on n'écrit dans le DOM
        // que si la valeur a changé (updateUI appelé chaque frame).
        const c = this._uiCache || (this._uiCache = {});

        const healthPct = (this.health / this.maxHealth) * 100;
        if (c.healthPct !== healthPct) {
            document.getElementById('health-bar').style.width = `${healthPct}%`;
            c.healthPct = healthPct;
        }
        const healthTxt = `${Math.ceil(this.health)} / ${this.maxHealth}`;
        if (c.healthTxt !== healthTxt) {
            document.getElementById('health-text').textContent = healthTxt;
            c.healthTxt = healthTxt;
        }

        const shieldPct = (this.shield / this.maxShield) * 100;
        if (c.shieldPct !== shieldPct) {
            document.getElementById('shield-bar').style.width = `${shieldPct}%`;
            c.shieldPct = shieldPct;
        }
        const shieldTxt = this.shield > 0 ? `BOUCLIER: ${Math.ceil(this.shield)}` : 'BOUCLIER: 0';
        if (c.shieldTxt !== shieldTxt) {
            document.getElementById('shield-text').textContent = shieldTxt;
            c.shieldTxt = shieldTxt;
        }

        const energyPct = (this.energy / this.maxEnergy) * 100;
        if (c.energyPct !== energyPct) {
            document.getElementById('energy-bar').style.width = `${energyPct}%`;
            c.energyPct = energyPct;
        }
        const energyTxt = `ÉNERGIE: ${Math.floor(this.energy)} / ${this.maxEnergy}`;
        if (c.energyTxt !== energyTxt) {
            document.getElementById('energy-text').textContent = energyTxt;
            c.energyTxt = energyTxt;
        }

        const scoreTxt = Math.floor(this.score).toLocaleString();
        if (c.scoreTxt !== scoreTxt) {
            document.getElementById('score-display').textContent = scoreTxt;
            c.scoreTxt = scoreTxt;
        }

        const enemiesTxt = `Ennemis: ${this.enemies.length}`;
        if (c.enemiesTxt !== enemiesTxt) {
            document.getElementById('enemies-count').textContent = enemiesTxt;
            c.enemiesTxt = enemiesTxt;
        }

        // Powerups : ne reconstruire le DOM que si la signature change.
        const icons = { speed: '⚡', damage: '💥' };
        const colors = { speed: '#0ff', damage: '#ff0' };
        let sig = '';
        for (const [type, time] of Object.entries(this.activePowerups)) {
            if (time > 0 && icons[type]) sig += `${type}:${time.toFixed(1)}|`;
        }
        if (c.powerupsSig !== sig) {
            const container = document.getElementById('powerups-display');
            container.innerHTML = '';
            for (const [type, time] of Object.entries(this.activePowerups)) {
                if (time > 0 && icons[type]) {
                    const div = document.createElement('div');
                    div.className = 'powerup-active';
                    div.style.borderColor = colors[type];
                    div.style.background = `${colors[type]}22`;
                    div.innerHTML = `${icons[type]}<span class="timer">${time.toFixed(1)}</span>`;
                    container.appendChild(div);
                }
            }
            c.powerupsSig = sig;
        }

        this.updateWeaponUI();
    },

    updateWeaponUI() {
        const c = this._uiCache || (this._uiCache = {});
        const w = this.WEAPONS[this.currentWeapon];

        if (c.weaponKey !== this.currentWeapon) {
            document.getElementById('weapon-icon').textContent = w.icon;
            document.getElementById('weapon-name').textContent = w.name;
        }

        const ammoTxt = `${this.ammo} <span>/ ${w.magSize}</span>`;
        if (c.ammoTxt !== ammoTxt) {
            document.getElementById('ammo-display').innerHTML = ammoTxt;
            c.ammoTxt = ammoTxt;
        }

        // On n'affiche QUE le slot de l'arme équipée ; les autres sont masqués.
        // Signature : arme courante + son état unlocked. On ne refait le
        // querySelectorAll/classes que si ça change.
        const slotsSig = this.currentWeapon + '|'
            + (this.WEAPONS[this.currentWeapon].unlocked ? '1' : '0');
        if (c.slotsSig !== slotsSig) {
            document.querySelectorAll('.weapon-slot').forEach(slot => {
                const key = slot.dataset.weapon;
                slot.classList.remove('active', 'unlocked', 'locked');
                if (key === this.currentWeapon) {
                    slot.style.display = '';
                    slot.classList.add('active');
                    if (this.WEAPONS[key].unlocked) slot.classList.add('unlocked');
                    else slot.classList.add('locked');
                } else {
                    slot.style.display = 'none';
                }
            });
            c.slotsSig = slotsSig;
        }

        c.weaponKey = this.currentWeapon;
    },

    updateComboDisplay() {
        const el = document.getElementById('combo-display');
        if (this.combo > 1) {
            el.textContent = `COMBO x${this.combo}`;
            el.classList.add('active');
            el.style.transform = `scale(${1 + Math.min(this.combo, 12) * 0.028})`;
        } else {
            el.classList.remove('active');
        }
    },

    updateLevelDisplay() {
        document.getElementById('level-display').textContent = `NIVEAU ${this.currentLevel + 1}: ${this.LEVELS[this.currentLevel].name}`;
    },

    updateMinimap() {
        const ctx = this.minimapCtx;
        const w = 160, h = 160, scale = 0.09;
        const cx = w / 2, cy = h / 2;

        ctx.fillStyle = 'rgba(0,0,0,0.88)';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#2a2a2a';
        this.buildings.forEach(b => {
            const rx = cx + (b.position.x - this.playerBody.position.x) * scale;
            const ry = cy + (b.position.z - this.playerBody.position.z) * scale;
            if (rx > -35 && rx < w + 35 && ry > -35 && ry < h + 35) {
                ctx.fillRect(rx - b.userData.width * scale / 2, ry - b.userData.depth * scale / 2, b.userData.width * scale, b.userData.depth * scale);
            }
        });

        // V10: checkpoint cible le plus proche (non atteint)
        let nearest = null, nearestD = Infinity;
        this.checkpoints.forEach(cp => {
            if (cp.userData.reached) return;
            const d = this.playerBody.position.distanceTo(cp.userData.position);
            if (d < nearestD) { nearestD = d; nearest = cp; }
        });
        this._nearestCP = nearest;
        this._nearestCPDist = nearest ? nearestD : 0;

        this.checkpoints.forEach(cp => {
            const rx = cx + (cp.userData.position.x - this.playerBody.position.x) * scale;
            const ry = cy + (cp.userData.position.z - this.playerBody.position.z) * scale;
            const isTarget = cp === nearest;
            if (rx > 0 && rx < w && ry > 0 && ry < h) {
                ctx.beginPath();
                ctx.arc(rx, ry, isTarget ? 5 : 3.5, 0, Math.PI * 2);
                ctx.fillStyle = cp.userData.reached ? '#333' : (isTarget ? '#ff0' : '#0f0');
                ctx.fill();
                if (isTarget) {
                    ctx.strokeStyle = '#ff0';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.arc(rx, ry, 8 + Math.sin(performance.now() * 0.006) * 2, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }
        });

        ctx.fillStyle = '#0fa';
        this.orbs.forEach(o => {
            const rx = cx + (o.position.x - this.playerBody.position.x) * scale;
            const ry = cy + (o.position.z - this.playerBody.position.z) * scale;
            if (rx > 0 && rx < w && ry > 0 && ry < h) {
                ctx.beginPath();
                ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        this.enemies.forEach(e => {
            const rx = cx + (e.position.x - this.playerBody.position.x) * scale;
            const ry = cy + (e.position.z - this.playerBody.position.z) * scale;
            if (rx > 0 && rx < w && ry > 0 && ry < h) {
                ctx.fillStyle = e.userData.isBoss ? '#f0f' : (e.userData.type === 'shooter' ? '#80f' : '#f00');
                ctx.fillRect(rx - 2.5, ry - 2.5, 5, 5);
            }
        });

        ctx.fillStyle = '#f08';
        this.projectiles.forEach(p => {
            const rx = cx + (p.position.x - this.playerBody.position.x) * scale;
            const ry = cy + (p.position.z - this.playerBody.position.z) * scale;
            if (rx > 0 && rx < w && ry > 0 && ry < h) {
                ctx.beginPath();
                ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-this.playerBody.rotation.y);
        ctx.fillStyle = '#0ff';
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(-5, 5);
        ctx.lineTo(5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        this.updateObjectiveArrow();
    },

    // V10: flèche d'objectif vers le checkpoint cible
    updateObjectiveArrow() {
        const el = document.getElementById('objective-arrow');
        if (!el) return;
        const cp = this._nearestCP;
        if (!cp) { el.classList.remove('visible'); return; }

        const dx = cp.userData.position.x - this.playerBody.position.x;
        const dz = cp.userData.position.z - this.playerBody.position.z;
        // Avant du joueur = -Z ; angle relatif à l'orientation du joueur
        const bearing = Math.atan2(dx, -dz) - this.playerBody.rotation.y;
        const deg = bearing * 180 / Math.PI;

        el.classList.add('visible');
        el.style.transform = `translateX(-50%) rotate(${deg}deg)`;
        const lbl = document.getElementById('objective-arrow-dist');
        if (lbl) {
            lbl.textContent = `CHECKPOINT ${Math.round(this._nearestCPDist)}m`;
            lbl.style.transform = `translateX(-50%) rotate(${-deg}deg)`;
        }
    },

    showAnnouncement(title, sub, color) {
        const el = document.getElementById('announcement');
        document.getElementById('announce-title').textContent = title;
        document.getElementById('announce-title').style.color = color;
        document.getElementById('announce-sub').textContent = sub;
        el.classList.add('visible');
        setTimeout(() => el.classList.remove('visible'), 2800);
    },

    // Pool de particules : divs réutilisés (créés une fois), une SEULE
    // boucle rAF partagée qui itère les particules actives. transform:
    // translate() au lieu de left/top -> pas de reflow.
    _initParticlePool() {
        const CAP = 120;
        const container = document.getElementById('particles');
        const pool = [];
        for (let i = 0; i < CAP; i++) {
            const el = document.createElement('div');
            el.className = 'particle';
            el.style.position = 'absolute';
            el.style.left = '0';
            el.style.top = '0';
            el.style.display = 'none';
            el.style.willChange = 'transform, opacity';
            container.appendChild(el);
            pool.push({
                el, active: false,
                x: 0, y: 0, vx: 0, vy: 0,
                life: 0, maxLife: 0
            });
        }
        this._particlePool = pool;
        this._particleCap = CAP;
        this._particleActive = 0;
        this._particleLast = 0;
        this._particleRAF = 0;
    },

    _particleTick(now) {
        const pool = this._particlePool;
        let dt = (now - this._particleLast) / 1000;
        this._particleLast = now;
        if (dt > 0.05) dt = 0.05; // clamp (onglet inactif / gros stall)

        let active = 0;
        for (let i = 0; i < pool.length; i++) {
            const pt = pool[i];
            if (!pt.active) continue;
            pt.life += dt;
            if (pt.life >= pt.maxLife) {
                pt.active = false;
                pt.el.style.display = 'none';
                continue;
            }
            pt.vy += 45 * dt; // gravité
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.el.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
            pt.el.style.opacity = String(1 - pt.life / pt.maxLife);
            active++;
        }
        this._particleActive = active;

        if (active > 0) {
            this._particleRAF = requestAnimationFrame(this._particleTick.bind(this));
        } else {
            this._particleRAF = 0;
        }
    },

    createExplosion(position, count, color) {
        if (!this._particlePool) this._initParticlePool();
        const pool = this._particlePool;
        const cap = this._particleCap;
        const screen = this.toScreenPosition(position);

        // Anti-spam : si peu de slots libres, réduire count au lieu d'empiler.
        const free = cap - this._particleActive;
        if (free <= 0) return;
        if (count > free) count = free;

        let spawned = 0;
        for (let i = 0; i < pool.length && spawned < count; i++) {
            const pt = pool[i];
            if (pt.active) continue;

            const size = 3.5 + Math.random() * 6;
            const el = pt.el;
            el.style.width = size + 'px';
            el.style.height = size + 'px';
            el.style.background = color;
            el.style.boxShadow = `0 0 ${6 + Math.random() * 10}px ${color}`;
            el.style.opacity = '1';

            const angle = Math.random() * Math.PI * 2;
            const speed = 70 + Math.random() * 140;
            pt.x = screen.x;
            pt.y = screen.y;
            pt.vx = Math.cos(angle) * speed;
            pt.vy = Math.sin(angle) * speed;
            pt.life = 0;
            pt.maxLife = 0.45 + Math.random() * 0.35;
            pt.active = true;
            el.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
            el.style.display = 'block';
            spawned++;
        }

        this._particleActive += spawned;

        // Démarre la boucle partagée si elle ne tourne pas déjà.
        if (spawned > 0 && !this._particleRAF) {
            this._particleLast = performance.now();
            this._particleRAF = requestAnimationFrame(this._particleTick.bind(this));
        }
    },

    toScreenPosition(pos) {
        const v = pos.clone().project(this.camera);
        return { x: (v.x + 1) / 2 * window.innerWidth, y: (-v.y + 1) / 2 * window.innerHeight };
    },

    checkObjectives() {
        const level = this.LEVELS[this.currentLevel];
        if (!level.objectives) return;

        let allDone = true;
        const unlockedWeapons = Object.values(this.WEAPONS).filter(w => w.unlocked).length;

        level.objectives.forEach(obj => {
            let progress = 0;
            switch (obj.type) {
                case 'kills': progress = this.kills; break;
                case 'energy': progress = this.energy + this.orbsCollected * 6; break;
                case 'checkpoints': progress = this.checkpointsReached; break;
                case 'combo': progress = this.maxCombo; break;
                case 'boss': progress = this.bossKills; break;
                case 'weapons': progress = unlockedWeapons; break;
            }
            obj.completed = progress >= obj.target;
            if (!obj.completed) allDone = false;
        });

        this.updateObjectivesUI();

        if (allDone && !this.waveInProgress && this.currentWave >= level.waves) {
            if (!level.spawnBoss || this.bossDefeated) this.levelComplete();
        }
    },

    checkLevelComplete() {
        if (!this.waveInProgress && this.currentWave >= this.LEVELS[this.currentLevel].waves) {
            if (!this.LEVELS[this.currentLevel].spawnBoss || this.bossDefeated) {
                this.levelComplete();
            }
        }
    },

    updateObjectivesUI() {
        const level = this.LEVELS[this.currentLevel];
        const container = document.getElementById('obj-list');
        container.innerHTML = '';

        if (!level.objectives) {
            level.objectives = [
                { type: 'kills', target: 25 + this.currentLevel * 25, text: `Éliminer ${25 + this.currentLevel * 25} robots` },
                { type: 'checkpoints', target: level.checkpointCount, text: `Atteindre ${level.checkpointCount} checkpoints` }
            ];
        }

        const unlockedWeapons = Object.values(this.WEAPONS).filter(w => w.unlocked).length;

        level.objectives.forEach(obj => {
            let progress = 0;
            switch (obj.type) {
                case 'kills': progress = this.kills; break;
                case 'energy': progress = Math.floor(this.energy); break;
                case 'checkpoints': progress = this.checkpointsReached; break;
                case 'combo': progress = this.maxCombo; break;
                case 'boss': progress = this.bossKills; break;
                case 'weapons': progress = unlockedWeapons; break;
            }

            const div = document.createElement('div');
            div.className = 'objective' + (obj.completed ? ' completed' : '');
            div.textContent = `${obj.text} (${Math.min(progress, obj.target)}/${obj.target})`;
            container.appendChild(div);
        });
    },

    gameOver() {
        this.isLocked = false;
        document.exitPointerLock();
        const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
        document.getElementById('final-score').textContent = Math.floor(this.score).toLocaleString();
        document.getElementById('final-level').textContent = String(this.currentLevel + 1);
        document.getElementById('final-wave').textContent = String(this.currentWave);
        document.getElementById('final-kills').textContent = String(this.kills);
        document.getElementById('final-combo').textContent = String(this.maxCombo);
        document.getElementById('final-accuracy').textContent = acc + '%';
        document.getElementById('game-over').style.display = 'block';
    },

    levelComplete() {
        this.isLocked = false;
        document.exitPointerLock();
        const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
        const timeBonus = Math.floor(Math.max(0, 3000 - this.currentWave * 90));
        const accBonus = Math.floor(acc * 50);
        this.score += timeBonus + accBonus;

        document.getElementById('lc-score').textContent = Math.floor(this.score).toLocaleString();
        document.getElementById('lc-time').textContent = '+' + timeBonus;
        document.getElementById('lc-acc').textContent = '+' + accBonus;
        document.getElementById('level-complete').style.display = 'block';
    }
};
