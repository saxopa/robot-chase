// ============================================
// ROBOT CHASE V11 - CORE
// Orchestrateur. Assemble les mixins modulaires.
// ============================================

import { WEAPONS } from '../config/weapons.js';
import { LightingMixin, LIGHTING } from '../modules/lighting.js';
import { WorldMixin } from '../modules/world.js';
import { EnemiesMixin } from '../modules/enemies.js';
import { CombatMixin } from '../modules/combat.js';
import { HudMixin } from '../modules/hud.js';
import { ControlsMixin } from '../modules/controls.js';
import { WeaponWheelMixin } from '../modules/weaponWheel.js';
import { SettingsMixin } from '../modules/settings.js';
import { ViewmodelMixin } from '../modules/viewmodel.js';

export class RobotChaseGame {
    constructor() {
        this.WEAPONS = structuredClone(WEAPONS);

        this.LEVELS = [
            { name: "District Alpha", bgColor: 0x080812, ambientLight: 0.12, floorColor: 0x151520, buildingColor: 0x252535, buildingCount: 45, mapSize: 550, waves: 5, enemiesPerWave: [5, 7, 10, 14, 18], shooterWave: 4, orbCount: 15, checkpointCount: 6, spawnBoss: false, urbanDecor: 35 },
            { name: "Secteur Omega", bgColor: 0x120808, ambientLight: 0.08, floorColor: 0x1a1010, buildingColor: 0x352020, buildingCount: 55, mapSize: 650, waves: 6, enemiesPerWave: [7, 10, 14, 18, 24, 30], shooterWave: 3, orbCount: 18, checkpointCount: 7, spawnBoss: true, urbanDecor: 45 },
            { name: "Zone Zero", bgColor: 0x050508, ambientLight: 0.04, floorColor: 0x0a0a10, buildingColor: 0x1a1a25, buildingCount: 65, mapSize: 750, waves: 8, enemiesPerWave: [10, 14, 20, 26, 34, 42, 50, 60], shooterWave: 2, orbCount: 22, checkpointCount: 9, spawnBoss: true, urbanDecor: 55 }
        ];

        this.camera = null;
        this.scene = null;
        this.renderer = null;
        this.flashlight = null;

        this.enemies = [];
        this.projectiles = [];
        this.buildings = [];
        this.urbanProps = [];
        this.orbs = [];
        this.powerups = [];
        this.checkpoints = [];
        this.activePowerups = {};

        this.playerBody = new THREE.Object3D();
        this.playerHead = new THREE.Object3D();
        this.playerRadius = 1.5;
        this.baseSpeed = 32;

        this.currentLevel = 0;
        this.currentWave = 0;
        this.waveInProgress = false;
        this.enemiesToSpawn = 0;
        this.enemiesKilledThisWave = 0;
        this.bossSpawned = false;
        this.bossDefeated = false;

        this.health = 100;
        this.maxHealth = 100;
        this.shield = 0;
        this.maxShield = 50;
        this.energy = 0;
        this.maxEnergy = 500;   // V8: débloqué (couvre le ROCKET à 400)
        this.score = 0;
        this.kills = 0;
        this.bossKills = 0;
        this.orbsCollected = 0;
        this.checkpointsReached = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.comboTimer = 0;
        this.shotsFired = 0;
        this.shotsHit = 0;

        this.currentWeapon = 'pistol';
        this.ammo = 15;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.lastShotTime = 0;
        this.isFiring = false;

        this.dashCooldown = 0;
        this.dashDuration = 0;
        this.dashDirection = new THREE.Vector3();
        this.DASH_COOLDOWN = 2.2;
        this.DASH_DURATION = 0.1;
        this.DASH_SPEED = 180;

        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.isLocked = false;
        this.isAiming = false;
        this.flashlightOn = true;
        this.lastTime = performance.now();
        this.gameStarted = false;

        this.gamepadConnected = false;
        this.gamepadIndex = null;

        this.sensitivity = 0.002;
        this.sensitivityAim = 0.0006;
        this.gamepadSensitivity = 2.5;
        this.gamepadDeadzone = 0.12;

        this.minimapCtx = null;

        // V8 - roue d'arme + paramètres
        this.wheelOpen = false;
        this.wheelIndex = 0;
        this._circlePrev = false;
        this._squarePrev = false;
        this.loadSettings();
    }

