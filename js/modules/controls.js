// ============================================
// V8 - CONTROLS (clavier, souris, manette, dash, dégâts)
// Manette: L1=roue d'arme, Rond=dash, Carré=recharge.
// Menu pilotable 100% manette (Croix=valider, Carré=params).
// ============================================

// Patterns haptiques par arme (dual-rumble : weak = vibreur léger/aigu, strong = vibreur lourd/grave)
const HAPTIC_PATTERNS = {
    pistol:   { duration: 60,  weakMagnitude: 0.25, strongMagnitude: 0.4, startDelay: 0 },
    smg:      { duration: 35,  weakMagnitude: 0.5,  strongMagnitude: 0.2, startDelay: 0 },
    shotgun:  { duration: 140, weakMagnitude: 0.6,  strongMagnitude: 0.9, startDelay: 0 },
    rifle:    { duration: 180, weakMagnitude: 0.4,  strongMagnitude: 1.0, startDelay: 0 },
    launcher: { duration: 300, weakMagnitude: 0.8,  strongMagnitude: 1.0, startDelay: 0 }
};

export const ControlsMixin = {
    setupControls() {
        document.addEventListener('pointerlockchange', () => {
            this.isLocked = document.pointerLockElement === document.body;
            document.getElementById('instructions').style.display = this.isLocked ? 'none' : 'block';
        });

        document.addEventListener('mousemove', e => {
            if (!this.isLocked) return;
            const sens = this.isAiming ? this.sensitivityAim : this.sensitivity;
            this.playerBody.rotation.y -= e.movementX * sens;
            this.playerHead.rotation.x -= e.movementY * sens;
            this.playerHead.rotation.x = Math.max(-1.3, Math.min(1.3, this.playerHead.rotation.x));
        });

        document.addEventListener('mousedown', e => {
            if (!this.isLocked) return;
            if (e.button === 0) {
                this.isFiring = true;
                this.shoot();
            } else if (e.button === 2) {
                this.setAim(true);
            }
        });

        document.addEventListener('mouseup', e => {
            if (e.button === 0) this.isFiring = false;
            if (e.button === 2) this.setAim(false);
        });

        document.addEventListener('keydown', e => {
            this.onKey(e.code, true);
            if (e.code === 'KeyR' && !this.isReloading) this.startReload();
            if (e.code === 'KeyF') this.flashlightOn = !this.flashlightOn;
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.tryDash();
            if (e.code === 'Digit1') this.switchWeapon('pistol');
            if (e.code === 'Digit2') this.switchWeapon('smg');
            if (e.code === 'Digit3') this.switchWeapon('shotgun');
            if (e.code === 'Digit4') this.switchWeapon('rifle');
            if (e.code === 'Digit5') this.switchWeapon('launcher');
            if (e.code === 'KeyG') this.wheelOpen ? this.closeWeaponWheel(true) : this.openWeaponWheel();
            if (e.code === 'Escape' && this.isLocked) this.togglePause();
        });

        document.addEventListener('keyup', e => this.onKey(e.code, false));
        window.addEventListener('contextmenu', e => e.preventDefault());
        window.addEventListener('resize', () => this.onWindowResize());

        window.addEventListener('gamepadconnected', e => {
            this.gamepadConnected = true;
            this.gamepadIndex = e.gamepad.index;
            const id = e.gamepad.id.toLowerCase();
            let type = 'Manette';
            if (id.includes('dualsense')) type = 'PS5';
            else if (id.includes('dualshock') || id.includes('054c')) type = 'PS4';
            else if (id.includes('xbox')) type = 'Xbox';
            document.getElementById('gamepad-status').innerHTML = `<span style="color:#0f0">${type}</span>`;
            setTimeout(() => this.rumble(0.6, 0.4, 200), 60); // confirme l'haptique à la connexion
        });

        window.addEventListener('gamepaddisconnected', () => {
            this.gamepadConnected = false;
            document.getElementById('gamepad-status').textContent = 'Manette: --';
        });
    },

    onKey(code, pressed) {
        switch (code) {
            case 'KeyW': case 'KeyZ': case 'ArrowUp': this.moveForward = pressed; break;
            case 'KeyS': case 'ArrowDown': this.moveBackward = pressed; break;
            case 'KeyA': case 'KeyQ': case 'ArrowLeft': this.moveLeft = pressed; break;
            case 'KeyD': case 'ArrowRight': this.moveRight = pressed; break;
        }
    },

    // Récupère la manette active (avec repli si l'event 'connected' a été manqué)
    getActiveGamepad() {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        if (this.gamepadIndex !== null && pads[this.gamepadIndex]) return pads[this.gamepadIndex];
        for (let i = 0; i < pads.length; i++) {
            if (pads[i]) {
                this.gamepadConnected = true;
                this.gamepadIndex = i;
                const id = (pads[i].id || '').toLowerCase();
                let type = 'Manette';
                if (id.includes('dualsense')) type = 'PS5';
                else if (id.includes('dualshock') || id.includes('054c')) type = 'PS4';
                else if (id.includes('xbox')) type = 'Xbox';
                const st = document.getElementById('gamepad-status');
                if (st) st.innerHTML = `<span style="color:#0f0">${type}</span>`;
                return pads[i];
            }
        }
        return null;
    },

    _edge(gp, idx) {
        const pressed = !!(gp.buttons[idx] && gp.buttons[idx].pressed);
        this._btnPrev = this._btnPrev || {};
        const was = this._btnPrev[idx];
        this._btnPrev[idx] = pressed;
        return pressed && !was;
    },

    // Navigation des menus 100% manette (tourne AVANT le démarrage de partie)
    updateMenuGamepad() {
        const gp = this.getActiveGamepad();
        if (!gp) return;

        // Panneau paramètres ouvert (menu ou pause)
        if (this.settingsOpen) {
            if (this._edge(gp, 12)) this.settingsCycle(-1);   // D-pad haut
            if (this._edge(gp, 13)) this.settingsCycle(1);    // D-pad bas
            if (this._edge(gp, 14)) this.settingsAdjust(-1);  // D-pad gauche
            if (this._edge(gp, 15)) this.settingsAdjust(1);   // D-pad droite
            if (this._edge(gp, 1) || this._edge(gp, 0)) this.closeSettings(); // Rond / Croix = retour
            return;
        }

        // Écran d'accueil : partie pas encore lancée
        if (!this.gameStarted) {
            if (this._edge(gp, 0)) this.startWithGamepad();   // Croix = COMMENCER
            if (this._edge(gp, 2)) this.openSettings();        // Carré = PARAMÈTRES
        }
    },

    startWithGamepad() {
        if (this.gameStarted) return;
        // Pas besoin du verrou souris : la visée se fait au stick droit.
        try { document.body.requestPointerLock(); } catch (e) {}
        document.getElementById('instructions').style.display = 'none';
        this.isLocked = true;
        this.gameStarted = true;
        this.rumble(0.7, 0.5, 250); // test haptique au démarrage manette
        setTimeout(() => this.startWave(), 1200);
    },

    handleGamepad(delta) {
        const gp = this.getActiveGamepad();
        if (!gp) return;
        if (this.settingsOpen) return; // menu params géré par updateMenuGamepad

        // --- L1 (bouton 4) : roue d'arme (maintenir = ouvrir, relâcher = valider) ---
        const l1 = !!(gp.buttons[4] && gp.buttons[4].pressed);
        if (l1 && !this.wheelOpen) this.openWeaponWheel();
        if (this.wheelOpen) {
            const sx = gp.axes[0] || 0, sy = gp.axes[1] || 0;
            if (Math.hypot(sx, sy) > 0.45) this.setWheelSelectionByVector(sx, sy);
            if (this._edge(gp, 14)) this.setWheelIndex(this.wheelIndex - 1);
            if (this._edge(gp, 15)) this.setWheelIndex(this.wheelIndex + 1);
            if (!l1) this.closeWeaponWheel(true);
            return; // roue ouverte : déplacement/tir gelés
        }

        let mx = Math.abs(gp.axes[0]) > this.gamepadDeadzone ? gp.axes[0] : 0;
        let my = Math.abs(gp.axes[1]) > this.gamepadDeadzone ? gp.axes[1] : 0;
        if (mx || my) {
            const dir = new THREE.Vector3(mx, 0, my).normalize().applyEuler(this.playerBody.rotation);
            this.moveWithCollision(dir.x * this.getSpeed() * delta, dir.z * this.getSpeed() * delta);
        }

        let lx = Math.abs(gp.axes[2]) > this.gamepadDeadzone ? gp.axes[2] : 0;
        let ly = Math.abs(gp.axes[3]) > this.gamepadDeadzone ? gp.axes[3] : 0;
        const sens = this.isAiming ? this.gamepadSensitivity * 0.35 : this.gamepadSensitivity;
        this.playerBody.rotation.y -= lx * sens * delta;
        this.playerHead.rotation.x -= ly * sens * delta;
        this.playerHead.rotation.x = Math.max(-1.3, Math.min(1.3, this.playerHead.rotation.x));

        const l2 = gp.buttons[6].value || gp.buttons[6].pressed;
        if (l2 > 0.5 && !this.isAiming) this.setAim(true);
        else if (l2 <= 0.5 && this.isAiming) this.setAim(false);

        const r2 = gp.buttons[7].value || gp.buttons[7].pressed;
        if (r2 > 0.5) this.shoot();

        if (this._edge(gp, 1)) this.tryDash();                              // Rond = dash
        if (this._edge(gp, 2) && !this.isReloading) this.startReload();     // Carré = recharge
        if (this._edge(gp, 9)) this.openSettings();                         // Options = paramètres

        if (gp.buttons[14]?.pressed) this.switchWeapon('pistol');
        if (gp.buttons[15]?.pressed) this.switchWeapon('smg');
        if (gp.buttons[12]?.pressed) this.switchWeapon('shotgun');
        if (gp.buttons[13]?.pressed) this.switchWeapon('rifle');
    },

    tryDash() {
        if (this.dashCooldown > 0 || this.dashDuration > 0) return;
        this.dashDirection.set(0, 0, 0);
        if (this.moveForward) this.dashDirection.z -= 1;
        if (this.moveBackward) this.dashDirection.z += 1;
        if (this.moveLeft) this.dashDirection.x -= 1;
        if (this.moveRight) this.dashDirection.x += 1;
        if (this.dashDirection.length() === 0) this.dashDirection.z = -1;
        this.dashDirection.normalize().applyEuler(this.playerBody.rotation);
        this.dashDuration = this.DASH_DURATION;
        this.dashCooldown = this.DASH_COOLDOWN;
    },

    updateDash(delta) {
        const el = document.getElementById('dash-indicator');
        if (this.dashDuration > 0) {
            this.dashDuration -= delta;
            this.moveWithCollision(this.dashDirection.x * this.DASH_SPEED * delta, this.dashDirection.z * this.DASH_SPEED * delta);
            el.style.opacity = '0';
        } else if (this.dashCooldown > 0) {
            this.dashCooldown -= delta;
            el.textContent = `DASH ${this.dashCooldown.toFixed(1)}s`;
            el.style.opacity = '0.4';
            el.style.color = '#666';
        } else {
            el.textContent = '[SHIFT] DASH';
            el.style.opacity = '0.7';
            el.style.color = '#0ff';
        }
    },

    takeDamage(amount) {
        if (this.shield > 0) {
            const absorbed = Math.min(this.shield, amount);
            this.shield -= absorbed;
            amount -= absorbed;
        }
        this.health -= amount;
        this.health = Math.max(0, this.health);

        document.getElementById('damage-flash').style.opacity = '1';
        setTimeout(() => document.getElementById('damage-flash').style.opacity = '0', 130);

        this.updateUI();
        if (this.health <= 0) this.gameOver();
    },

    togglePause() {
        // Simple pause - peut être étendu
    },

    // V9 - visée centralisée + lunette sniper
    setAim(on) {
        this.isAiming = on;
        if (on) {
            // Zoom plus serré au sniper pour un vrai effet lunette
            this.camera.fov = this.currentWeapon === 'rifle' ? 20 : 38;
        } else {
            this.camera.fov = 75;
        }
        this.camera.updateProjectionMatrix();
        this.refreshSniperScope();
    },

    // Retour haptique générique. Plusieurs API selon navigateur/manette :
    //  - Chrome/Edge : gamepad.vibrationActuator.playEffect('dual-rumble'|type, ...)
    //  - certains builds : vibrationActuator.pulse(value, ms)
    //  - Firefox : gamepad.hapticActuators[0].pulse(value, ms)
    rumble(strongMagnitude, weakMagnitude, duration, startDelay = 0) {
        const strong = Math.max(0, Math.min(1, strongMagnitude));
        const weak = Math.max(0, Math.min(1, weakMagnitude));
        try {
            const gp = this.getActiveGamepad();
            if (!gp) { this._hapticLog('pas de manette active'); return; }

            const act = gp.vibrationActuator;

            // 1) playEffect (API standard Chrome/Edge)
            if (act && typeof act.playEffect === 'function') {
                const type = (act.type === 'dual-rumble' || act.type === 'trigger-rumble')
                    ? act.type : 'dual-rumble';
                const r = act.playEffect(type, {
                    startDelay, duration,
                    weakMagnitude: weak, strongMagnitude: strong
                });
                if (r && typeof r.catch === 'function') r.catch(() => {});
                this._hapticLog('playEffect ' + type);
                return;
            }

            // 2) vibrationActuator.pulse (certains builds Chromium)
            if (act && typeof act.pulse === 'function') {
                act.pulse(Math.max(strong, weak), duration);
                this._hapticLog('vibrationActuator.pulse');
                return;
            }

            // 3) hapticActuators (Firefox / anciens)
            const ha = gp.hapticActuators;
            if (ha && ha.length && typeof ha[0].pulse === 'function') {
                ha[0].pulse(Math.max(strong, weak), duration);
                this._hapticLog('hapticActuators[0].pulse');
                return;
            }

            this._hapticLog('AUCUNE API haptique sur cette manette/navigateur (id="' + gp.id + '")');
        } catch (e) {
            this._hapticLog('erreur: ' + (e && e.message));
        }
    },

    // Log de diagnostic une seule fois (pour comprendre pourquoi pas de vibration)
    _hapticLog(msg) {
        if (this._hapticLogged === msg) return;
        this._hapticLogged = msg;
        console.log('[HAPTIQUE]', msg);
    },

    // Appelé par combat.js shoot() à chaque tir, différencié selon l'arme
    fireFeedback(weaponKey) {
        const p = HAPTIC_PATTERNS[weaponKey] || HAPTIC_PATTERNS.pistol;
        this.rumble(p.strongMagnitude, p.weakMagnitude, p.duration, p.startDelay);
    },

    refreshSniperScope() {
        const el = document.getElementById('sniper-scope');
        const cross = document.getElementById('crosshair');
        if (!el) return;
        const scoped = this.isAiming && this.currentWeapon === 'rifle';
        el.classList.toggle('visible', scoped);
        // On masque le réticule normal quand la lunette est active
        if (cross) cross.style.opacity = scoped ? '0' : '';
    }
};
