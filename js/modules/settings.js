// ============================================
// V8 - SETTINGS (sensibilité réglable, persistée)
// Pilotable souris ET manette.
// ============================================

const STORE_KEY = 'rc_v8_settings';

export const SettingsMixin = {
    _settingDefs() {
        return [
            { key: 'mouse', label: 'Sensibilité Souris',  min: 0.0005, max: 0.006, step: 0.0005,
              get: () => this.sensitivity,        set: v => { this.sensitivity = v; } },
            { key: 'pad',   label: 'Sensibilité Manette', min: 0.5,    max: 6,     step: 0.25,
              get: () => this.gamepadSensitivity, set: v => { this.gamepadSensitivity = v; } }
        ];
    },

    loadSettings() {
        this.settingsOpen = false;
        this.settingsIndex = 0;
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) {}
        if (typeof saved.mouse === 'number') this.sensitivity = saved.mouse;
        if (typeof saved.pad === 'number') this.gamepadSensitivity = saved.pad;
    },

    saveSettings() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify({
                mouse: this.sensitivity, pad: this.gamepadSensitivity
            }));
        } catch (e) {}
    },

    setupSettings() {
        const defs = this._settingDefs();
        defs.forEach((d, i) => {
            const input = document.getElementById('set-' + d.key);
            if (!input) return;
            input.min = d.min; input.max = d.max; input.step = d.step;
            input.value = d.get();
            input.addEventListener('input', () => {
                d.set(parseFloat(input.value));
                this.saveSettings();
                this.refreshSettingsUI();
            });
        });
        const closeBtn = document.getElementById('settings-close');
        if (closeBtn) closeBtn.addEventListener('click', () => this.closeSettings());
        this.refreshSettingsUI();
    },

    openSettings() {
        this.settingsOpen = true;
        this.settingsIndex = 0;
        document.getElementById('settings-panel').classList.add('visible');
        this.refreshSettingsUI();
    },

    closeSettings() {
        this.settingsOpen = false;
        document.getElementById('settings-panel').classList.remove('visible');
    },

    refreshSettingsUI() {
        const defs = this._settingDefs();
        defs.forEach((d, i) => {
            const row = document.getElementById('setrow-' + d.key);
            const input = document.getElementById('set-' + d.key);
            const val = document.getElementById('setval-' + d.key);
            if (input && parseFloat(input.value) !== d.get()) input.value = d.get();
            if (val) val.textContent = Number(d.get()).toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
            if (row) row.classList.toggle('focused', i === this.settingsIndex);
        });
    },

    // --- Pilotage manette du menu paramètres ---
    settingsCycle(dir) {
        const defs = this._settingDefs();
        this.settingsIndex = (this.settingsIndex + dir + defs.length) % defs.length;
        this.refreshSettingsUI();
    },

    settingsAdjust(dir) {
        const d = this._settingDefs()[this.settingsIndex];
        let v = d.get() + dir * d.step;
        v = Math.max(d.min, Math.min(d.max, Math.round(v / d.step) * d.step));
        d.set(v);
        this.saveSettings();
        this.refreshSettingsUI();
    }
};
