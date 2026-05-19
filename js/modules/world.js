// ============================================
// V7 - WORLD (décor, collisions, collectibles)
// ============================================

export const WorldMixin = {
    createWorld() {
        const level = this.LEVELS[this.currentLevel];

        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(2500, 2500),
            new THREE.MeshLambertMaterial({ color: level.floorColor })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);

        const gridMat = new THREE.LineBasicMaterial({ color: 0x002222, transparent: true, opacity: 0.35 });
        const gridPoints = [];
        for (let i = -level.mapSize; i <= level.mapSize; i += 25) {
            gridPoints.push(-level.mapSize, 0.05, i, level.mapSize, 0.05, i);
            gridPoints.push(i, 0.05, -level.mapSize, i, 0.05, level.mapSize);
        }
        const gridGeo = new THREE.BufferGeometry();
        gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
        this.scene.add(new THREE.LineSegments(gridGeo, gridMat));

        for (let i = 0; i < level.buildingCount; i++) {
            this.createBuilding();
        }
    },

    createBuilding() {
        const level = this.LEVELS[this.currentLevel];
        const width = 14 + Math.random() * 30;
        const height = 30 + Math.random() * 90;
        const depth = 14 + Math.random() * 30;

        const geo = new THREE.BoxGeometry(width, height, depth);
        const mat = new THREE.MeshLambertMaterial({ color: level.buildingColor });
        const building = new THREE.Mesh(geo, mat);
        building.castShadow = true;
        building.receiveShadow = true;

        let posX, posZ, valid = false;
        for (let attempt = 0; attempt < 60 && !valid; attempt++) {
            posX = (Math.random() - 0.5) * level.mapSize * 0.9;
            posZ = (Math.random() - 0.5) * level.mapSize * 0.9;
            if (Math.sqrt(posX * posX + posZ * posZ) < 55) continue; // V10: arène centrale dégagée

            valid = true;
            for (const b of this.buildings) {
                const dx = Math.abs(posX - b.position.x);
                const dz = Math.abs(posZ - b.position.z);
                if (dx < (width + b.userData.width) / 2 + 10 && dz < (depth + b.userData.depth) / 2 + 10) {
                    valid = false;
                    break;
                }
            }
        }

        if (!valid) return;

        building.position.set(posX, height / 2, posZ);
        building.userData = { width, depth, minX: posX - width / 2, maxX: posX + width / 2, minZ: posZ - depth / 2, maxZ: posZ + depth / 2 };

        const windowMat = new THREE.MeshBasicMaterial({ color: 0xffff88, transparent: true, opacity: 0.7 });
        for (let y = 6; y < height - 4; y += 6) {
            for (let x = -width / 2 + 4; x < width / 2 - 4; x += 5) {
                if (Math.random() > 0.35) {
                    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.8), windowMat);
                    win.position.set(x, y - height / 2, depth / 2 + 0.1);
                    building.add(win);
                }
            }
        }

        this.buildings.push(building);
        this.scene.add(building);
    },

    createUrbanDecor() {
        const level = this.LEVELS[this.currentLevel];
        for (let i = 0; i < level.urbanDecor; i++) {
            const type = Math.random();
            if (type < 0.25) this.createLampPost();
            else if (type < 0.5) this.createCar();
            else if (type < 0.7) this.createContainer();
            else if (type < 0.85) this.createBarrier();
            else this.createTrashBin();
        }
    },

    createLampPost() {
        const pos = this.findValidPosition(2);
        if (!pos) return;

        const group = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 9, 8), new THREE.MeshLambertMaterial({ color: 0x333333 }));
        pole.position.y = 4.5;
        group.add(pole);

        const head = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.7), new THREE.MeshLambertMaterial({ color: 0x222222 }));
        head.position.set(0, 9, 0);
        group.add(head);

        const lightBulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffaa44 }));
        lightBulb.position.set(0, 8.7, 0);
        group.add(lightBulb);

        const light = new THREE.PointLight(0xffaa44, 1, 30);
        light.position.set(0, 8.5, 0);
        group.add(light);

        group.position.set(pos.x, 0, pos.z);
        group.userData = { isDecor: true, radius: 1 };
        this.urbanProps.push(group);
        this.scene.add(group);
    },

    createCar() {
        const pos = this.findValidPosition(5);
        if (!pos) return;

        const colors = [0x990000, 0x000099, 0x333333, 0x999999, 0x006600, 0x996600];
        const color = colors[Math.floor(Math.random() * colors.length)];

        const group = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.3, 2.4), new THREE.MeshLambertMaterial({ color }));
        body.position.y = 0.85;
        group.add(body);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1, 2.2), new THREE.MeshLambertMaterial({ color }));
        roof.position.set(-0.3, 1.9, 0);
        group.add(roof);

        const glassMat = new THREE.MeshBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0.6 });
        const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.8), glassMat);
        frontGlass.position.set(1.2, 1.7, 0);
        frontGlass.rotation.y = Math.PI / 2;
        frontGlass.rotation.x = 0.2;
        group.add(frontGlass);

        const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.32, 12);
        const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
        [[-1.4, 0.38, 1.25], [-1.4, 0.38, -1.25], [1.4, 0.38, 1.25], [1.4, 0.38, -1.25]].forEach(([x, y, z]) => {
            const wheel = new THREE.Mesh(wheelGeo, wheelMat);
            wheel.position.set(x, y, z);
            wheel.rotation.x = Math.PI / 2;
            group.add(wheel);
        });

        group.position.set(pos.x, 0, pos.z);
        group.rotation.y = Math.random() * Math.PI * 2;
        group.userData = { isDecor: true, radius: 3 };
        this.urbanProps.push(group);
        this.scene.add(group);
    },

    createContainer() {
        const pos = this.findValidPosition(4);
        if (!pos) return;

        const colors = [0x884400, 0x004488, 0x448800, 0x880044];
        const container = new THREE.Mesh(
            new THREE.BoxGeometry(7, 3.5, 2.8),
            new THREE.MeshLambertMaterial({ color: colors[Math.floor(Math.random() * colors.length)] })
        );
        container.position.set(pos.x, 1.75, pos.z);
        container.rotation.y = Math.random() * Math.PI * 2;
        container.userData = { isDecor: true, radius: 4 };
        this.urbanProps.push(container);
        this.scene.add(container);
    },

    createBarrier() {
        const pos = this.findValidPosition(2);
        if (!pos) return;

        const group = new THREE.Group();
        const barrierMat = new THREE.MeshLambertMaterial({ color: 0xff6600 });

        for (let i = 0; i < 4; i++) {
            const barrier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.45), barrierMat);
            barrier.position.set(i * 1.7 - 2.5, 0.45, 0);
            group.add(barrier);
        }

        group.position.set(pos.x, 0, pos.z);
        group.rotation.y = Math.random() * Math.PI;
        group.userData = { isDecor: true, radius: 3 };
        this.urbanProps.push(group);
        this.scene.add(group);
    },

    createTrashBin() {
        const pos = this.findValidPosition(1.5);
        if (!pos) return;

        const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.3, 12), new THREE.MeshLambertMaterial({ color: 0x2a4a2a }));
        bin.position.set(pos.x, 0.65, pos.z);
        bin.userData = { isDecor: true, radius: 0.8 };
        this.urbanProps.push(bin);
        this.scene.add(bin);
    },

    findValidPosition(radius) {
        const level = this.LEVELS[this.currentLevel];
        for (let attempt = 0; attempt < 35; attempt++) {
            const x = (Math.random() - 0.5) * level.mapSize * 0.85;
            const z = (Math.random() - 0.5) * level.mapSize * 0.85;

            if (Math.sqrt(x * x + z * z) < 50) continue; // V10: décor hors arène
            if (this.isInsideBuilding(x, z, radius + 4)) continue;

            let valid = true;
            for (const prop of this.urbanProps) {
                const dist = Math.sqrt((x - prop.position.x) ** 2 + (z - prop.position.z) ** 2);
                if (dist < radius + (prop.userData.radius || 2) + 2.5) { valid = false; break; }
            }
            if (valid) return { x, z };
        }
        return null;
    },

    createCheckpoints() {
        const level = this.LEVELS[this.currentLevel];

        for (let i = 0; i < level.checkpointCount; i++) {
            const angle = (i / level.checkpointCount) * Math.PI * 2;
            const radius = level.mapSize * (0.22 + Math.random() * 0.15);
            let x = Math.cos(angle) * radius;
            let z = Math.sin(angle) * radius;

            for (let a = 0; a < 12; a++) {
                if (!this.isInsideBuilding(x, z, 9)) break;
                x += (Math.random() - 0.5) * 30;
                z += (Math.random() - 0.5) * 30;
            }

            const cp = this.createCheckpointMesh(x, z, i);
            this.checkpoints.push(cp);
            this.scene.add(cp);
        }
    },

    createCheckpointMesh(x, z, index) {
        const group = new THREE.Group();

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(5.5, 0.55, 8, 32),
            new THREE.MeshBasicMaterial({ color: 0x00ff00 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 4.5;
        group.add(ring);

        const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.35, 0.7, 22, 8),
            new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.22 })
        );
        pillar.position.y = 11;
        group.add(pillar);

        const light = new THREE.PointLight(0x00ff00, 0.8, 28);
        light.position.y = 4.5;
        group.add(light);

        group.position.set(x, 0, z);
        group.userData = { position: new THREE.Vector3(x, 0, z), reached: false, index };
        return group;
    },

    spawnOrbs() {
        const level = this.LEVELS[this.currentLevel];
        for (let i = 0; i < level.orbCount; i++) {
            this.createOrb();
        }
    },

    createOrb() {
        const level = this.LEVELS[this.currentLevel];
        const orb = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.8, 1),
            new THREE.MeshBasicMaterial({ color: 0x00ff88 })
        );

        const halo = new THREE.Mesh(
            new THREE.SphereGeometry(1.2, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.18 })
        );
        orb.add(halo);
        orb.add(new THREE.PointLight(0x00ff88, 0.5, 14));

        let x, z;
        for (let a = 0; a < 35; a++) {
            x = (Math.random() - 0.5) * level.mapSize * 0.75;
            z = (Math.random() - 0.5) * level.mapSize * 0.75;
            if (!this.isInsideBuilding(x, z, 2.5)) break;
        }

        orb.position.set(x, 2.2, z);
        orb.userData = { type: 'orb', energyValue: 6 };
        this.orbs.push(orb);
        this.scene.add(orb);
    },

    isInsideBuilding(x, z, margin = 0) {
        for (const b of this.buildings) {
            const d = b.userData;
            if (x > d.minX - margin && x < d.maxX + margin && z > d.minZ - margin && z < d.maxZ + margin) {
                return true;
            }
        }
        return false;
    },

    checkCollision(x, z) {
        return this.isInsideBuilding(x, z, this.playerRadius);
    },

    moveWithCollision(dx, dz) {
        const x = this.playerBody.position.x, z = this.playerBody.position.z;
        if (!this.checkCollision(x + dx, z + dz)) {
            this.playerBody.position.x += dx;
            this.playerBody.position.z += dz;
        } else if (!this.checkCollision(x + dx, z)) {
            this.playerBody.position.x += dx;
        } else if (!this.checkCollision(x, z + dz)) {
            this.playerBody.position.z += dz;
        }
    },

    findValidSpawnPosition(minDist, maxDist) {
        const level = this.LEVELS[this.currentLevel];
        for (let a = 0; a < 70; a++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = minDist + Math.random() * (maxDist - minDist);
            let x = this.playerBody.position.x + Math.cos(angle) * dist;
            let z = this.playerBody.position.z + Math.sin(angle) * dist;
            const half = level.mapSize / 2 - 20;
            x = Math.max(-half, Math.min(half, x));
            z = Math.max(-half, Math.min(half, z));
            if (!this.isInsideBuilding(x, z, 5)) return { x, z };
        }
        return { x: (Math.random() - 0.5) * 100, z: (Math.random() - 0.5) * 100 };
    },

    spawnPowerup(pos) {
        const types = ['health', 'shield', 'speed', 'damage'];
        const type = types[Math.floor(Math.random() * types.length)];
        const colors = { health: 0xff0000, shield: 0x0099ff, speed: 0x00ffff, damage: 0xffff00 };

        const powerup = new THREE.Mesh(
            new THREE.OctahedronGeometry(1.4),
            new THREE.MeshBasicMaterial({ color: colors[type] })
        );
        powerup.add(new THREE.PointLight(colors[type], 0.7, 17));
        powerup.position.copy(pos);
        powerup.position.y = 2.2;
        powerup.userData = { type };

        this.powerups.push(powerup);
        this.scene.add(powerup);
    },

    collectPowerup(powerup) {
        const type = powerup.userData.type;
        switch (type) {
            case 'health': this.health = Math.min(this.maxHealth, this.health + 40); break;
            case 'shield': this.shield = Math.min(this.maxShield, this.shield + 35); break;
            case 'speed': this.activePowerups.speed = 14; break;
            case 'damage': this.activePowerups.damage = 14; break;
        }
        this.score += 80;
        this.createExplosion(powerup.position, 10, '#ffffff');
        this.scene.remove(powerup);
        this.powerups = this.powerups.filter(p => p !== powerup);
        this.updateUI();
    },

    checkCollectibles() {
        const pos = this.playerBody.position;

        for (let i = this.orbs.length - 1; i >= 0; i--) {
            if (pos.distanceTo(this.orbs[i].position) < 4) {
                this.energy = Math.min(this.maxEnergy, this.energy + this.orbs[i].userData.energyValue);
                this.orbsCollected++;
                this.scene.remove(this.orbs[i]);
                this.orbs.splice(i, 1);
                this.createExplosion(pos, 7, '#00ff88');
                setTimeout(() => this.createOrb(), 7000);
                this.checkObjectives();
            }
        }

        for (let i = this.powerups.length - 1; i >= 0; i--) {
            if (pos.distanceTo(this.powerups[i].position) < 4) {
                this.collectPowerup(this.powerups[i]);
            }
        }

        for (const cp of this.checkpoints) {
            if (!cp.userData.reached && pos.distanceTo(cp.userData.position) < 8) {
                cp.userData.reached = true;
                this.checkpointsReached++;
                this.score += 850;
                cp.children.forEach(c => {
                    if (c.material) {
                        c.material.color?.setHex(0x333333);
                        if (c.material.opacity !== undefined) c.material.opacity = 0.1;
                    }
                    if (c.isLight) c.intensity = 0.15;
                });
                this.createExplosion(cp.position, 22, '#00ff00');
                this.checkObjectives();
            }
        }
    }
};
