// ============================================
// V8 - WEAPON WHEEL (roue de sélection d'arme)
// Ouverte en maintenant L1, sélection au stick gauche,
// relâcher L1 = valider. Parité clavier: touche G.
// ============================================

import { WEAPONS, WEAPON_ORDER } from '../config/weapons.js';

export const WeaponWheelMixin = {
    openWeaponWheel() {
        if (this.wheelOpen) return;
        this.wheelOpen = true;
        this.wheelIndex = Math.max(0, WEAPON_ORDER.indexOf(this.currentWeapon));
        this.renderWeaponWheel();
        document.getElementById('weapon-wheel').classList.add('visible');
    },

    closeWeaponWheel(confirm) {
        if (!this.wheelOpen) return;
        this.wheelOpen = false;
        document.getElementById('weapon-wheel').classList.remove('visible');
        if (confirm) this.switchWeapon(WEAPON_ORDER[this.wheelIndex]);
    },

    // Vecteur (stick) -> secteur. Haut = index 0, sens horaire.
    setWheelSelectionByVector(x, y) {
        let ang = Math.atan2(x, -y);              // 0 = haut, horaire
        if (ang < 0) ang += Math.PI * 2;
        const n = WEAPON_ORDER.length;
        const idx = Math.round(ang / (Math.PI * 2) * n) % n;
        if (idx !== this.wheelIndex) {
            this.wheelIndex = idx;
            this.renderWeaponWheel();
        }
    },

    setWheelIndex(i) {
        const n = WEAPON_ORDER.length;
        this.wheelIndex = ((i % n) + n) % n;
        this.renderWeaponWheel();
    },

    renderWeaponWheel() {
        const root = document.getElementById('weapon-wheel');
        if (!root) return;
        const n = WEAPON_ORDER.length;
        let html = '<div class="ww-hub"></div>';
        WEAPON_ORDER.forEach((key, i) => {
            const w = WEAPONS[key];
            const ang = (i / n) * Math.PI * 2 - Math.PI / 2; // haut en premier
            const R = 120;
            const cx = Math.cos(ang) * R, cy = Math.sin(ang) * R;
            const sel = i === this.wheelIndex ? ' selected' : '';
            const lock = w.unlocked ? '' : ' locked';
            const cost = w.unlocked ? '' : `<span class="ww-cost">${w.cost}⚡</span>`;
            html += `<div class="ww-item${sel}${lock}" style="transform:translate(-50%,-50%) translate(${cx}px,${cy}px)">
                <div class="ww-key">${i + 1}</div>
                <div class="ww-ico">${w.icon}</div>
                <div class="ww-name">${w.name}</div>
                ${cost}
            </div>`;
        });
        const cur = WEAPONS[WEAPON_ORDER[this.wheelIndex]];
        html += `<div class="ww-center">${cur.icon}<br>${cur.name}</div>`;
        root.innerHTML = html;
    }
};
