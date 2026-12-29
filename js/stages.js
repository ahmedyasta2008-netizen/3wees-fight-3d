// 4 Rich 3D Fighting Stages (Sydney Harbor IK Remake, Giza Pyramids, Tokyo Dojo, Cairo Rooftop)
window.GAME = window.GAME || {};

const STAGES = [
  { id: 'alley', name: 'الحارة المصرية (خناقة)', icon: '🏮', desc: 'خناقة في الحارة بالليل بالزينة والعمارات' },
  { id: 'sydney', name: 'ميناء سيدني (كلاسيك)', icon: '🌉', desc: 'نفس ساحة اللعبة الأصلية بجرافيك 3D' },
  { id: 'giza', name: 'أهرامات الجيزة', icon: '🐪', desc: 'غروب الشمس أمام الأهرامات' },
  { id: 'dojo', name: 'دوجو طوكيو', icon: '⛩️', desc: 'ساحة قتال يابانية ليلية بالفوانيس' },
  { id: 'cairo', name: 'سطح القاهرة', icon: '🌃', desc: 'معركة فوق سطوح المدينة بالليل' }
];

function box(w, h, d, color, x, y, z, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.85,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    flatShading: true
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.receiveShadow = opts.receiveShadow ?? false;
  m.castShadow = opts.castShadow ?? false;
  return m;
}

