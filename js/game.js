// Main 3D Fighting Game Controller, Renderer, Particles, Speech Bubbles & UI
(function () {
  const G = window.GAME;
  const { CHARACTERS, OUTFITS, STAGES, VoiceEngine, SoundFX, Fighter, FighterAI, OnlineManager } = G;

  // ================= GAME CONFIGURATION STATE =================
  const state = {
    screen: 'menu', // menu, online, select, vs, fight, victory
    mode: 'local',  // local, cpu, online
    rule: 'arcade', // arcade (HP) or classic (IK points)
    cpuDiff: 'medium',
    stageId: 'alley',
    p1: { char: 'owais', outfit: 'original' },
    p2: { char: 'sakartah', outfit: 'original' },

    // Match runtime
    round: 1,
    p1Rounds: 0,
    p2Rounds: 0,
    p1Points: 0, // For Classic IK mode (0, 0.5, 1, 1.5, 2)
    p2Points: 0,
    timer: 60,
    phase: 'intro', // intro, fight, pointPause, roundEnd, matchEnd
    phaseTimer: 0,
    hitstop: 0,
    shake: 0,
    winnerIdx: -1
  };

  // ================= MAIN THREE.JS ARENA SCENE =================
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 2.55, 10.6);
  camera.lookAt(0, 1.25, 0);

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b2f5c, 0.85);
  scene.add(hemiLight);
  const dirLight = new THREE.DirectionalLight(0xfff4d6, 0.95);
  dirLight.position.set(5, 11, 7);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.left = -9;
  dirLight.shadow.camera.right = 9;
  dirLight.shadow.camera.top = 7;
  dirLight.shadow.camera.bottom = -3;
  scene.add(dirLight);
  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.35);
  rimLight.position.set(-6, 5, -6);
  scene.add(rimLight);

  let currentStage = null;
  let fighter1 = null;
  let fighter2 = null;
  let referee = null;
  let refArmTarget = 0; // -1 point left, 0 neutral, +1 point right, 2 both up, 3 hands-on-head SHOCK!
  let refPoseTimer = 0;
  let ai = null;

  // 3D Impact Particles
  const particles = [];
  const pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color });
      const m = new THREE.Mesh(pGeo, mat);
      m.position.set(x, y, (Math.random() - 0.5) * 0.4);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.5;
      scene.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 1.8,
        vz: (Math.random() - 0.5) * 3,
        life: 0.32 + Math.random() * 0.25
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 6;
      p.mesh.scale.setScalar(Math.max(0.05, p.life * 2.2));
    }
  }

  function loadArenaEntities() {
    // Clear old stage & fighters
    if (currentStage) scene.remove(currentStage.group);
    if (fighter1) { scene.remove(fighter1.model, fighter1.shadow, fighter1.aura); }
    if (fighter2) { scene.remove(fighter2.model, fighter2.shadow, fighter2.aura); }
    if (referee) { scene.remove(referee); }

    currentStage = G.buildStage(state.stageId, scene);

    const sameCharSameOutfit = (state.p1.char === state.p2.char && state.p1.outfit === state.p2.outfit);
    fighter1 = new Fighter(0, state.p1.char, state.p1.outfit, false);
    fighter2 = new Fighter(1, state.p2.char, state.p2.outfit, sameCharSameOutfit);
    scene.add(fighter1.model, fighter1.shadow, fighter1.aura);
    scene.add(fighter2.model, fighter2.shadow, fighter2.aura);

    // International Karate Referee standing in background center-right
    referee = G.createRefereeModel();
    referee.position.set(0, 0, -2.5);
    scene.add(referee);
    refArmTarget = 0;
  }

  // Initial decorative arena for menu background
  loadArenaEntities();

  // ================= 3D CHARACTER SELECT PREVIEWS =================
  const previews = [null, null];
  function initPreview(idx, canvasId) {
    const cv = document.getElementById(canvasId);
    const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    ren.outputEncoding = THREE.sRGBEncoding;
    const sc = new THREE.Scene();
    const cm = new THREE.PerspectiveCamera(32, 1.6, 0.1, 30);
    cm.position.set(0, 1.25, 3.8);
    cm.lookAt(0, 0.95, 0);
    sc.add(new THREE.HemisphereLight(0xffffff, 0x3b2f5c, 1.0));
    const dl = new THREE.DirectionalLight(0xffe9b5, 0.9);
    dl.position.set(2, 4, 3);
    sc.add(dl);
    previews[idx] = { canvas: cv, renderer: ren, scene: sc, camera: cm, model: null, angle: idx === 0 ? 0.35 : -0.35 };
  }
  initPreview(0, 'preview-p1');
  initPreview(1, 'preview-p2');

  function refreshPreviewModel(idx) {
    const pr = previews[idx];
    if (!pr) return;
    if (pr.model) pr.scene.remove(pr.model);
    const cfg = idx === 0 ? state.p1 : state.p2;
    const alt = idx === 1 && state.p1.char === state.p2.char && state.p1.outfit === state.p2.outfit;
    pr.model = G.createCharacterModel(cfg.char, cfg.outfit, alt);
    pr.scene.add(pr.model);

    // Show a signature quote for this character
    const quoteEl = document.getElementById(idx === 0 ? 'p1-quote' : 'p2-quote');
    quoteEl.textContent = '«' + VoiceEngine.pickLine(cfg.char, 'intro') + '»';
    const titleEl = document.getElementById(idx === 0 ? 'p1-char-title' : 'p2-char-title');
    titleEl.textContent = CHARACTERS[cfg.char].title;
  }

  // ================= SPEECH BUBBLES (3D -> 2D PROJECTION) =================
  const bubbles = {
    p1: { el: document.getElementById('bubble-p1'), timer: 0 },
    p2: { el: document.getElementById('bubble-p2'), timer: 0 },
    ref: { el: document.getElementById('bubble-ref'), timer: 0 }
  };

  function showBubble(key, text, duration = 2.0) {
    const b = bubbles[key];
    if (!b) return;
    b.el.textContent = text;
    b.el.classList.remove('show');
    void b.el.offsetWidth;
    b.el.classList.add('show');
    b.timer = duration;
  }

  function speakFighter(fighter, category, forceVoice = false) {
    const line = VoiceEngine.pickLine(fighter.charId, category);
    const key = fighter.playerIndex === 0 ? 'p1' : 'p2';
    showBubble(key, line, 2.1);
    VoiceEngine.speak(line, fighter.charId, forceVoice);
    // Sync speech bubble to guest in online mode
    if (state.mode === 'online' && OnlineManager.role === 'host') {
      OnlineManager.send('event', { kind: 'speak', idx: fighter.playerIndex, text: line, charId: fighter.charId });
    }
  }

  function speakReferee(text, armMode = 2) {
    showBubble('ref', 'عرجة: ' + text, 2.2);
    refArmTarget = armMode;
    refPoseTimer = 1.9;
    if (state.mode === 'online' && OnlineManager.role === 'host') {
      OnlineManager.send('event', { kind: 'ref', text, armMode });
    }
  }

  function triggerRefShock() {
    const lines = G.DIALOGUE.referee.lines || G.DIALOGUE.referee.shock;
    const line = lines[Math.floor(Math.random() * lines.length)];
    speakReferee(line, 3); // 3 = BOTH HANDS ON HEAD IN SHOCK!
    VoiceEngine.speak(line, 'referee', false);
  }

  // Yellow Special Move Callout (like Khena'a "دفعة أسمنت" / "دعوة أم")
  const specialCalloutEl = document.getElementById('special-callout');
  let specialCalloutTimer = 0;
  function showSpecialCallout(charId) {
    const text = (G.DIALOGUE.specialNames && G.DIALOGUE.specialNames[charId]) || 'ضربة قاضية! 💥';
    specialCalloutEl.textContent = text;
    specialCalloutEl.classList.add('show');
    specialCalloutTimer = 1.25;
    if (state.mode === 'online' && OnlineManager.role === 'host') {
      OnlineManager.send('event', { kind: 'special', charId });
    }
  }

  function projectToScreen(x, y, z) {
    const v = new THREE.Vector3(x, y, z);
    v.project(camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight
    };
  }

  function updateBubbles(dt) {
    for (const [k, b] of Object.entries(bubbles)) {
      if (b.timer > 0) {
        b.timer -= dt;
        if (b.timer <= 0) b.el.classList.remove('show');
      }
      if (b.timer > 0) {
        let pos;
        if (k === 'p1' && fighter1) pos = projectToScreen(fighter1.x, fighter1.y + 2.25, 0);
        else if (k === 'p2' && fighter2) pos = projectToScreen(fighter2.x, fighter2.y + 2.25, 0);
        else if (k === 'ref' && referee) pos = projectToScreen(referee.position.x, 2.25, referee.position.z);
        if (pos) {
          b.el.style.left = Math.max(90, Math.min(window.innerWidth - 90, pos.x)) + 'px';
          b.el.style.top = Math.max(85, pos.y) + 'px';
        }
      }
    }
  }

  // Banner helper
  const bannerEl = document.getElementById('banner');
  let bannerTimer = 0;
  function showBanner(text, dur = 1.4) {
    bannerEl.textContent = text;
    bannerEl.classList.add('show');
    bannerTimer = dur;
  }

  // ================= KEYBOARD + MOBILE MULTI-TOUCH INPUT SYSTEM =================
  const keys = {};
  const justPressed = {};
  const touchHeld = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false, taunt: false };
  const touchJust = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false, taunt: false };

  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  let showTouchControls = isTouchDevice;
  const touchControlsEl = document.getElementById('touch-controls');

  function syncTouchVisibility() {
    if (!touchControlsEl) return;
    touchControlsEl.classList.toggle('hidden', !showTouchControls || state.screen !== 'fight');
  }

  // Bind multi-touch pointer events to every on-screen gamepad button
  document.querySelectorAll('#touch-controls .t-btn').forEach((btn) => {
    const act = btn.dataset.act;
    const press = (e) => {
      e.preventDefault();
      SoundFX.ensure();
      if (!touchHeld[act]) touchJust[act] = true;
      touchHeld[act] = true;
      btn.classList.add('pressed');
    };
    const release = (e) => {
      e.preventDefault();
      touchHeld[act] = false;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  function readP1Input(singlePlayerMode = false) {
    return {
      left: !!(keys.KeyA || touchHeld.left || (singlePlayerMode && keys.ArrowLeft)),
      right: !!(keys.KeyD || touchHeld.right || (singlePlayerMode && keys.ArrowRight)),
      up: !!(justPressed.KeyW || touchJust.up || (singlePlayerMode && justPressed.ArrowUp)),
      down: !!(keys.KeyS || touchHeld.down || (singlePlayerMode && keys.ArrowDown)),
      punch: !!(justPressed.KeyF || touchJust.punch || (singlePlayerMode && justPressed.KeyJ)),
      kick: !!(justPressed.KeyG || touchJust.kick || (singlePlayerMode && justPressed.KeyK)),
      special: !!(justPressed.KeyH || touchJust.special || (singlePlayerMode && justPressed.KeyL)),
      taunt: !!(justPressed.KeyT || touchJust.taunt || (singlePlayerMode && justPressed.KeyU))
    };
  }

  function readP2Input() {
    return {
      left: !!keys.ArrowLeft,
      right: !!keys.ArrowRight,
      up: !!justPressed.ArrowUp,
      down: !!keys.ArrowDown,
      punch: !!(justPressed.KeyJ || justPressed.Numpad1),
      kick: !!(justPressed.KeyK || justPressed.Numpad2),
      special: !!(justPressed.KeyL || justPressed.Numpad3),
      taunt: !!(justPressed.KeyU || justPressed.Numpad0)
    };
  }

  function clearJustPressed() {
    for (const k in justPressed) justPressed[k] = false;
    for (const k in touchJust) touchJust[k] = false;
  }

  // ================= MATCH FLOW & SCORING =================
  function startMatch() {
    SoundFX.ensure();
    SoundFX.startBGM();
    loadArenaEntities();
    state.round = 1;
    state.p1Rounds = 0;
    state.p2Rounds = 0;
    state.winnerIdx = -1;
    ai = state.mode === 'cpu' ? new FighterAI(state.cpuDiff) : null;

    // Show Split-Screen VS Splash (like Khena'a video!)
    const p1Out = OUTFITS.find(o => o.id === state.p1.outfit)?.name || '';
    const p2Out = OUTFITS.find(o => o.id === state.p2.outfit)?.name || '';
    document.getElementById('vs-p1-name').textContent = CHARACTERS[state.p1.char].name;
    document.getElementById('vs-p2-name').textContent = CHARACTERS[state.p2.char].name;
    document.getElementById('vs-p1-outfit').textContent = p1Out;
    document.getElementById('vs-p2-outfit').textContent = p2Out;
    document.getElementById('vs-p1-quote').textContent = '«' + VoiceEngine.pickLine(state.p1.char, 'intro') + '»';
    document.getElementById('vs-p2-quote').textContent = '«' + VoiceEngine.pickLine(state.p2.char, 'intro') + '»';
    SoundFX.playGong();
    showScreen('vs');

    setTimeout(() => {
      if (state.screen !== 'vs') return;
      showScreen('fight');
      updateControlsBar();
      updateHUDStatic();
      beginRound();
    }, 1750);
  }

  function beginRound() {
    state.p1Points = 0;
    state.p2Points = 0;
    state.timer = 60;
    state.phase = 'intro';
    state.phaseTimer = 1.65;

    fighter1.reset(-2.8, 1);
    fighter2.reset(2.8, -1);
    fighter1.startBow();
    fighter2.startBow();

    showBanner('الجولة ' + state.round, 1.2);
    speakReferee(G.DIALOGUE.referee.ready, 0);
    SoundFX.playGong();

    // Opening trash talk from both characters!
    setTimeout(() => {
      if (state.screen === 'fight' && state.phase === 'intro') {
        speakFighter(fighter1, 'intro', true);
      }
    }, 350);
    setTimeout(() => {
      if (state.screen === 'fight') {
        speakFighter(fighter2, 'intro', false);
      }
    }, 1050);

    updateHUDDynamic();
  }

  function awardRoundWin(winnerIndex, reasonText) {
    if (winnerIndex === 0) state.p1Rounds++;
    else if (winnerIndex === 1) state.p2Rounds++;

    const wFighter = winnerIndex === 0 ? fighter1 : fighter2;
    if (wFighter) {
      wFighter.startVictory();
      speakFighter(wFighter, 'win', true);
    }
    SoundFX.playPoint(true);
    showBanner(reasonText, 2.0);
    speakReferee(winnerIndex === 0 ? CHARACTERS[state.p1.char].name + '!' : CHARACTERS[state.p2.char].name + '!', winnerIndex === 0 ? -1 : 1);

    // Best of 3 rounds (first to 2)
    if (state.p1Rounds >= 2 || state.p2Rounds >= 2) {
      state.winnerIdx = state.p1Rounds >= 2 ? 0 : 1;
      state.phase = 'matchEnd';
      state.phaseTimer = 2.4;
    } else {
      state.phase = 'roundEnd';
      state.phaseTimer = 2.4;
    }
    updateHUDDynamic();
  }

  function handleHitEvent(attacker, defender, hitRes, callbacks) {
    const res = defender.applyHit(hitRes, attacker, state.rule, callbacks);
    const midX = (attacker.x + defender.x) * 0.5;
    const midY = Math.max(attacker.y, defender.y) + 1.2;

    if (res.blocked) {
      spawnParticles(midX, midY, 0x38bdf8, 8);
      state.hitstop = 0.04;
      if (state.mode === 'online' && OnlineManager.role === 'host') {
        OnlineManager.send('event', { kind: 'fx', x: midX, y: midY, c: 0x38bdf8, s: 0 });
      }
      return;
    }

    // Impact sparks & juice!
    const sparkColor = attacker.state === 'special' ? 0xfde047 : (attacker.playerIndex === 0 ? 0xff4d6d : 0x38bdf8);
    spawnParticles(midX, midY, sparkColor, res.heavy ? 22 : 13);
    state.hitstop = res.heavy ? 0.085 : 0.045;
    state.shake = res.heavy ? 0.28 : 0.12;

    if (attacker.state === 'special') {
      showSpecialCallout(attacker.charId);
      triggerRefShock();
    } else if (state.rule === 'arcade' && !res.ko && (res.heavy || Math.random() < 0.35)) {
      triggerRefShock();
    }

    if (state.mode === 'online' && OnlineManager.role === 'host') {
      OnlineManager.send('event', { kind: 'fx', x: midX, y: midY, c: sparkColor, s: state.shake });
    }

    // Classic International Karate Mode: Half Point / Full Point + Referee Call!
    if (state.rule === 'classic') {
      const pts = res.ikPts || 0.5;
      if (attacker.playerIndex === 0) state.p1Points = Math.min(2, state.p1Points + pts);
      else state.p2Points = Math.min(2, state.p2Points + pts);

      const isFull = pts >= 1;
      SoundFX.playPoint(isFull);
      const callText = isFull ? G.DIALOGUE.referee.full : G.DIALOGUE.referee.half;
      speakReferee(callText, attacker.playerIndex === 0 ? -1 : 1);
      showBanner(isFull ? 'نقطة كاملة! FULL POINT' : 'نصف نقطة! HALF POINT', 1.3);

      const winnerPts = attacker.playerIndex === 0 ? state.p1Points : state.p2Points;
      if (winnerPts >= 2) {
        awardRoundWin(attacker.playerIndex, 'فوز بالجولة! ' + CHARACTERS[attacker.charId].name);
      } else {
        state.phase = 'pointPause';
        state.phaseTimer = 1.6;
      }
    } else {
      // Arcade Mode: Check K.O.
      if (res.ko) {
        state.hitstop = 0.18;
        state.shake = 0.45;
        awardRoundWin(attacker.playerIndex, 'ضربة قاضية! K.O!');
      }
    }
  }

  // ================= HUD UPDATES =================
  function updateHUDStatic() {
    const p1Outfit = OUTFITS.find(o => o.id === state.p1.outfit)?.name || '';
    const p2Outfit = OUTFITS.find(o => o.id === state.p2.outfit)?.name || '';
    document.getElementById('hud-p1-name').textContent = CHARACTERS[state.p1.char].name;
    document.getElementById('hud-p2-name').textContent = CHARACTERS[state.p2.char].name;
    document.getElementById('hud-p1-outfit').textContent = p1Outfit;
    document.getElementById('hud-p2-outfit').textContent = p2Outfit;
  }

  function renderOrbs(elId, points, roundsWon) {
    const el = document.getElementById(elId);
    let html = '';
    if (state.rule === 'classic') {
      // 2 IK point orbs (each can be empty, half, or full)
      for (let i = 0; i < 2; i++) {
        const cls = points >= i + 1 ? 'orb full' : (points >= i + 0.5 ? 'orb half' : 'orb');
        html += `<span class="${cls}" title="نقاط الكاراتيه"></span>`;
      }
    }
    // Round win orbs (Best of 3 -> 2 wins)
    for (let r = 0; r < 2; r++) {
      html += `<span class="orb round-win ${roundsWon > r ? 'won' : ''}" title="جولات"></span>`;
    }
    el.innerHTML = html;
  }

  function updateHUDDynamic() {
    if (!fighter1 || !fighter2) return;
    document.getElementById('hud-p1-hp').style.width = Math.max(0, fighter1.hp) + '%';
    document.getElementById('hud-p2-hp').style.width = Math.max(0, fighter2.hp) + '%';

    const m1 = document.getElementById('hud-p1-meter');
    const m2 = document.getElementById('hud-p2-meter');
    m1.style.width = Math.min(100, fighter1.meter) + '%';
    m2.style.width = Math.min(100, fighter2.meter) + '%';
    m1.classList.toggle('ready', fighter1.meter >= 50);
    m2.classList.toggle('ready', fighter2.meter >= 50);

    document.getElementById('hud-timer').textContent = Math.max(0, Math.ceil(state.timer));
    document.getElementById('hud-round').textContent = 'الجولة ' + state.round + ' • الحكم: عرجة';

    renderOrbs('hud-p1-orbs', state.p1Points, state.p1Rounds);
    renderOrbs('hud-p2-orbs', state.p2Points, state.p2Rounds);

    const c1 = document.getElementById('combo-p1');
    const c2 = document.getElementById('combo-p2');
    if (fighter1.combo >= 2) { c1.textContent = fighter1.combo + 'x كومبو!'; c1.classList.add('show'); }
    else c1.classList.remove('show');
    if (fighter2.combo >= 2) { c2.textContent = fighter2.combo + 'x كومبو!'; c2.classList.add('show'); }
    else c2.classList.remove('show');
  }

  function updateControlsBar() {
    const bar = document.getElementById('controls-bar');
    if (state.mode === 'local') {
      bar.innerHTML = `
        <span><b>P1:</b> <kbd>A</kbd><kbd>D</kbd> حركة • <kbd>W</kbd> قفز • <kbd>S</kbd> صد/كنس • <kbd>F</kbd> لكمة • <kbd>G</kbd> ركلة • <kbd>H</kbd> قاضية • <kbd>T</kbd> كلام</span>
        <span>|</span>
        <span><b>P2:</b> <kbd>←</kbd><kbd>→</kbd> حركة • <kbd>↑</kbd> قفز • <kbd>↓</kbd> صد/كنس • <kbd>J</kbd> لكمة • <kbd>K</kbd> ركلة • <kbd>L</kbd> قاضية • <kbd>U</kbd> كلام</span>
      `;
    } else {
      bar.innerHTML = `
        <span><b>التحكم:</b> <kbd>A</kbd><kbd>D</kbd> أو <kbd>←</kbd><kbd>→</kbd> حركة • <kbd>W</kbd>/<kbd>↑</kbd> قفز (+ ركلة = طائرة!) • <kbd>S</kbd>/<kbd>↓</kbd> صد (+ ركلة = كنس) • <kbd>F</kbd>/<kbd>J</kbd> لكمة • <kbd>G</kbd>/<kbd>K</kbd> ركلة • <kbd>H</kbd>/<kbd>L</kbd> قاضية • <kbd>T</kbd>/<kbd>U</kbd> كلام</span>
      `;
    }
  }

  // ================= MAIN SIMULATION LOOP =================
  let lastTime = performance.now();
  let netSendAccum = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const rawDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const tSec = now / 1000;

    if (currentStage) currentStage.update(tSec, rawDt);
    updateParticles(rawDt);

    // Animate 3D preview models when on select screen
    if (state.screen === 'select') {
      previews.forEach((pr, idx) => {
        if (!pr || !pr.model) return;
        const w = pr.canvas.clientWidth || 300;
        const h = pr.canvas.clientHeight || 190;
        if (pr.canvas.width !== w || pr.canvas.height !== h) {
          pr.renderer.setSize(w, h, false);
          pr.camera.aspect = w / h;
          pr.camera.updateProjectionMatrix();
        }
        pr.angle += rawDt * (idx === 0 ? 0.9 : -0.9);
        pr.model.rotation.y = pr.angle;
        pr.model.position.y = Math.sin(tSec * 3 + idx) * 0.04;
        pr.renderer.render(pr.scene, pr.camera);
      });
    }

    // Banner & special callout timers
    if (bannerTimer > 0) {
      bannerTimer -= rawDt;
      if (bannerTimer <= 0) bannerEl.classList.remove('show');
    }
    if (specialCalloutTimer > 0) {
      specialCalloutTimer -= rawDt;
      if (specialCalloutTimer <= 0) specialCalloutEl.classList.remove('show');
    }

    // Dynamic Arga (عرجة) Referee AI: follows the fight, watches fighters, and puts hands on head in shock!
    if (referee && referee.userData.bones) {
      const rb = referee.userData.bones;
      if (refPoseTimer > 0) {
        refPoseTimer -= rawDt;
        if (refPoseTimer <= 0) refArmTarget = 0;
      }

      let refWalking = false;
      if (fighter1 && fighter2) {
        const targetX = Math.max(-4.2, Math.min(4.2, (fighter1.x + fighter2.x) * 0.5));
        const dx = targetX - referee.position.x;
        if (Math.abs(dx) > 0.15) {
          referee.position.x += Math.sign(dx) * Math.min(Math.abs(dx), rawDt * 2.6);
          refWalking = true;
        }
        // Subtle head turn toward action
        if (rb.head) {
          rb.head.rotation.y += (Math.sin(tSec * 2.4) * 0.25 - rb.head.rotation.y) * Math.min(1, rawDt * 6);
        }
      }

      const sp = Math.min(1, rawDt * 12);
      // Walking leg cycle when Arga follows the fighters
      if (rb.thighR && rb.thighL) {
        const w = refWalking ? Math.sin(tSec * 10) * 0.45 : 0;
        rb.thighR.rotation.x += (w - rb.thighR.rotation.x) * sp;
        rb.thighL.rotation.x += (-w - rb.thighL.rotation.x) * sp;
      }

      // Arm & elbow poses: 0=watch, -1=point P1, +1=point P2, 2=both up (BEGIN), 3=HANDS ON HEAD SHOCK!
      let aRx = -0.35, aRz = -0.15, eRx = -0.6;
      let aLx = -0.35, aLz = 0.15, eLx = -0.6;
      if (refArmTarget === -1) {
        aRx = -2.6; aRz = -0.35; eRx = -0.1;
      } else if (refArmTarget === 1) {
        aLx = -2.6; aLz = 0.35; eLx = -0.1;
      } else if (refArmTarget === 2) {
        aRx = -2.5; aRz = -0.3; eRx = -0.15;
        aLx = -2.5; aLz = 0.3; eLx = -0.15;
      } else if (refArmTarget === 3) {
        // Hands on head in shock ("إيه ده إيه اللي بيحصل ده!!")
        const jitter = Math.sin(tSec * 22) * 0.08;
        aRx = -2.55 + jitter; aRz = -0.55; eRx = -1.75;
        aLx = -2.55 - jitter; aLz = 0.55; eLx = -1.75;
      }
      rb.armR.rotation.x += (aRx - rb.armR.rotation.x) * sp;
      rb.armR.rotation.z += (aRz - rb.armR.rotation.z) * sp;
      rb.armL.rotation.x += (aLx - rb.armL.rotation.x) * sp;
      rb.armL.rotation.z += (aLz - rb.armL.rotation.z) * sp;
      if (rb.elbowR) rb.elbowR.rotation.x += (eRx - rb.elbowR.rotation.x) * sp;
      if (rb.elbowL) rb.elbowL.rotation.x += (eLx - rb.elbowL.rotation.x) * sp;
    }

    // Menu idle showcase
    if (state.screen !== 'fight' && state.screen !== 'victory') {
      if (fighter1 && fighter2) {
        fighter1.update(rawDt, null, fighter2, false, null);
        fighter2.update(rawDt, null, fighter1, false, null);
      }
      camera.position.set(Math.sin(tSec * 0.35) * 1.1, 2.45, 9.8);
      camera.lookAt(0, 1.25, 0);
      renderer.render(scene, camera);
      clearJustPressed();
      return;
    }

    // Hitstop freeze frame for juicy impacts
    if (state.hitstop > 0) {
      state.hitstop -= rawDt;
      renderer.render(scene, camera);
      return;
    }

    const dt = rawDt;
    const isOnlineGuest = (state.mode === 'online' && OnlineManager.role === 'guest');

    if (isOnlineGuest) {
      // Guest sends local input to Host; Host drives authoritative simulation
      const myInput = readP1Input(true);
      OnlineManager.send('inp', myInput);
      clearJustPressed();
      updateBubbles(dt);
      updateCamera(dt);
      renderer.render(scene, camera);
      return;
    }

    // Authoritative Simulation (Local 2P, 1P vs CPU, or Online Host)
    const callbacks = {
      onSpeak: (fighter, cat, force) => speakFighter(fighter, cat, force)
    };

    if (state.phase === 'intro') {
      state.phaseTimer -= dt;
      fighter1.update(dt, null, fighter2, false, callbacks);
      fighter2.update(dt, null, fighter1, false, callbacks);
      if (state.phaseTimer <= 0) {
        state.phase = 'fight';
        showBanner('ابدأ! FIGHT!', 1.0);
        speakReferee(G.DIALOGUE.referee.begin, 2);
        SoundFX.playGong();
      }
    } else if (state.phase === 'fight') {
      state.timer -= dt;
      if (state.timer <= 0) {
        state.timer = 0;
        const winIdx = fighter1.hp >= fighter2.hp ? 0 : 1;
        awardRoundWin(winIdx, G.DIALOGUE.referee.draw);
      } else {
        const inp1 = readP1Input(state.mode !== 'local');
        let inp2;
        if (state.mode === 'local') {
          inp2 = readP2Input();
        } else if (state.mode === 'cpu') {
          inp2 = ai.decide(dt, fighter2, fighter1);
        } else {
          // Online Host reads remote Guest input
          inp2 = Object.assign({}, OnlineManager.remoteInput);
          // Clear one-shot remote actions after consuming
          OnlineManager.remoteInput.punch = false;
          OnlineManager.remoteInput.kick = false;
          OnlineManager.remoteInput.special = false;
          OnlineManager.remoteInput.taunt = false;
          OnlineManager.remoteInput.up = false;
        }

        fighter1.update(dt, inp1, fighter2, true, callbacks);
        fighter2.update(dt, inp2, fighter1, true, callbacks);

        // Prevent fighters from overlapping too tightly
        const gap = fighter2.x - fighter1.x;
        const minGap = 0.85;
        if (Math.abs(gap) < minGap && Math.abs(fighter1.y - fighter2.y) < 1.1) {
          const push = (minGap - Math.abs(gap)) * 0.5;
          const dir = gap >= 0 ? 1 : -1;
          fighter1.x -= dir * push;
          fighter2.x += dir * push;
        }

        // Combat hit detection
        const h1 = fighter1.checkHit(fighter2, inp2);
        const h2 = fighter2.checkHit(fighter1, inp1);
        if (h1) handleHitEvent(fighter1, fighter2, h1, callbacks);
        if (h2 && state.phase === 'fight') handleHitEvent(fighter2, fighter1, h2, callbacks);
      }
    } else if (state.phase === 'pointPause') {
      state.phaseTimer -= dt;
      fighter1.update(dt, null, fighter2, false, callbacks);
      fighter2.update(dt, null, fighter1, false, callbacks);
      if (state.phaseTimer <= 0) {
        fighter1.reset(-2.8, 1);
        fighter2.reset(2.8, -1);
        state.phase = 'fight';
        speakReferee(G.DIALOGUE.referee.begin, 2);
        SoundFX.playGong();
      }
    } else if (state.phase === 'roundEnd') {
      state.phaseTimer -= dt;
      fighter1.update(dt, null, fighter2, false, callbacks);
      fighter2.update(dt, null, fighter1, false, callbacks);
      if (state.phaseTimer <= 0) {
        state.round++;
        beginRound();
      }
    } else if (state.phase === 'matchEnd') {
      state.phaseTimer -= dt;
      fighter1.update(dt, null, fighter2, false, callbacks);
      fighter2.update(dt, null, fighter1, false, callbacks);
      if (state.phaseTimer <= 0 && state.screen === 'fight') {
        openVictoryScreen();
      }
    }

    // Host broadcasts snapshot to Guest at ~30Hz
    if (state.mode === 'online' && OnlineManager.role === 'host' && OnlineManager.connected) {
      netSendAccum += dt;
      if (netSendAccum >= 0.033) {
        netSendAccum = 0;
        OnlineManager.send('state', {
          p1: fighter1.serialize(),
          p2: fighter2.serialize(),
          r: state.round,
          r1: state.p1Rounds,
          r2: state.p2Rounds,
          pt1: state.p1Points,
          pt2: state.p2Points,
          tm: Math.ceil(state.timer),
          ph: state.phase,
          w: state.winnerIdx
        });
      }
    }

    updateHUDDynamic();
    updateBubbles(dt);
    updateCamera(dt);
    renderer.render(scene, camera);
    clearJustPressed();
  }

  function updateCamera(dt) {
    if (!fighter1 || !fighter2) return;
    const midX = (fighter1.x + fighter2.x) * 0.5;
    const dist = Math.abs(fighter1.x - fighter2.x);
    const targetZ = Math.max(8.2, Math.min(12.2, 6.8 + dist * 0.65));
    const targetX = midX * 0.55;

    let shakeX = 0, shakeY = 0;
    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - dt * 1.4);
      shakeX = (Math.random() - 0.5) * state.shake;
      shakeY = (Math.random() - 0.5) * state.shake;
    }

    camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 6) + shakeX;
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 5);
    camera.position.y = 2.45 + shakeY;
    camera.lookAt(midX * 0.35, 1.25, 0);
  }

  function openVictoryScreen() {
    const winChar = state.winnerIdx === 0 ? state.p1.char : state.p2.char;
    const winName = CHARACTERS[winChar].name;
    const pLabel = state.winnerIdx === 0 ? 'اللاعب الأول' : (state.mode === 'cpu' ? 'الكمبيوتر' : 'اللاعب الثاني');
    document.getElementById('victory-name').textContent = `${winName} (${pLabel}) فاز!`;
    document.getElementById('victory-quote').textContent = '«' + VoiceEngine.pickLine(winChar, 'win') + '»';
    showScreen('victory');
  }

  // ================= UI WIRING & NAVIGATION =================
  const screens = {
    menu: document.getElementById('screen-menu'),
    online: document.getElementById('screen-online'),
    select: document.getElementById('screen-select'),
    vs: document.getElementById('screen-vs'),
    victory: document.getElementById('screen-victory')
  };
  const hudEl = document.getElementById('hud');

  function showScreen(name) {
    state.screen = name;
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('hidden', k !== name));
    hudEl.classList.toggle('hidden', name !== 'fight');
    syncTouchVisibility();
    if (name === 'select') {
      buildSelectUI();
      refreshPreviewModel(0);
      refreshPreviewModel(1);
    }
  }

  function buildSelectUI() {
    const badge = document.getElementById('select-mode-badge');
    const p2Label = document.getElementById('p2-tag-label');
    const p1Card = document.getElementById('p1-card');
    const p2Card = document.getElementById('p2-card');
    const startBtn = document.getElementById('btn-start-fight');
    const waitNote = document.getElementById('online-wait-note');

    p1Card.classList.remove('locked');
    p2Card.classList.remove('locked');
    startBtn.classList.remove('hidden');
    waitNote.classList.add('hidden');

    if (state.mode === 'local') {
      badge.textContent = 'LOCAL 2P — نفس الكيبورد';
      p2Label.textContent = 'اللاعب الثاني (P2)';
    } else if (state.mode === 'cpu') {
      badge.textContent = '1P vs CPU — ضد الكمبيوتر';
      p2Label.textContent = 'الكمبيوتر (CPU)';
    } else {
      badge.textContent = `ONLINE ROOM: ${OnlineManager.roomCode} (${OnlineManager.role === 'host' ? 'أنت P1' : 'أنت P2'})`;
      p2Label.textContent = 'اللاعب الثاني (Online P2)';
      if (OnlineManager.role === 'host') {
        p2Card.classList.add('locked');
      } else {
        p1Card.classList.add('locked');
        startBtn.classList.add('hidden');
        waitNote.classList.remove('hidden');
      }
    }

    // Build Character & Outfit buttons for P1 and P2
    [0, 1].forEach((idx) => {
      const cfg = idx === 0 ? state.p1 : state.p2;
      const charWrap = document.getElementById(idx === 0 ? 'p1-chars' : 'p2-chars');
      charWrap.innerHTML = Object.values(CHARACTERS).map(c => `
        <button class="char-btn ${cfg.char === c.id ? 'active' : ''}" data-p="${idx}" data-char="${c.id}">
          ${c.name}
        </button>
      `).join('');

      const outfitWrap = document.getElementById(idx === 0 ? 'p1-outfits' : 'p2-outfits');
      outfitWrap.innerHTML = OUTFITS.map(o => `
        <button class="outfit-btn ${cfg.outfit === o.id ? 'active' : ''}" data-p="${idx}" data-outfit="${o.id}" title="${o.desc}">
          ${o.badge} ${o.name}
        </button>
      `).join('');
    });

    // Stage strip
    const stageStrip = document.getElementById('stage-strip');
    stageStrip.innerHTML = STAGES.map(s => `
      <button class="stage-btn ${state.stageId === s.id ? 'active' : ''}" data-stage="${s.id}">
        ${s.icon} ${s.name}
      </button>
    `).join('');

    // Wire clicks
    document.querySelectorAll('.char-btn').forEach(btn => {
      btn.onclick = () => {
        SoundFX.playUI();
        const p = Number(btn.dataset.p);
        const cfg = p === 0 ? state.p1 : state.p2;
        cfg.char = btn.dataset.char;
        buildSelectUI();
        refreshPreviewModel(p);
        syncLobbyOnline();
      };
    });

    document.querySelectorAll('.outfit-btn').forEach(btn => {
      btn.onclick = () => {
        SoundFX.playUI();
        const p = Number(btn.dataset.p);
        const cfg = p === 0 ? state.p1 : state.p2;
        cfg.outfit = btn.dataset.outfit;
        buildSelectUI();
        refreshPreviewModel(p);
        syncLobbyOnline();
      };
    });

    document.querySelectorAll('.stage-btn').forEach(btn => {
      btn.onclick = () => {
        if (state.mode === 'online' && OnlineManager.role === 'guest') return;
        SoundFX.playUI();
        state.stageId = btn.dataset.stage;
        buildSelectUI();
        syncLobbyOnline();
      };
    });
  }

  function syncLobbyOnline() {
    if (state.mode !== 'online' || !OnlineManager.connected) return;
    OnlineManager.send('lobby', {
      p1: state.p1,
      p2: state.p2,
      stageId: state.stageId,
      rule: state.rule,
      from: OnlineManager.role
    });
  }

  // Menu buttons
  document.getElementById('btn-mode-local').onclick = () => {
    SoundFX.ensure(); SoundFX.playUI();
    state.mode = 'local';
    showScreen('select');
  };
  document.getElementById('btn-mode-cpu').onclick = () => {
    SoundFX.ensure(); SoundFX.playUI();
    state.mode = 'cpu';
    showScreen('select');
  };
  document.getElementById('btn-mode-online').onclick = () => {
    SoundFX.ensure(); SoundFX.playUI();
    state.mode = 'online';
    document.getElementById('online-status').textContent = '';
    document.getElementById('online-status').classList.remove('err');
    document.getElementById('host-code-area').classList.add('hidden');
    document.getElementById('join-code-area').classList.add('hidden');
    showScreen('online');
  };

  // Rule & Difficulty pills
  document.querySelectorAll('#rule-pills .pill').forEach(p => {
    p.onclick = () => {
      SoundFX.playUI();
      document.querySelectorAll('#rule-pills .pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      state.rule = p.dataset.rule;
    };
  });
  document.querySelectorAll('#diff-pills .pill').forEach(p => {
    p.onclick = () => {
      SoundFX.playUI();
      document.querySelectorAll('#diff-pills .pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      state.cpuDiff = p.dataset.diff;
    };
  });

  // Online Lobby Buttons & Events
  const onlineStatus = document.getElementById('online-status');
  document.getElementById('btn-create-room').onclick = () => {
    SoundFX.playUI();
    document.getElementById('join-code-area').classList.add('hidden');
    OnlineManager.createRoom();
  };
  document.getElementById('btn-show-join').onclick = () => {
    SoundFX.playUI();
    document.getElementById('host-code-area').classList.add('hidden');
    document.getElementById('join-code-area').classList.remove('hidden');
    document.getElementById('join-code-input').focus();
  };
  document.getElementById('btn-join-room').onclick = () => {
    SoundFX.playUI();
    OnlineManager.joinRoom(document.getElementById('join-code-input').value);
  };
  document.getElementById('btn-copy-code').onclick = () => {
    const code = document.getElementById('room-code-text').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    onlineStatus.textContent = 'تم نسخ الكود: ' + code;
  };
  document.getElementById('btn-online-back').onclick = () => {
    OnlineManager.destroy();
    showScreen('menu');
  };

  OnlineManager.on('roomCreated', (code) => {
    document.getElementById('room-code-text').textContent = code;
    document.getElementById('host-code-area').classList.remove('hidden');
  });
  OnlineManager.on('status', (msg) => {
    onlineStatus.classList.remove('err');
    onlineStatus.textContent = msg;
  });
  OnlineManager.on('error', (msg) => {
    onlineStatus.classList.add('err');
    onlineStatus.textContent = msg;
  });
  OnlineManager.on('connected', () => {
    showScreen('select');
    syncLobbyOnline();
  });
  OnlineManager.on('lobby', (d) => {
    if (d.from === 'host') {
      state.p1 = d.p1;
      state.stageId = d.stageId;
      state.rule = d.rule;
    } else if (d.from === 'guest') {
      state.p2 = d.p2;
    }
    if (state.screen === 'select') {
      buildSelectUI();
      refreshPreviewModel(0);
      refreshPreviewModel(1);
    }
  });
  OnlineManager.on('start', (d) => {
    state.p1 = d.p1;
    state.p2 = d.p2;
    state.stageId = d.stageId;
    state.rule = d.rule;
    startMatch();
  });
  OnlineManager.on('state', (s) => {
    if (state.mode !== 'online' || OnlineManager.role !== 'guest' || !fighter1 || !fighter2) return;
    fighter1.applySerialized(s.p1, 0.033);
    fighter2.applySerialized(s.p2, 0.033);
    state.round = s.r;
    state.p1Rounds = s.r1;
    state.p2Rounds = s.r2;
    state.p1Points = s.pt1;
    state.p2Points = s.pt2;
    state.timer = s.tm;
    state.phase = s.ph;
    if (s.w >= 0 && state.winnerIdx !== s.w) {
      state.winnerIdx = s.w;
      setTimeout(() => openVictoryScreen(), 1800);
    }
    updateHUDDynamic();
  });
  OnlineManager.on('event', (ev) => {
    if (ev.kind === 'speak') {
      showBubble(ev.idx === 0 ? 'p1' : 'p2', ev.text, 2.1);
      VoiceEngine.speak(ev.text, ev.charId);
    } else if (ev.kind === 'ref') {
      showBubble('ref', 'عرجة: ' + ev.text, 2.2);
      refArmTarget = ev.armMode;
      refPoseTimer = 1.9;
      if (ev.armMode !== 3) SoundFX.playGong();
    } else if (ev.kind === 'special') {
      showSpecialCallout(ev.charId);
    } else if (ev.kind === 'fx') {
      spawnParticles(ev.x, ev.y, ev.c, 16);
      state.shake = ev.s;
      if (ev.s > 0) SoundFX.playHit(ev.s > 0.2);
      else SoundFX.playBlock();
    }
  });
  OnlineManager.on('disconnected', () => {
    if (state.mode === 'online' && state.screen !== 'menu') {
      alert('انقطع الاتصال باللاعب الآخر.');
      SoundFX.stopBGM();
      OnlineManager.destroy();
      showScreen('menu');
    }
  });

  // Select screen buttons
  document.getElementById('btn-select-back').onclick = () => {
    SoundFX.playUI();
    if (state.mode === 'online') OnlineManager.destroy();
    showScreen('menu');
  };
  document.getElementById('btn-start-fight').onclick = () => {
    SoundFX.playUI();
    if (state.mode === 'online' && OnlineManager.role === 'host') {
      OnlineManager.send('start', { p1: state.p1, p2: state.p2, stageId: state.stageId, rule: state.rule });
    }
    startMatch();
  };

  // HUD Tool buttons
  document.getElementById('btn-toggle-bgm').onclick = (e) => {
    SoundFX.bgmEnabled = !SoundFX.bgmEnabled;
    if (SoundFX.bgmEnabled) SoundFX.startBGM(); else SoundFX.stopBGM();
    e.target.style.opacity = SoundFX.bgmEnabled ? '1' : '0.45';
  };
  document.getElementById('btn-toggle-voice').onclick = (e) => {
    VoiceEngine.enabled = !VoiceEngine.enabled;
    e.target.style.opacity = VoiceEngine.enabled ? '1' : '0.45';
  };
  document.getElementById('btn-toggle-touch').onclick = (e) => {
    showTouchControls = !showTouchControls;
    syncTouchVisibility();
    e.target.style.opacity = showTouchControls ? '1' : '0.45';
  };
  document.getElementById('btn-fullscreen').onclick = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };
  document.getElementById('btn-exit-match').onclick = () => {
    SoundFX.stopBGM();
    if (state.mode === 'online') OnlineManager.destroy();
    showScreen('menu');
  };

  // Victory buttons
  document.getElementById('btn-rematch').onclick = () => {
    SoundFX.playUI();
    if (state.mode === 'online' && OnlineManager.role === 'host') {
      OnlineManager.send('start', { p1: state.p1, p2: state.p2, stageId: state.stageId, rule: state.rule });
    }
    startMatch();
  };
  document.getElementById('btn-change-chars').onclick = () => {
    SoundFX.stopBGM();
    showScreen('select');
  };
  document.getElementById('btn-main-menu').onclick = () => {
    SoundFX.stopBGM();
    if (state.mode === 'online') OnlineManager.destroy();
    showScreen('menu');
  };

  // Resize handler
  function onResize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  onResize();

  // Register PWA Service Worker when hosted over http/https (for Android APK / PWA install)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // Start render loop!
  requestAnimationFrame(animate);
})();
