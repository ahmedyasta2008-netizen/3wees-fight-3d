// Fighter State Machine, Combat Hitboxes, and Smooth 3D Skeletal Martial-Arts Animations
window.GAME = window.GAME || {};

const ARENA_MIN_X = -6.2;
const ARENA_MAX_X = 6.2;
const GRAVITY = -28;

// Move definitions (duration in sec, active hit window, damage, ikPoints, range, knockback, height)
const MOVES = {
  punch: {
    dur: 0.34, activeStart: 0.10, activeEnd: 0.22,
    dmg: 11, ikPts: 0.5, range: 1.55, kb: 3.4, knockdown: false, low: false, heavy: false, label: 'لكمة'
  },
  kick: {
    dur: 0.46, activeStart: 0.15, activeEnd: 0.30,
    dmg: 16, ikPts: 1.0, range: 1.92, kb: 5.5, knockdown: true, low: false, heavy: true, label: 'ركلة عالية'
  },
  sweep: {
    dur: 0.48, activeStart: 0.14, activeEnd: 0.30,
    dmg: 13, ikPts: 0.5, range: 1.85, kb: 4.2, knockdown: true, low: true, heavy: false, label: 'كنس أرضي'
  },
  flying_kick: {
    dur: 0.50, activeStart: 0.08, activeEnd: 0.40,
    dmg: 19, ikPts: 1.0, range: 2.05, kb: 6.8, knockdown: true, low: false, heavy: true, label: 'ركلة طائرة!'
  },
  special: {
    dur: 0.62, activeStart: 0.14, activeEnd: 0.46,
    dmg: 26, ikPts: 1.0, range: 2.25, kb: 8.2, knockdown: true, low: false, heavy: true, label: 'ضربة قاضية!'
  }
};

function lerp(a, b, t) {
  return a + (b - a) * Math.min(1, t);
}