function buildStage(stageId, scene) {
  const group = new THREE.Group();
  group.name = 'stage_' + stageId;
  const animated = [];

  if (stageId === 'alley') {
    // Egyptian Street Alley at night — inspired by the Khena'a reference video!
    scene.background = new THREE.Color(0x1b1536);
    scene.fog = new THREE.Fog(0x1b1536, 18, 48);

    // Asphalt street floor + sidewalk curb
    group.add(box(24, 0.6, 10, 0x262438, 0, -0.3, 0, { receiveShadow: true, roughness: 0.92 }));
    group.add(box(24, 0.35, 1.8, 0x475569, 0, 0.05, -4.4, { receiveShadow: true }));

    // Glowing yellow fighting circle painted on the asphalt (like the video!)
    const ringGeo = new THREE.RingGeometry(4.6, 4.82, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.set(1.25, 0.48, 1);
    ring.position.set(0, 0.025, 0);
    group.add(ring);

    // Egyptian apartment buildings in the background with lit yellow windows
    const bldgConfigs = [
      [-10.5, 9.2, 4.2, 0x2e234a],
      [-5.6, 11.4, 4.4, 0x3b2c5e],
      [-0.4, 8.6, 4.6, 0x282042],
      [4.8, 12.0, 4.4, 0x362857],
      [10.2, 9.6, 4.4, 0x2c2247]
    ];
    bldgConfigs.forEach(([bx, bh, bw, col], bi) => {
      group.add(box(bw, bh, 3.6, col, bx, bh / 2 - 0.3, -9.5));
      // Lit & dark apartment windows
      for (let row = 1; row < Math.floor(bh / 1.5); row++) {
        for (let c = -1; c <= 1; c++) {
          const lit = ((bi * 7 + row * 3 + c + 10) % 3) !== 0;
          group.add(box(0.65, 0.85, 0.12, lit ? 0xfde047 : 0x161229, bx + c * 1.15, row * 1.45 + 0.5, -7.65, {
            emissive: lit ? 0xf59e0b : 0x000000,
            emissiveIntensity: lit ? 0.75 : 0
          }));
        }
      }
    });

    // Red glowing street shop sign ("الحارة" vibe) on right building
    group.add(box(2.8, 1.1, 0.25, 0xdc2626, 6.2, 3.2, -5.2, { emissive: 0xef4444, emissiveIntensity: 0.9 }));
    group.add(box(2.4, 0.18, 0.28, 0xfde047, 6.2, 3.2, -5.1, { emissive: 0xfacc15, emissiveIntensity: 0.9 }));

    // Colorful Egyptian street bunting flags (زينة الحارة) swaying in the breeze!
    const flagColors = [0xef4444, 0xfacc15, 0x38bdf8, 0x22c55e, 0xec4899, 0xf97316];
    const bunting = new THREE.Group();
    for (let i = -9; i <= 9; i++) {
      const fx = i * 0.95;
      const sag = Math.cos((i / 9) * (Math.PI / 2)) * -0.9;
      const fy = 5.4 + sag;
      const fCol = flagColors[Math.abs(i) % flagColors.length];
      bunting.add(box(0.55, 0.65, 0.08, fCol, fx, fy, -4.8, {
        emissive: fCol,
        emissiveIntensity: 0.35
      }));
    }
    group.add(bunting);
    animated.push((t) => {
      bunting.rotation.x = Math.sin(t * 2.2) * 0.06;
    });

    // Crescent moon & stars
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(8.5, 9.2, -20);
    group.add(moon);

    // Warm streetlamp glow
    [-6.5, 6.5].forEach((lx) => {
      group.add(box(0.22, 4.8, 0.22, 0x1e293b, lx, 2.3, -4.2));
      group.add(box(0.7, 0.35, 0.5, 0xfef08a, lx, 4.75, -3.9, { emissive: 0xfde047, emissiveIntensity: 1.0 }));
    });

  } else if (stageId === 'sydney') {
    // High-quality 3D upgrade of the iconic International Karate 1986 Sydney Harbor stage!
    scene.background = new THREE.Color(0x87c5ff);
    scene.fog = new THREE.Fog(0x87c5ff, 22, 56);

    // Lush green fighting lawn + subtle dojo boundary line
    group.add(box(24, 0.6, 8, 0x3b8c2a, 0, -0.3, 0, { receiveShadow: true }));
    group.add(box(14, 0.04, 3.8, 0x4aa335, 0, 0.01, 0, { receiveShadow: true }));
    group.add(box(14.2, 0.05, 0.12, 0xecf8e8, 0, 0.02, 1.9));
    group.add(box(14.2, 0.05, 0.12, 0xecf8e8, 0, 0.02, -1.9));

    // Harbor wall
    group.add(box(26, 0.8, 0.5, 0x9ca3af, 0, 0.1, -4.1));

    // Sparkling Sydney Harbor water
    const water = box(60, 0.2, 20, 0x2563eb, 0, -0.5, -14, { roughness: 0.25, metalness: 0.35 });
    group.add(water);

    // Animated harbor ferry boat (homage to the little boat in the IK video!)
    const boat = new THREE.Group();
    boat.add(box(2.2, 0.45, 0.7, 0xf8fafc, 0, 0.1, 0));
    boat.add(box(1.1, 0.4, 0.55, 0xe11d48, -0.1, 0.45, 0));
    boat.add(box(0.25, 0.5, 0.25, 0x1e293b, 0.3, 0.7, 0));
    boat.position.set(4, -0.25, -8.5);
    group.add(boat);
    animated.push((t) => {
      boat.position.x = ((t * 0.7 + 12) % 28) - 14;
      boat.position.y = -0.25 + Math.sin(t * 2.5) * 0.05;
    });

    // Iconic Sydney Opera House sails (left background)
    const opera = new THREE.Group();
    opera.position.set(-7.5, -0.1, -13);
    opera.add(box(6.5, 0.6, 3.2, 0xd6d3d1, 0, 0.2, 0));
    const sailGeo = new THREE.ConeGeometry(1.1, 2.7, 4);
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.4, flatShading: true });
    [[-2.0, 1.4, 0, 1.0], [-0.8, 1.7, 0.1, 1.25], [0.5, 1.5, -0.1, 1.1], [1.8, 1.2, 0.1, 0.9]].forEach(([x, y, z, s]) => {
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(x, y, z);
      sail.scale.set(s, s, s * 0.7);
      sail.rotation.z = -0.25;
      opera.add(sail);
    });
    group.add(opera);

    // Sydney Harbour Bridge arch (center-right background)
    const bridge = new THREE.Group();
    bridge.position.set(2.5, 0, -17);
    bridge.add(box(19, 0.45, 0.8, 0x475569, 0, 2.2, 0));
    bridge.add(box(1.3, 5.2, 1.2, 0x94a3b8, -7.2, 2.4, 0));
    bridge.add(box(1.3, 5.2, 1.2, 0x94a3b8, 7.2, 2.4, 0));
    for (let i = -6; i <= 6; i++) {
      const x = i * 1.1;
      const archY = 2.4 + (1 - (x / 7.2) ** 2) * 3.8;
      bridge.add(box(1.15, 0.32, 0.5, 0x334155, x, archY, 0));
      bridge.add(box(0.14, archY - 2.2, 0.14, 0x64748b, x, 2.2 + (archY - 2.2) / 2, 0));
    }
    group.add(bridge);

    // City skyline blocks
    const bldgs = [[10, 4.5], [12, 6.2], [14, 3.8], [-12.5, 4.2], [-14.5, 5.6]];
    bldgs.forEach(([x, h]) => {
      group.add(box(1.8, h, 1.8, 0x64748b, x, h / 2 - 0.4, -18));
    });

    // Floating clouds
    for (let i = 0; i < 5; i++) {
      const cloud = new THREE.Group();
      cloud.add(box(2.6, 0.65, 0.8, 0xffffff, 0, 0, 0));
      cloud.add(box(1.6, 0.55, 0.7, 0xffffff, 0.4, 0.45, 0));
      cloud.position.set(-14 + i * 7, 7.5 + (i % 2) * 1.2, -22);
      group.add(cloud);
      animated.push((t) => {
        cloud.position.x = ((-14 + i * 7 + t * 0.25 + 20) % 40) - 20;
      });
    }

  } else if (stageId === 'giza') {
    // Giza Pyramids Sunset — Egyptian pride stage!
    scene.background = new THREE.Color(0xf97316);
    scene.fog = new THREE.Fog(0xfb923c, 18, 52);

    // Stone temple fighting court + desert sand
    group.add(box(26, 0.6, 12, 0xd9a05b, 0, -0.35, 0, { receiveShadow: true }));
    group.add(box(14.5, 0.14, 4.2, 0xc28547, 0, 0, 0, { receiveShadow: true }));
    // Gold border trim
    group.add(box(14.6, 0.16, 0.15, 0xf59e0b, 0, 0.02, 2.05));
    group.add(box(14.6, 0.16, 0.15, 0xf59e0b, 0, 0.02, -2.05));

    // Distant desert plane
    group.add(box(70, 0.4, 40, 0xc68b48, 0, -0.5, -22));

    // 3 Great Pyramids
    const pyrMat = new THREE.MeshStandardMaterial({ color: 0xd49b54, roughness: 0.9, flatShading: true });
    [[-6.5, 6.2, -16, 6.8], [1.5, 8.2, -20, 8.8], [9.5, 4.6, -15, 5.2]].forEach(([x, h, z, r]) => {
      const p = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), pyrMat);
      p.position.set(x, h / 2 - 0.3, z);
      p.rotation.y = Math.PI / 4;
      group.add(p);
    });

    // Glowing setting sun
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    sunMesh.position.set(-1.5, 6.5, -30);
    group.add(sunMesh);

    // Palm trees flanking the arena
    [-8.5, 8.5].forEach((x) => {
      group.add(box(0.45, 4.2, 0.45, 0x78350f, x, 2.0, -4.5));
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2;
        group.add(box(1.9, 0.18, 0.55, 0x15803d, x + Math.cos(ang) * 0.9, 4.1, -4.5 + Math.sin(ang) * 0.9, { ry: -ang, rz: -0.25 }));
      }
    });

  } else if (stageId === 'dojo') {
    // Tokyo Night Dojo with glowing red lanterns & falling sakura petals
    scene.background = new THREE.Color(0x131129);
    scene.fog = new THREE.Fog(0x131129, 16, 44);

    // Polished wooden dojo floor
    group.add(box(18, 0.5, 7, 0x8c552b, 0, -0.25, 0, { receiveShadow: true, roughness: 0.45 }));
    group.add(box(14, 0.04, 3.8, 0xa86b38, 0, 0.01, 0, { receiveShadow: true }));
    group.add(box(18, 0.4, 0.4, 0x3b1f0e, 0, 0.15, -3.5));

    // Shoji wall & Torii gate in background
    group.add(box(18, 6.5, 0.4, 0x1e1b38, 0, 3.2, -9));
    // Torii Gate
    const torii = new THREE.Group();
    torii.position.set(0, 0, -6.5);
    torii.add(box(0.55, 5.2, 0.55, 0xdc2626, -3.2, 2.6, 0));
    torii.add(box(0.55, 5.2, 0.55, 0xdc2626, 3.2, 2.6, 0));
    torii.add(box(8.8, 0.55, 0.7, 0xdc2626, 0, 5.3, 0));
    torii.add(box(9.2, 0.3, 0.8, 0x18181b, 0, 5.7, 0));
    torii.add(box(7.4, 0.35, 0.45, 0xdc2626, 0, 4.1, 0));
    group.add(torii);

    // Glowing paper lanterns
    [-5.5, 5.5].forEach((x) => {
      const l = box(0.65, 0.95, 0.65, 0xff4d4d, x, 3.6, -4.2, { emissive: 0xff2200, emissiveIntensity: 0.85 });
      group.add(l);
      const pl = new THREE.PointLight(0xff5533, 0.9, 10);
      pl.position.set(x, 3.6, -4.2);
      group.add(pl);
    });

    // Moon
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(7, 7.8, -22);
    group.add(moon);

    // Falling cherry blossom petals
    const petals = [];
    const pGeo = new THREE.BoxGeometry(0.14, 0.04, 0.14);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xf9a8d4 });
    for (let i = 0; i < 36; i++) {
      const p = new THREE.Mesh(pGeo, pMat);
      p.position.set((Math.random() - 0.5) * 16, Math.random() * 8, (Math.random() - 0.5) * 6 - 1);
      p.userData = { speed: 0.7 + Math.random() * 0.8, phase: Math.random() * 6 };
      group.add(p);
      petals.push(p);
    }
    animated.push((t, dt) => {
      for (const p of petals) {
        p.position.y -= p.userData.speed * dt;
        p.position.x += Math.sin(t * 2 + p.userData.phase) * 0.015;
        p.rotation.z += dt * 2;
        if (p.position.y < 0.05) p.position.y = 7.5;
      }
    });

  } else {
    // Cairo Neon Rooftop at Night
    scene.background = new THREE.Color(0x0b1026);
    scene.fog = new THREE.Fog(0x0b1026, 16, 46);

    // Concrete rooftop
    group.add(box(17, 0.8, 7.5, 0x334155, 0, -0.4, 0, { receiveShadow: true }));
    group.add(box(17, 0.9, 0.35, 0x475569, 0, 0.45, -3.6)); // Parapet wall

    // Neon Cairo Tower silhouette + glowing city skyline
    const tower = new THREE.Group();
    tower.position.set(0, 0, -18);
    tower.add(box(1.1, 11, 1.1, 0x1e293b, 0, 5.5, 0));
    tower.add(box(1.7, 1.2, 1.7, 0x38bdf8, 0, 11.2, 0, { emissive: 0x0284c7, emissiveIntensity: 0.9 }));
    tower.add(box(0.2, 2.2, 0.2, 0xf43f5e, 0, 12.8, 0, { emissive: 0xf43f5e, emissiveIntensity: 1.0 }));
    group.add(tower);

    const neonColors = [0xf43f5e, 0x38bdf8, 0xfacc15, 0xa855f7];
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i) < 1) continue;
      const h = 3.5 + ((Math.abs(i * 37) % 7) * 1.1);
      group.add(box(2.1, h, 2.1, 0x1e293b, i * 2.5, h / 2 - 2, -16 - (Math.abs(i) % 3) * 2));
      const c = neonColors[Math.abs(i) % neonColors.length];
      group.add(box(1.6, 0.22, 0.1, c, i * 2.5, h - 2.3, -14.9 - (Math.abs(i) % 3) * 2, { emissive: c, emissiveIntensity: 0.9 }));
    }

    // Neon street signs on roof edges
    const signL = box(0.2, 1.8, 1.4, 0xf43f5e, -7.8, 2.2, -3.5, { emissive: 0xf43f5e, emissiveIntensity: 0.8 });
    const signR = box(0.2, 1.8, 1.4, 0x38bdf8, 7.8, 2.2, -3.5, { emissive: 0x38bdf8, emissiveIntensity: 0.8 });
    group.add(signL, signR);
  }

  scene.add(group);
  return {
    group,
    update(t, dt) {
      for (const fn of animated) fn(t, dt);
    }
  };
}

window.GAME.STAGES = STAGES;
window.GAME.buildStage = buildStage;