    init() {
        const level = this.LEVELS[this.currentLevel];

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(level.bgColor);
        this.scene.fog = new THREE.FogExp2(level.bgColor, LIGHTING.fogDensity);

        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.scene.add(this.playerBody);
        this.playerBody.add(this.playerHead);
        this.playerHead.add(this.camera);
        this.playerBody.position.set(0, 2, 0);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.body.appendChild(this.renderer.domElement);

        this.setupLighting();
        this.createWorld();
        this.createUrbanDecor();
        this.createCheckpoints();
        this.spawnOrbs();

        const minimapCanvas = document.getElementById('minimap');
        this.minimapCtx = minimapCanvas.getContext('2d');
        minimapCanvas.width = 160;
        minimapCanvas.height = 160;

        this.setupControls();
        this.setupSettings();
        this.setupViewmodel();
        this.updateUI();
        this.updateWeaponUI();
        this.updateLevelDisplay();
        this.updateObjectivesUI();

        this.animate();
    }

    nextLevel() {
        this.currentLevel++;
        if (this.currentLevel >= this.LEVELS.length) {
            alert('FÉLICITATIONS! Tous les niveaux terminés!');
            this.currentLevel = 0;
        }
        this.restartGame();
    }

    restartGame() { location.reload(); }

    startGame() {
        document.body.requestPointerLock();
        if (!this.gameStarted) {
            this.gameStarted = true;
            setTimeout(() => this.startWave(), 1200);
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    getSpeed() {
        return this.activePowerups.speed ? this.baseSpeed * 1.6 : this.baseSpeed;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const now = performance.now();
        const delta = Math.min((now - this.lastTime) / 1000, 0.1);
        this.lastTime = now;

        this.updateMenuGamepad(); // navigation menus 100% manette

        if (this.isLocked && this.health > 0) {
            // V11: pause logique quand un menu est ouvert (params / roue d'arme)
            const menuPause = this.settingsOpen || this.wheelOpen;

            // Input manette toujours actif (auto-guarde roue/menu en interne)
            this.handleGamepad(delta);

            if (!menuPause) {
                const dir = new THREE.Vector3();
                if (this.moveForward) dir.z -= 1;
                if (this.moveBackward) dir.z += 1;
                if (this.moveLeft) dir.x -= 1;
                if (this.moveRight) dir.x += 1;

                if (dir.length() > 0 && this.dashDuration <= 0) {
                    dir.normalize().applyEuler(this.playerBody.rotation);
                    this.moveWithCollision(dir.x * this.getSpeed() * delta, dir.z * this.getSpeed() * delta);
                }

                this.updateDash(delta);

                if (this.isFiring && this.WEAPONS[this.currentWeapon].auto) this.shoot();

                if (this.isReloading) {
                    this.reloadTimer -= delta;
                    if (this.reloadTimer <= 0) this.finishReload();
                }

                this.updateEnemies(delta, now);

                this.updateProjectiles(delta);
                this.checkCollectibles();

                if (this.comboTimer > 0) {
                    this.comboTimer -= delta;
                    if (this.comboTimer <= 0) { this.combo = 0; this.updateComboDisplay(); }
                }

                for (const t in this.activePowerups) {
                    this.activePowerups[t] -= delta;
                    if (this.activePowerups[t] <= 0) delete this.activePowerups[t];
                }

                this.orbs.forEach((o, i) => {
                    o.position.y = 2.2 + Math.sin(now * 0.003 + i) * 0.4;
                    o.rotation.y += delta * 2.2;
                });

                this.powerups.forEach((p, i) => {
                    p.rotation.y += delta * 3.2;
                    p.rotation.x += delta * 2.2;
                    p.position.y = 2.2 + Math.sin(now * 0.004 + i) * 0.3;
                });

                this.checkpoints.forEach(cp => {
                    if (!cp.userData.reached) cp.children[0].rotation.z += delta * 1.1;
                });

                this.flashlight.visible = this.flashlightOn;
                if (this.flashlightOn) this.flashlight.intensity = LIGHTING.flashlightIntensity + Math.sin(now * 0.008) * 0.18;
            }

            this.updateViewmodel(delta, menuPause);
            this.updateUI();
            this.updateMinimap();

            // Indicateur de pause menu
            const pe = document.getElementById('pause-indicator');
            if (pe) pe.classList.toggle('visible', menuPause);
        }

        this.renderer.render(this.scene, this.camera);
    }
}

Object.assign(
    RobotChaseGame.prototype,
    LightingMixin,
    WorldMixin,
    EnemiesMixin,
    CombatMixin,
    HudMixin,
    ControlsMixin,
    WeaponWheelMixin,
    SettingsMixin,
    ViewmodelMixin
);
