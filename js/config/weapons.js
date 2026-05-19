// ============================================
// ROBOT CHASE V7 - WEAPONS (source unique)
// Schéma consommé par combat.js / hud.js.
// Agent "bullets" ajuste fireRate / projSpeed ici.
// ============================================

export const WEAPONS = {
    pistol: { name: 'PISTOL', icon: '🔫', damage: 1.2, fireRate: 200, magSize: 15, reloadTime: 1.0, spread: 0, pellets: 1, auto: false, unlocked: true, cost: 0, projSpeed: 420 },
    smg: { name: 'SMG', icon: '🔧', damage: 0.5, fireRate: 55, magSize: 40, reloadTime: 1.6, spread: 0.04, pellets: 1, auto: true, unlocked: false, cost: 50, projSpeed: 460 },
    shotgun: { name: 'SHOTGUN', icon: '💥', damage: 0.9, fireRate: 480, magSize: 8, reloadTime: 2.0, spread: 0.14, pellets: 10, auto: false, unlocked: false, cost: 100, projSpeed: 380 },
    rifle: { name: 'SNIPER', icon: '🎯', damage: 4, fireRate: 1050, magSize: 5, reloadTime: 2.8, spread: 0, pellets: 1, auto: false, unlocked: false, cost: 200, projSpeed: 600 },
    launcher: { name: 'ROCKET', icon: '🚀', damage: 8, fireRate: 1700, magSize: 3, reloadTime: 3.5, spread: 0.02, pellets: 1, auto: false, unlocked: false, cost: 30, projSpeed: 300, explosive: true }
};

export const WEAPON_ORDER = ['pistol', 'smg', 'shotgun', 'rifle', 'launcher'];