class Fighter {
  constructor(playerIndex, charId, outfitId, altColor = false) {
    this.playerIndex = playerIndex; // 0 = P1 (left), 1 = P2 (right)
    this.charId = charId;
    this.outfitId = outfitId;
    this.altColor = altColor;

    this.model = window.GAME.createCharacterModel(charId, outfitId, altColor);
    this.bones = this.model.userData.bones;

    // Ground shadow disc for crisp depth perception
    const shadowGeo = new THREE.CircleGeometry(0.62, 20);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });
    this.shadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.03;

    // Special glowing aura ring
    const auraGeo = new THREE.RingGeometry(0.45, 0.72, 24);
    const auraMat = new THREE.MeshBasicMaterial({
      color: playerIndex === 0 ? 0xffd23f : 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0
    });
    this.aura = new THREE.Mesh(auraGeo, auraMat);
    this.aura.rotation.x = -Math.PI / 2;
    this.aura.position.y = 0.06;

    this.reset(playerIndex === 0 ? -2.8 : 2.8, playerIndex === 0 ? 1 : -1);
  }

  reset(startX, facing) {
    this.x = startX;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // +1 faces right, -1 faces left

    this.hp = 100;
    this.maxHp = 100;
    this.meter = 40; // Special meter 0..100
    this.combo = 0;
    this.comboTimer = 0;

    this.state = 'idle'; // idle, walk, crouch, jump, punch, kick, sweep, flying_kick, special, block, hit, knockdown, bow, taunt, victory
    this.stateTime = 0;
    this.stateDur = 0;
    this.hasHitThisMove = false;
    this.invulnTimer = 0;
    this.flashTimer = 0;

    this.animTime = 0;
    this.syncVisuals(0.016);
  }

  isAttacking() {
    return this.state === 'punch' || this.state === 'kick' || this.state === 'sweep' || this.state === 'flying_kick' || this.state === 'special';
  }

  isActionLocked() {
    return this.isAttacking() || this.state === 'hit' || this.state === 'knockdown' || this.state === 'bow' || this.state === 'taunt' || this.state === 'victory';
  }

  startBow() {
    this.state = 'bow';
    this.stateTime = 0;
    this.stateDur = 1.1;
    this.vx = 0;
  }

  startVictory() {
    this.state = 'victory';
    this.stateTime = 0;
    this.stateDur = 99;
    this.vx = 0;
  }

  // Trigger a combat move if allowed
  tryAttack(type, callbacks) {
    if (this.state === 'hit' || this.state === 'knockdown' || this.state === 'bow' || this.state === 'victory') return false;
    if (this.isAttacking()) return false;

    if (type === 'special') {
      if (this.meter < 50) return false;
      this.meter = Math.max(0, this.meter - 50);
      this.vx = this.facing * 6.8;
      if (this.y <= 0.01) this.vy = 4.5;
      window.GAME.SoundFX.playSpecial();
      if (callbacks && callbacks.onSpeak) callbacks.onSpeak(this, 'special');
    } else if (type === 'flying_kick') {
      this.vx = this.facing * 6.4;
      window.GAME.SoundFX.playWhoosh(1.3);
    } else if (type === 'kick') {
      this.vx = this.facing * 1.4;
      window.GAME.SoundFX.playWhoosh(1.0);
    } else if (type === 'sweep') {
      this.vx = this.facing * 1.8;
      window.GAME.SoundFX.playWhoosh(0.8);
    } else {
      this.vx = this.facing * 0.9;
      window.GAME.SoundFX.playWhoosh(1.4);
    }

    const mv = MOVES[type];
    this.state = type;
    this.stateTime = 0;
    this.stateDur = mv.dur;
    this.hasHitThisMove = false;

    // Chance to shout a line on normal attacks too
    if (type !== 'special' && Math.random() < 0.28 && callbacks && callbacks.onSpeak) {
      callbacks.onSpeak(this, 'attack');
    }
    return true;
  }

  tryTaunt(callbacks) {
    if (this.isActionLocked() || this.y > 0.05) return false;
    this.state = 'taunt';
    this.stateTime = 0;
    this.stateDur = 0.72;
    this.vx = 0;
    this.meter = Math.min(100, this.meter + 18);
    if (callbacks && callbacks.onSpeak) callbacks.onSpeak(this, 'taunt', true);
    return true;
  }

  update(dt, input, opponent, canAct, callbacks) {
    this.animTime += dt;
    this.stateTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Auto-face opponent when on ground and not locked
    if (opponent && !this.isActionLocked() && this.y <= 0.01) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    // Handle timed states finishing
    if (this.stateDur > 0 && this.stateTime >= this.stateDur) {
      if (this.state === 'knockdown') {
        this.invulnTimer = 0.45;
        this.state = 'idle';
        this.stateTime = 0;
        this.stateDur = 0;
      } else if (this.state !== 'victory') {
        this.state = this.y > 0.05 ? 'jump' : 'idle';
        this.stateTime = 0;
        this.stateDur = 0;
      }
    }

    // Process player inputs
    if (canAct && input) {
      if (this.y > 0.05) {
        // Airborne: allow flying jump kick!
        if ((input.kick || input.punch) && this.state === 'jump') {
          this.tryAttack('flying_kick', callbacks);
        }
      } else if (!this.isActionLocked()) {
        // Grounded & free
        if (input.special && this.meter >= 50) {
          this.tryAttack('special', callbacks);
        } else if (input.taunt) {
          this.tryTaunt(callbacks);
        } else if (input.kick && input.down) {
          this.tryAttack('sweep', callbacks);
        } else if (input.kick) {
          this.tryAttack('kick', callbacks);
        } else if (input.punch) {
          this.tryAttack('punch', callbacks);
        } else if (input.up) {
          this.vy = 11.4;
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          this.vx = moveDir * 4.4;
          this.state = 'jump';
          this.stateTime = 0;
          this.stateDur = 0;
          window.GAME.SoundFX.playJump();
        } else if (input.down) {
          this.state = 'crouch';
          this.vx = 0;
        } else {
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          if (moveDir !== 0) {
            const speed = this.charId === 'owais' ? 4.5 : 4.2;
            this.vx = moveDir * speed;
            this.state = 'walk';
          } else {
            this.vx = 0;
            this.state = 'idle';
          }
        }
      }
    } else if (!this.isActionLocked() && this.y <= 0.01) {
      this.vx *= 0.8;
      if (Math.abs(this.vx) < 0.05) this.vx = 0;
      if (this.state === 'walk' || this.state === 'crouch') this.state = 'idle';
    }

    // Physics integration
    this.x += this.vx * dt;
    if (this.y > 0 || this.vy > 0) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        if (this.state === 'jump' || this.state === 'flying_kick') {
          this.state = 'idle';
          this.stateTime = 0;
          this.stateDur = 0;
          this.vx = 0;
        }
      }
    } else if (this.isAttacking() || this.state === 'hit' || this.state === 'knockdown' || this.state === 'block') {
      // Ground friction during knockback/attacks
      this.vx *= Math.pow(0.06, dt);
    }

    // Clamp to arena boundaries
    if (this.x < ARENA_MIN_X) this.x = ARENA_MIN_X;
    if (this.x > ARENA_MAX_X) this.x = ARENA_MAX_X;

    // Passive slight meter gain
    if (canAct) this.meter = Math.min(100, this.meter + dt * 3.5);

    // White hit-flash effect on 3D model (arcade impact feedback!)
    this.model.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.emissive) {
        if (this.flashTimer > 0) {
          obj.material.emissive.setHex(0xffffff);
          obj.material.emissiveIntensity = 0.85;
        } else {
          obj.material.emissive.setHex(0x000000);
          obj.material.emissiveIntensity = 0;
        }
      }
    });

    this.syncVisuals(dt);
  }

  // Check if this fighter's active attack hits the opponent
  checkHit(opponent, inputOfOpponent) {
    if (!this.isAttacking() || this.hasHitThisMove) return null;
    if (!opponent || opponent.invulnTimer > 0 || opponent.state === 'knockdown') return null;

    const mv = MOVES[this.state];
    if (!mv) return null;
    if (this.stateTime < mv.activeStart || this.stateTime > mv.activeEnd) return null;

    const dx = opponent.x - this.x;
    const dist = Math.abs(dx);
    const inFront = (dx * this.facing) >= -0.35;
    const dy = Math.abs(opponent.y - this.y);

    if (!inFront || dist > mv.range || dy > 1.55) return null;
    if (mv.low && opponent.y > 0.45) return null; // Jump over sweeps!

    this.hasHitThisMove = true;

    // Check if opponent is blocking (holding Crouch OR holding Back away from attacker)
    const oppHoldingBack = inputOfOpponent && (
      (opponent.facing === 1 && inputOfOpponent.left) ||
      (opponent.facing === -1 && inputOfOpponent.right)
    );
    const oppCanBlock = !opponent.isActionLocked() && opponent.y <= 0.05;
    const blocked = oppCanBlock && (
      (mv.low && opponent.state === 'crouch') ||
      (!mv.low && (oppHoldingBack || opponent.state === 'crouch') && this.state !== 'special')
    );

    return { move: mv, moveName: this.state, blocked };
  }

  applyHit(hitResult, attacker, gameMode, callbacks) {
    const mv = hitResult.move;
    const dir = attacker.facing;

    if (hitResult.blocked) {
      this.state = 'block';
      this.stateTime = 0;
      this.stateDur = 0.22;
      this.vx = dir * (mv.kb * 0.45);
      this.hp = Math.max(1, this.hp - Math.round(mv.dmg * 0.2));
      attacker.meter = Math.min(100, attacker.meter + 6);
      this.meter = Math.min(100, this.meter + 8);
      window.GAME.SoundFX.playBlock();
      return { blocked: true, ko: false };
    }

    // Clean hit!
    this.hp = Math.max(0, this.hp - mv.dmg);
    attacker.meter = Math.min(100, attacker.meter + 14);
    this.meter = Math.min(100, this.meter + 10);
    attacker.combo++;
    attacker.comboTimer = 1.6;
    this.flashTimer = 0.16;

    const isKO = (gameMode === 'arcade' && this.hp <= 0);
    const shouldKnockdown = mv.knockdown || isKO || gameMode === 'classic';

    if (shouldKnockdown) {
      this.state = 'knockdown';
      this.stateTime = 0;
      this.stateDur = isKO ? 99 : 0.92;
      this.vx = dir * mv.kb;
      this.vy = 4.6;
    } else {
      this.state = 'hit';
      this.stateTime = 0;
      this.stateDur = 0.30;
      this.vx = dir * (mv.kb * 0.7);
    }

    window.GAME.SoundFX.playHit(mv.heavy || isKO);

    if (callbacks && callbacks.onSpeak && (shouldKnockdown || Math.random() < 0.45)) {
      callbacks.onSpeak(this, 'hurt');
    }

    return { blocked: false, ko: isKO, ikPts: mv.ikPts, dmg: mv.dmg, heavy: mv.heavy };
  }

  // Export compact state for Online P2P sync
  serialize() {
    return {
      x: Math.round(this.x * 100) / 100,
      y: Math.round(this.y * 100) / 100,
      vx: Math.round(this.vx * 100) / 100,
      vy: Math.round(this.vy * 100) / 100,
      f: this.facing,
      hp: this.hp,
      m: Math.round(this.meter),
      c: this.combo,
      st: this.state,
      stt: Math.round(this.stateTime * 100) / 100,
      std: Math.round(this.stateDur * 100) / 100
    };
  }

  applySerialized(s, dt) {
    this.x = lerp(this.x, s.x, 0.55);
    this.y = lerp(this.y, s.y, 0.55);
    this.vx = s.vx;
    this.vy = s.vy;
    this.facing = s.f;
    this.hp = s.hp;
    this.meter = s.m;
    this.combo = s.c;
    this.state = s.st;
    this.stateTime = s.stt;
    this.stateDur = s.std;
    this.animTime += dt;
    this.syncVisuals(dt);
  }

  // Smooth procedural 3D bone poses for every martial arts state!
  syncVisuals(dt) {
    const b = this.bones;
    const t = this.animTime;
    const st = this.stateTime;
    const dur = Math.max(0.01, this.stateDur);
    const p = Math.min(1, st / dur);
    const smooth = Math.min(1, dt * 18);

    // Position root in 3D world
    this.model.position.set(this.x, this.y, 0);
    // Rotate character to face opponent (+X => +PI/2, -X => -PI/2) with slight 3/4 camera angle
    const targetRotY = this.facing === 1 ? Math.PI * 0.44 : -Math.PI * 0.44;
    this.model.rotation.y = lerp(this.model.rotation.y, targetRotY, smooth);
    this.model.rotation.z = 0;

    // Shadow stays on ground
    this.shadow.position.x = this.x;
    const sScale = Math.max(0.45, 1 - this.y * 0.14);
    this.shadow.scale.set(sScale, sScale, 1);

    // Aura pulses when special is ready or active
    this.aura.position.x = this.x;
    if (this.state === 'special') {
      this.aura.material.opacity = 0.85;
      this.aura.scale.setScalar(1.3 + Math.sin(t * 25) * 0.2);
      this.aura.rotation.z += dt * 10;
    } else if (this.meter >= 50) {
      this.aura.material.opacity = 0.28 + Math.sin(t * 6) * 0.12;
      this.aura.scale.setScalar(1.0);
    } else {
      this.aura.material.opacity = 0;
    }

    // Target bone rotations: [x, y, z]
    const pose = {
      hipsY: 14, hipsRx: 0, hipsRy: 0, hipsRz: 0,
      torso: [0, 0, 0], head: [0, 0, 0],
      armR: [-0.9, 0, -0.25], elbowR: [-1.1, 0, 0],
      armL: [-1.15, 0, 0.25], elbowL: [-1.2, 0, 0],
      thighR: [0.18, 0, -0.08], kneeR: [0.22, 0, 0],
      thighL: [-0.22, 0, 0.08], kneeL: [0.28, 0, 0]
    };

    if (this.state === 'idle') {
      const bob = Math.sin(t * 5.2);
      pose.hipsY = 13.7 + bob * 0.35;
      pose.torso = [0.08, -0.22, 0];
      pose.head = [0, 0.22, 0];
      pose.armR = [-1.0 + bob * 0.08, 0.2, -0.25];
      pose.elbowR = [-1.3, 0, 0];
      pose.armL = [-1.25 - bob * 0.08, -0.2, 0.25];
      pose.elbowL = [-1.15, 0, 0];
      pose.thighR = [0.26, 0, -0.1];
      pose.kneeR = [0.35, 0, 0];
      pose.thighL = [-0.26, 0, 0.1];
      pose.kneeL = [0.35, 0, 0];
    } else if (this.state === 'walk') {
      const w = t * 11;
      pose.hipsY = 13.6 + Math.abs(Math.cos(w)) * 0.6;
      pose.torso = [0.1, Math.sin(w) * 0.12, 0];
      pose.armR = [-0.95 + Math.sin(w) * 0.3, 0, -0.22];
      pose.elbowR = [-1.2, 0, 0];
      pose.armL = [-1.1 - Math.sin(w) * 0.3, 0, 0.22];
      pose.elbowL = [-1.2, 0, 0];
      pose.thighR = [Math.sin(w) * 0.65, 0, -0.06];
      pose.kneeR = [Math.max(0, -Math.cos(w)) * 0.9, 0, 0];
      pose.thighL = [-Math.sin(w) * 0.65, 0, 0.06];
      pose.kneeL = [Math.max(0, Math.cos(w)) * 0.9, 0, 0];
    } else if (this.state === 'crouch' || this.state === 'block') {
      pose.hipsY = 9.4;
      pose.torso = [0.28, 0, 0];
      pose.head = [-0.2, 0, 0];
      pose.armR = [-1.55, 0.45, -0.15];
      pose.elbowR = [-1.45, 0, 0];
      pose.armL = [-1.55, -0.45, 0.15];
      pose.elbowL = [-1.45, 0, 0];
      pose.thighR = [-1.05, 0, -0.15];
      pose.kneeR = [1.75, 0, 0];
      pose.thighL = [-0.95, 0, 0.15];
      pose.kneeL = [1.65, 0, 0];
    } else if (this.state === 'jump') {
      pose.hipsY = 14.2;
      pose.torso = [0.15, 0, 0];
      pose.armR = [-1.4, 0, -0.4];
      pose.elbowR = [-1.0, 0, 0];
      pose.armL = [-1.4, 0, 0.4];
      pose.elbowL = [-1.0, 0, 0];
      pose.thighR = [-0.9, 0, -0.1];
      pose.kneeR = [1.5, 0, 0];
      pose.thighL = [-0.4, 0, 0.1];
      pose.kneeL = [0.9, 0, 0];
    } else if (this.state === 'punch') {
      const ext = Math.sin(p * Math.PI);
      pose.hipsY = 13.5;
      pose.torso = [0.12, -0.55 * ext, 0];
      pose.head = [0, 0.45 * ext, 0];
      pose.armR = [-1.55 * ext - 0.6 * (1 - ext), 0.1, -0.1];
      pose.elbowR = [-0.08 * ext - 1.2 * (1 - ext), 0, 0];
      pose.armL = [-0.4, 0, 0.35];
      pose.elbowL = [-1.4, 0, 0];
      pose.thighR = [-0.35, 0, -0.1];
      pose.kneeR = [0.45, 0, 0];
      pose.thighL = [0.35, 0, 0.1];
      pose.kneeL = [0.35, 0, 0];
    } else if (this.state === 'kick') {
      const ext = Math.sin(p * Math.PI);
      pose.hipsY = 14.0;
      pose.torso = [-0.38 * ext, -0.5 * ext, 0.15 * ext];
      pose.head = [0.2 * ext, 0.4 * ext, 0];
      pose.armR = [-0.6, 0, -0.8 * ext];
      pose.elbowR = [-0.8, 0, 0];
      pose.armL = [-0.8, 0, 0.7 * ext];
      pose.elbowL = [-0.9, 0, 0];
      // High karate kick!
      pose.thighR = [-1.85 * ext, 0, -0.15];
      pose.kneeR = [0.05, 0, 0];
      pose.thighL = [0.15, 0, 0.08];
      pose.kneeL = [0.15, 0, 0];
    } else if (this.state === 'sweep') {
      const ext = Math.sin(p * Math.PI);
      pose.hipsY = 7.6;
      pose.hipsRy = ext * 1.1;
      pose.torso = [0.45, -0.6 * ext, 0];
      pose.armR = [0.4, 0, -0.8];
      pose.armL = [-0.7, 0, 0.6];
      pose.thighR = [-1.35 * ext, 0.4 * ext, -0.5 * ext];
      pose.kneeR = [0.08, 0, 0];
      pose.thighL = [-1.2, 0, 0.2];
      pose.kneeL = [1.9, 0, 0];
    } else if (this.state === 'flying_kick') {
      pose.hipsY = 14.2;
      pose.hipsRx = -0.35;
      pose.torso = [-0.35, -0.3, 0];
      pose.armR = [-0.6, 0, -0.9];
      pose.elbowR = [-0.7, 0, 0];
      pose.armL = [-0.8, 0, 0.9];
      pose.elbowL = [-0.7, 0, 0];
      pose.thighR = [-1.65, 0, -0.1];
      pose.kneeR = [0.05, 0, 0];
      pose.thighL = [-0.7, 0, 0.15];
      pose.kneeL = [1.55, 0, 0];
    } else if (this.state === 'special') {
      // Hurricane Spinning Kick!
      pose.hipsY = 14.8;
      pose.hipsRy = p * Math.PI * 4;
      pose.torso = [-0.25, 0, 0];
      pose.armR = [-0.5, 0, -1.2];
      pose.elbowR = [-0.3, 0, 0];
      pose.armL = [-0.5, 0, 1.2];
      pose.elbowL = [-0.3, 0, 0];
      pose.thighR = [-1.75, 0, -0.25];
      pose.kneeR = [0.05, 0, 0];
      pose.thighL = [-0.5, 0, 0.2];
      pose.kneeL = [1.1, 0, 0];
    } else if (this.state === 'hit') {
      pose.hipsY = 13.4;
      pose.torso = [-0.45, 0.25, 0];
      pose.head = [-0.35, 0, 0];
      pose.armR = [-0.4, 0, -0.7];
      pose.elbowR = [-0.5, 0, 0];
      pose.armL = [-0.4, 0, 0.7];
      pose.elbowL = [-0.5, 0, 0];
      pose.thighR = [0.25, 0, -0.1];
      pose.thighL = [-0.25, 0, 0.1];
    } else if (this.state === 'knockdown') {
      const fall = Math.min(1, st / 0.28);
      const rise = st > 0.65 && this.stateDur < 10 ? (st - 0.65) / 0.27 : 0;
      const k = Math.max(0, fall - rise);
      pose.hipsY = 14 - k * 10.5;
      pose.hipsRx = -1.48 * k;
      pose.torso = [-0.15 * k, 0, 0];
      pose.armR = [-0.3, 0, -0.8 * k];
      pose.elbowR = [-0.2, 0, 0];
      pose.armL = [-0.3, 0, 0.8 * k];
      pose.elbowL = [-0.2, 0, 0];
      pose.thighR = [-0.2 * k, 0, -0.2 * k];
      pose.kneeR = [0.25 * k, 0, 0];
      pose.thighL = [-0.35 * k, 0, 0.2 * k];
      pose.kneeL = [0.35 * k, 0, 0];
    } else if (this.state === 'bow') {
      const bAmt = Math.sin(p * Math.PI);
      pose.hipsY = 13.8;
      pose.torso = [0.75 * bAmt, 0, 0];
      pose.head = [0.2 * bAmt, 0, 0];
      pose.armR = [0.1, 0, -0.12];
      pose.elbowR = [-0.1, 0, 0];
      pose.armL = [0.1, 0, 0.12];
      pose.elbowL = [-0.1, 0, 0];
      pose.thighR = [0, 0, 0];
      pose.kneeR = [0, 0, 0];
      pose.thighL = [0, 0, 0];
      pose.kneeL = [0, 0, 0];
    } else if (this.state === 'taunt' || this.state === 'victory') {
      const pump = Math.sin(t * 9) * 0.22;
      pose.hipsY = 14.1 + Math.abs(pump) * 0.6;
      pose.torso = [-0.1, 0.15, 0];
      pose.head = [-0.1, 0, 0];
      pose.armR = [-2.7 + pump, 0, -0.35];
      pose.elbowR = [-0.4, 0, 0];
      pose.armL = [-2.5 - pump, 0, 0.35];
      pose.elbowL = [-0.4, 0, 0];
      pose.thighR = [0.12, 0, -0.15];
      pose.thighL = [-0.12, 0, 0.15];
    }

    // Apply pose smoothly to bones
    b.hips.position.y = lerp(b.hips.position.y, pose.hipsY, smooth);
    b.hips.rotation.x = lerp(b.hips.rotation.x, pose.hipsRx, smooth);
    b.hips.rotation.y = this.state === 'special' ? pose.hipsRy : lerp(b.hips.rotation.y, pose.hipsRy, smooth);
    b.hips.rotation.z = lerp(b.hips.rotation.z, pose.hipsRz, smooth);

    const applyRot = (bone, arr) => {
      if (!bone) return;
      bone.rotation.x = lerp(bone.rotation.x, arr[0], smooth);
      bone.rotation.y = lerp(bone.rotation.y, arr[1], smooth);
      bone.rotation.z = lerp(bone.rotation.z, arr[2], smooth);
    };
    applyRot(b.torso, pose.torso);
    applyRot(b.head, pose.head);
    applyRot(b.armR, pose.armR);
    applyRot(b.elbowR, pose.elbowR);
    applyRot(b.armL, pose.armL);
    applyRot(b.elbowL, pose.elbowL);
    applyRot(b.thighR, pose.thighR);
    applyRot(b.kneeR, pose.kneeR);
    applyRot(b.thighL, pose.thighL);
    applyRot(b.kneeL, pose.kneeL);
  }
}

window.GAME.Fighter = Fighter;
window.GAME.MOVES = MOVES;
