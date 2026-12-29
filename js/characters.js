// 3D Character Models: عويس (Owais), السكرتح (Sakartah), 5 Outfits each, and IK Referee
// Built on Three.js (global THREE) — classic script so index.html works via file:// or http://
window.GAME = window.GAME || {};

const CHARACTERS = {
  owais: {
    id: 'owais',
    name: 'عويس',
    nameEn: 'OWAIS',
    title: 'ملك الهودي والكيرلي',
    color: '#ff4d6d',
    accent: '#ffd23f',
    stats: { speed: 88, power: 84, reach: 82 }
  },
  sakartah: {
    id: 'sakartah',
    name: 'السكرتح',
    nameEn: 'SAKARTAH',
    title: 'الساحق القادم من الظل',
    color: '#38bdf8',
    accent: '#a855f7',
    stats: { speed: 82, power: 92, reach: 86 }
  }
};

const OUTFITS = [
  { id: 'original', name: 'الأصلي', badge: '👕', desc: 'اللبس الأصلي للشخصية' },
  { id: 'karate', name: 'كاراتيه كلاسيك', badge: '🥋', desc: 'بدلة كاراتيه وحزام أسود زي اللعبة الأصلية' },
  { id: 'ninja', name: 'نينجا الظل', badge: '🥷', desc: 'لبس نينجا أسود مع وشاح وقناع' },
  { id: 'baladi', name: 'جلابية بلدي', badge: '👳', desc: 'جلابية صعيدي أصيلة وشال' },
  { id: 'gold', name: 'البطل الذهبي', badge: '👑', desc: 'درع بطل العالم الذهبي اللامع' }
];

function createBone(mat, name, parent, pos, boxes) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  parent.add(g);
  if (!boxes || boxes.length === 0) return g;

  const P = [], N = [], K = [];
  for (const [color, w, h, d, x, y, z] of boxes) {
    const b = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    b.translate(x, y, z);
    const c = new THREE.Color(color).convertSRGBToLinear();
    P.push(...b.attributes.position.array);
    N.push(...b.attributes.normal.array);
    for (let i = 0; i < b.attributes.position.count; i++) {
      K.push(c.r, c.g, c.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const m = new THREE.Mesh(geo, mat);
  m.name = name + '_mesh';
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return g;
}

// Helper to build outfit body parts (torso, arms, legs, belt/accessories)
function getOutfitParts(charId, outfitId, skin, skinD, altColor) {
  const beltCol = altColor ? 0xc81e1e : 0x16161a;
  const sashCol = altColor ? 0x0ea5e9 : 0xe11d48;

  if (outfitId === 'karate') {
    const gi = altColor ? 0xf0ead6 : 0xf7f7f5;
    const giD = altColor ? 0xd9cfb4 : 0xe0e0dc;
    const lapel = 0xd2d2cc;
    return {
      hips: [[gi, 9.4, 2.2, 5.2, 0, 0.3, 0], [beltCol, 9.8, 1.3, 5.6, 0, 1.1, 0]],
      torso: [
        [gi, 10, 11.2, 5.8, 0, 6.4, 0],
        [skin, 3.2, 3.2, 0.6, 0, 10.6, 2.8], // V-neck chest
        [lapel, 1.2, 6.5, 0.4, -1.6, 8.6, 2.95],
        [lapel, 1.2, 6.5, 0.4, 1.6, 8.6, 2.95],
        [beltCol, 10.4, 1.4, 6.2, 0, 1.6, 0], // Karate belt
        [beltCol, 1.4, 3.8, 0.7, -1.1, -0.3, 3.2], // Belt tails
        [beltCol, 1.4, 3.2, 0.7, 1.1, -0.1, 3.2],
        [skin, 3.2, 2.2, 3.2, 0, 12.8, 0]
      ],
      headExtra: [
        [beltCol, 8.4, 1.1, 7.8, 0, 6.8, 0], // Headband
        [beltCol, 1.0, 2.8, 0.5, -1.2, 5.8, -4.1],
        [beltCol, 1.0, 2.2, 0.5, 1.0, 6.1, -4.1]
      ],
      armUpper: [[gi, 3.4, 5.8, 3.8, 0, -2.3, 0]],
      armLower: [[giD, 3.0, 2.6, 3.4, 0, -1.0, 0], [skin, 2.4, 4.2, 2.5, 0, -4.2, 0]],
      thigh: [[gi, 4.6, 7.4, 4.8, 0, -3.4, 0]],
      knee: [
        [giD, 4.3, 4.6, 4.4, 0, -2.0, 0],
        [skin, 3.2, 2.2, 5.2, 0, -5.5, 0.7] // Barefoot martial artist!
      ]
    };
  }

  if (outfitId === 'ninja') {
    const suit = 0x161822;
    const suit2 = 0x242838;
    const wrap = sashCol;
    return {
      hips: [[suit, 9.2, 2.2, 5.2, 0, 0.3, 0], [wrap, 9.6, 1.2, 5.6, 0, 1.1, 0]],
      torso: [
        [suit, 9.8, 11.2, 5.8, 0, 6.5, 0],
        [suit2, 8.6, 5.2, 6.2, 0, 8.4, 0], // Chest armor plate
        [wrap, 1.5, 10.6, 6.3, 0, 6.6, 0], // Diagonal sash look
        [wrap, 10.2, 1.4, 6.2, 0, 1.8, 0],
        [0x8899aa, 1.2, 9.5, 0.8, 2.2, 9.2, -3.4], // Katana sheath on back
        [0xd4af37, 1.6, 0.8, 1.2, 2.2, 14.2, -3.4], // Hilt guard
        [suit, 3.2, 2.2, 3.2, 0, 12.8, 0]
      ],
      headExtra: [
        [suit, 8.3, 3.2, 7.9, 0, 2.1, 0.1], // Ninja lower face mask
        [wrap, 8.5, 1.1, 7.9, 0, 6.7, 0],   // Headband
        [wrap, 1.2, 4.2, 0.5, 0, 5.4, -4.2] // Flowing tail
      ],
      armUpper: [[suit, 3.2, 5.8, 3.6, 0, -2.3, 0]],
      armLower: [
        [suit2, 3.0, 3.2, 3.2, 0, -1.4, 0],
        [wrap, 3.2, 1.2, 3.4, 0, -3.4, 0], // Wrist wraps
        [suit, 2.3, 2.2, 2.4, 0, -5.2, 0]
      ],
      thigh: [[suit, 4.4, 7.4, 4.6, 0, -3.4, 0]],
      knee: [
        [suit2, 4.0, 4.8, 4.2, 0, -2.2, 0],
        [wrap, 4.2, 1.0, 4.4, 0, -3.8, 0],
        [suit, 4.2, 1.8, 5.8, 0, -5.6, 0.7]
      ]
    };
  }

  if (outfitId === 'baladi') {
    const robe = altColor ? 0x3b4d6b : 0xede6d6;
    const robeD = altColor ? 0x2b3952 : 0xd6ccb6;
    const shawl = altColor ? 0xd97706 : 0x8b2635;
    return {
      hips: [[robe, 9.8, 2.4, 5.6, 0, 0.3, 0]],
      torso: [
        [robe, 10.2, 11.4, 6.0, 0, 6.4, 0],
        [robeD, 1.4, 5.5, 0.3, 0, 9.2, 3.05], // Placket
        [shawl, 2.4, 11.0, 6.4, -3.5, 6.8, 0], // Shoulder scarf (Shal)
        [shawl, 2.4, 11.0, 6.4, 3.5, 6.8, 0],
        [shawl, 10.4, 1.4, 6.3, 0, 11.6, -0.3],
        [skin, 3.2, 2.2, 3.2, 0, 12.8, 0]
      ],
      headExtra: [
        [0xf5f0e6, 9.0, 2.6, 8.6, 0, 8.6, 0], // Imma / Turban
        [shawl, 9.2, 0.8, 8.8, 0, 7.6, 0]
      ],
      armUpper: [[robe, 3.6, 5.8, 4.0, 0, -2.3, 0]],
      armLower: [[robeD, 3.4, 3.8, 3.6, 0, -1.6, 0], [skin, 2.2, 2.4, 2.4, 0, -4.9, 0]],
      thigh: [[robe, 4.8, 7.4, 5.2, 0, -3.4, 0]],
      knee: [
        [robeD, 4.6, 4.4, 4.8, 0, -2.0, 0],
        [0x5c3a21, 4.2, 1.7, 5.8, 0, -5.6, 0.8] // Leather markoub shoes
      ]
    };
  }

  if (outfitId === 'gold') {
    const gold = 0xf5b700;
    const goldD = 0xb8860b;
    const royal = altColor ? 0x1d4ed8 : 0x991b1b;
    return {
      hips: [[royal, 9.4, 2.2, 5.4, 0, 0.3, 0], [gold, 9.8, 1.3, 5.8, 0, 1.1, 0]],
      torso: [
        [royal, 10.0, 11.2, 6.0, 0, 6.5, 0],
        [gold, 10.6, 3.6, 6.4, 0, 10.0, 0], // Golden shoulder/chest plate
        [goldD, 3.2, 3.2, 0.6, 0, 7.0, 3.1], // Champion emblem
        [gold, 2.0, 2.0, 0.8, 0, 7.0, 3.2],
        [gold, 10.4, 1.4, 6.3, 0, 1.6, 0],
        [royal, 9.4, 9.6, 0.6, 0, 6.6, -3.4], // Royal cape
        [gold, 9.6, 1.0, 0.7, 0, 2.0, -3.4],
        [skin, 3.2, 2.2, 3.2, 0, 12.8, 0]
      ],
      headExtra: [
        [gold, 8.6, 1.4, 8.0, 0, 9.5, 0], // Champion Crown
        [gold, 1.4, 1.8, 1.4, -3.2, 10.8, 3.0],
        [gold, 1.6, 2.4, 1.4, 0, 11.0, 3.2],
        [gold, 1.4, 1.8, 1.4, 3.2, 10.8, 3.0]
      ],
      armUpper: [[gold, 3.6, 3.2, 4.0, 0, -1.0, 0], [royal, 3.1, 3.2, 3.5, 0, -3.8, 0]],
      armLower: [[gold, 3.1, 3.8, 3.3, 0, -1.8, 0], [skin, 2.2, 2.4, 2.4, 0, -5.0, 0]],
      thigh: [[royal, 4.5, 7.4, 4.6, 0, -3.4, 0]],
      knee: [
        [gold, 4.3, 4.6, 4.4, 0, -2.0, 0],
        [goldD, 4.5, 1.9, 6.2, 0, -5.5, 0.8]
      ]
    };
  }

  return null; // original handled per character
}

function createOwaisModel(outfitId = 'original', altColor = false) {
  const C = {
    skin: 0xc08560, skinD: 0xa86f4e, hair: 0x17120f, hair2: 0x2c221c,
    black: altColor ? 0x262838 : 0x1c1b1f, pocket: 0x29282e,
    maroon: altColor ? 0x1e6091 : 0x7a2b3a, pink: altColor ? 0x67e8f9 : 0xd9808a,
    pants: 0x141418, shoe: 0xe8e4da, sole: 0xbdb6a8, white: 0xf4f1ea, eye: 0x2a170d, lip: 0x9a5546
  };

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: outfitId === 'gold' ? 0.35 : 0.85,
    metalness: outfitId === 'gold' ? 0.55 : 0.05,
    flatShading: true
  });

  const root = new THREE.Group();
  root.name = 'owais';
  root.scale.setScalar(0.055); // ~1.9 units tall in arena

  const custom = getOutfitParts('owais', outfitId, C.skin, C.skinD, altColor);

  const hipsBoxes = custom ? custom.hips : [[C.pants, 9.2, 2, 5, 0, 0.3, 0]];
  const hips = createBone(mat, 'hips', root, [0, 14, 0], hipsBoxes);

  // Torso
  let torsoBoxes;
  if (custom) {
    torsoBoxes = custom.torso;
  } else {
    torsoBoxes = [
      [C.black, 10, 11, 6, 0, 6.5, 0],
      [C.black, 10.3, 1.2, 6.3, 0, 1.4, 0],
      [C.pocket, 7, 3.6, 0.4, 0, 3.8, 3.1],
      [C.maroon, 8, 3.4, 2.4, 0, 10.8, -3.7],
      [C.maroon, 6, 1.6, 1.6, 0, 8.6, -3.5],
      [C.maroon, 2.6, 1.4, 6.6, -2.9, 12.4, 0],
      [C.maroon, 2.6, 1.4, 6.6, 2.9, 12.4, 0],
      [C.maroon, 0.4, 4.6, 0.4, -1.3, 9.6, 3.25],
      [C.maroon, 0.4, 5.6, 0.4, 0.1, 9.1, 3.25],
      [C.maroon, 0.8, 0.8, 0.6, -1.3, 7.3, 3.3],
      [C.maroon, 0.8, 0.8, 0.6, 0.1, 6.3, 3.3],
      [C.skin, 3.2, 2, 3.2, 0, 12.6, 0]
    ];
    const font = {
      C: ['111', '100', '100', '100', '111'],
      O: ['111', '101', '101', '101', '111'],
      U: ['101', '101', '101', '101', '111'],
      P: ['111', '101', '111', '100', '100']
    };
    [['C', 1, 9.6], ['O', 2.9, 9.6], ['U', 1, 7], ['P', 2.9, 7]].forEach(([l, x, y]) =>
      font[l].forEach((r, j) => [...r].forEach((v, i) => {
        if (v === '1') torsoBoxes.push([C.pink, 0.5, 0.45, 0.25, x + i * 0.5, y - j * 0.45, 3.1]);
      }))
    );
  }
  const chest = createBone(mat, 'torso', hips, [0, 0, 0], torsoBoxes);

  // Head (Owais exact likeness: curly hair + fade)
  const head = [
    [C.skin, 8, 8, 7.4, 0, 4, 0],
    [C.skin, 0.8, 2, 1.4, -4.3, 3.8, 0], [C.skin, 0.8, 2, 1.4, 4.3, 3.8, 0],
    [C.white, 1.6, 0.9, 0.2, -1.8, 4.4, 3.75], [C.white, 1.6, 0.9, 0.2, 1.8, 4.4, 3.75],
    [C.eye, 0.8, 0.9, 0.2, -1.7, 4.4, 3.85], [C.eye, 0.8, 0.9, 0.2, 1.7, 4.4, 3.85],
    [C.hair, 2.4, 0.6, 0.4, -1.9, 5.5, 3.8], [C.hair, 2.4, 0.6, 0.4, 1.9, 5.5, 3.8],
    [C.skinD, 1.3, 1.9, 0.8, 0, 3.3, 4],
    [C.lip, 2.4, 0.5, 0.2, 0, 1.5, 3.75],
    [C.hair2, 0.3, 3, 5, -4.1, 6.2, -1], [C.hair2, 0.3, 3, 5, 4.1, 6.2, -1],
    [C.hair2, 8.2, 4, 0.4, 0, 5.6, -3.8],
    [C.hair, 8.4, 1.4, 7.8, 0, 8.4, -0.1]
  ];
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let x = -3.6; x <= 3.7; x += 1.8) {
    for (let z = -3; z <= 3.2; z += 1.55) {
      const k = 1.6 + rnd() * 0.5;
      head.push([rnd() > 0.7 ? C.hair2 : C.hair, k, k, k, x + rnd() * 0.4 - 0.2, 9 + rnd() * 0.9 + (z > 0 ? 0.5 : 0), z]);
    }
  }
  [[-3.4, 7.6], [-2, 7.3], [-0.6, 7.7], [0.8, 7.2], [2.2, 7.6], [3.5, 7.4]].forEach(([x, y]) =>
    head.push([C.hair, 1.3, 1.4, 1.1, x, y, 3.8])
  );
  if (custom && custom.headExtra) head.push(...custom.headExtra);
  const headBone = createBone(mat, 'head', chest, [0, 13.4, 0], head);

  // Arms (split into arm + elbow for crisp punches/blocks) and Legs
  const bones = { root, hips, torso: chest, head: headBone };
  for (const [side, sx] of [['R', -1], ['L', 1]]) {
    const armUpper = custom ? custom.armUpper : [[C.black, 3.1, 5.4, 3.4, 0, -2.2, 0]];
    const armLower = custom ? custom.armLower : [
      [C.black, 3.0, 4.4, 3.3, 0, -2.0, 0],
      [C.maroon, 2.8, 1.3, 3.0, 0, -4.4, 0],
      [C.skin, 2.4, 2.6, 2.6, 0, -6.2, 0]
    ];
    const arm = createBone(mat, 'arm' + side, chest, [sx * 6.4, 11.4, 0], armUpper);
    const elbow = createBone(mat, 'elbow' + side, arm, [0, -5.0, 0], armLower);
    bones['arm' + side] = arm;
    bones['elbow' + side] = elbow;

    const thighBoxes = custom ? custom.thigh : [[C.pants, 4.3, 7.4, 4.4, 0, -3.4, 0]];
    const kneeBoxes = custom ? custom.knee : [
      [C.pants, 3.9, 5.4, 3.9, 0, -2.4, 0],
      [C.shoe, 4.4, 1.7, 6, 0, -5.6, 0.8],
      [C.sole, 4.6, 0.7, 6.2, 0, -6.65, 0.8],
      [C.white, 2, 0.3, 2, 0, -4.6, 2.2]
    ];
    const thigh = createBone(mat, 'thigh' + side, hips, [sx * 2.4, 0, 0], thighBoxes);
    const knee = createBone(mat, 'knee' + side, thigh, [0, -7, 0], kneeBoxes);
    bones['thigh' + side] = thigh;
    bones['knee' + side] = knee;
  }

  root.userData.bones = bones;
  return root;
}

function createSakartahModel(outfitId = 'original', altColor = false) {
  const C = {
    skin: 0xc48d68, skinD: 0xa97553, hair: 0x17110e, fade: 0x4a3428,
    grey: altColor ? 0x6b7a8f : 0xc9c9c7, greyD: altColor ? 0x526075 : 0xaaaaa8,
    tee: 0xf6f5f2, jean: altColor ? 0x3b4252 : 0x5f6067, jeanL: 0x8b8d94, jeanD: 0x45464c,
    shoe: 0xeeeae2, sole: 0xd2ccc0, zip: 0x77787c, white: 0xf4f1ea, eye: 0x2a170d, lip: 0xa5604f, chain: 0xcfd2d6
  };

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: outfitId === 'gold' ? 0.35 : 0.85,
    metalness: outfitId === 'gold' ? 0.55 : 0.05,
    flatShading: true
  });

  const root = new THREE.Group();
  root.name = 'sakartah';
  root.scale.setScalar(0.055);

  const custom = getOutfitParts('sakartah', outfitId, C.skin, C.skinD, altColor);

  const hipsBoxes = custom ? custom.hips : [[C.jean, 9.2, 2, 5, 0, 0.3, 0]];
  const hips = createBone(mat, 'hips', root, [0, 14, 0], hipsBoxes);

  // Torso
  let torsoBoxes;
  if (custom) {
    torsoBoxes = custom.torso;
  } else {
    torsoBoxes = [
      [C.tee, 8.4, 11, 5.4, 0, 6.6, 0],
      [C.tee, 8.8, 1.4, 5.7, 0, 0.9, 0],
      [C.grey, 9.8, 11, 2.6, 0, 6.9, -1.9],
      [C.greyD, 8, 4, 2.2, 0, 10.6, -3.9], [C.greyD, 6, 2, 1.4, 0, 7.8, -3.6],
      [C.grey, 3, 1.3, 4.6, -3.2, 12.7, -0.4], [C.grey, 3, 1.3, 4.6, 3.2, 12.7, -0.4],
      [C.skin, 3.2, 2.4, 3.2, 0, 13, 0],
      [C.chain, 2.2, 0.25, 0.2, 0, 11.9, 2.8],
      [C.chain, 0.25, 0.8, 0.2, -1.1, 12.4, 2.8],
      [C.chain, 0.25, 0.8, 0.2, 1.1, 12.4, 2.8]
    ];
    for (const sx of [-1, 1]) {
      [[11, 3.1], [8.3, 2.8], [5.6, 2.5], [3, 2.1]].forEach(([y, w]) => {
        const w2 = 5 - w;
        torsoBoxes.push(
          [C.grey, w2 + 1.6, 2.7, 6, sx * (5 - (w2 + 1.6) / 2), y, 0],
          [C.zip, 0.25, 2.7, 0.2, sx * (5 - w2 - 1.6), y, 3.05]
        );
      });
      torsoBoxes.push(
        [C.greyD, 4.6, 1.5, 6.2, sx * 2.7, 1.8, 0],
        [C.greyD, 2.8, 0.35, 0.2, sx * 3.1, 5.6, 3.1]
      );
    }
  }
  const chest = createBone(mat, 'torso', hips, [0, 0, 0], torsoBoxes);

  // Head (Sakartah exact likeness)
  const head = [
    [C.skin, 7.2, 6.4, 6.8, 0, 4.8, 0],
    [C.skin, 6.2, 1.4, 6.2, 0, 1.1, 0.2], [C.skin, 4.4, 0.6, 5.4, 0, 0.3, 0.5],
    [C.skin, 0.8, 2, 1.3, -4, 4.4, 0], [C.skin, 0.8, 2, 1.3, 4, 4.4, 0],
    [C.white, 1.5, 0.7, 0.2, -1.6, 4.8, 3.45], [C.white, 1.5, 0.7, 0.2, 1.6, 4.8, 3.45],
    [C.eye, 0.75, 0.7, 0.2, -1.5, 4.8, 3.55], [C.eye, 0.75, 0.7, 0.2, 1.5, 4.8, 3.55],
    [C.skinD, 1.6, 0.25, 0.3, -1.6, 5.25, 3.5], [C.skinD, 1.6, 0.25, 0.3, 1.6, 5.25, 3.5],
    [C.hair, 2.1, 0.45, 0.3, -1.7, 5.9, 3.5], [C.hair, 2.1, 0.45, 0.3, 1.7, 5.9, 3.5],
    [C.skin, 0.8, 1.8, 0.8, 0, 4.1, 3.7], [C.skinD, 1.4, 0.7, 0.9, 0, 3.3, 3.75],
    [C.lip, 2.2, 0.4, 0.25, 0, 2.1, 3.45], [C.lip, 1.7, 0.35, 0.25, 0, 1.7, 3.45],
    [C.lip, 0.4, 0.3, 0.25, 1.25, 2.35, 3.45],
    [C.fade, 0.3, 2.4, 4.6, -3.65, 6.4, -1], [C.fade, 0.3, 2.4, 4.6, 3.65, 6.4, -1],
    [C.fade, 7.3, 3.4, 0.3, 0, 5.8, -3.5],
    [C.hair, 7.4, 1.2, 7, 0, 8.4, -0.05]
  ];
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let x = -3; x <= 3.1; x += 1.2) {
    for (let z = -2.7; z <= 2.9; z += 1.1) {
      head.push([C.hair, 1.2, 0.6 + rnd() * 0.5, 1.1, x, 9.1 + (z > 0 ? z * 0.2 : 0) + rnd() * 0.3, z + rnd() * 0.3]);
    }
  }
  if (custom && custom.headExtra) head.push(...custom.headExtra);
  const headBone = createBone(mat, 'head', chest, [0, 13.8, 0], head);

  const bones = { root, hips, torso: chest, head: headBone };
  for (const [side, sx] of [['R', -1], ['L', 1]]) {
    const armUpper = custom ? custom.armUpper : [[C.grey, 3.2, 6, 3.8, 0, -2.4, 0]];
    const armLower = custom ? custom.armLower : [
      [C.grey, 3, 4, 3.4, 0, -1.7, 0],
      [C.greyD, 2.6, 1, 2.9, 0, -4, 0],
      [C.skin, 2, 2.2, 2.2, 0, -5.4, 0]
    ];
    const arm = createBone(mat, 'arm' + side, chest, [sx * 6.1, 11.4, 0], armUpper);
    const elbow = createBone(mat, 'elbow' + side, arm, [0, -5.2, 0], armLower);
    bones['arm' + side] = arm;
    bones['elbow' + side] = elbow;

    const thighBoxes = custom ? custom.thigh : [
      [C.jean, 4.5, 7.6, 4.8, 0, -3.4, 0],
      [C.jeanL, 2.2, 5, 0.2, 0, -3.8, 2.45]
    ];
    const kneeBoxes = custom ? custom.knee : [
      [C.jean, 4.6, 3, 4.8, 0, -1.2, 0],
      [C.jeanD, 4.9, 2.2, 5.1, 0, -3.6, 0],
      [C.jeanL, 2, 2.6, 0.2, 0, -1.2, 2.45],
      [C.shoe, 4.4, 1.9, 6.4, 0, -5.4, 0.9],
      [C.sole, 4.7, 0.8, 6.7, 0, -6.6, 0.9],
      [C.greyD, 2, 0.3, 1.8, 0, -4.6, 3]
    ];
    const thigh = createBone(mat, 'thigh' + side, hips, [sx * 2.4, 0, 0], thighBoxes);
    const knee = createBone(mat, 'knee' + side, thigh, [0, -7, 0], kneeBoxes);
    bones['thigh' + side] = thigh;
    bones['knee' + side] = knee;
  }

  root.userData.bones = bones;
  return root;
}

function createCharacterModel(charId, outfitId = 'original', altColor = false) {
  if (charId === 'sakartah') return createSakartahModel(outfitId, altColor);
  return createOwaisModel(outfitId, altColor);
}

// Arga (عرجة) as the Referee! Exact 3D likeness from arga.html (round glasses + big curly hair)
// wearing the iconic black-and-white striped Referee Jersey & whistle!
function createRefereeModel() {
  const C = {
    skin: 0xc99a76, skinD: 0xac7f5e, hair: 0x18120f, hair2: 0x2e231d,
    pants: 0x1d1d21, pantsL: 0x2a2a30, shoe: 0xeeeae2, sole: 0xd2ccc0,
    frame: 0x0e0e10, white: 0xf4f1ea, eye: 0x3a2012, lip: 0xb4665c, stubble: 0x8a6650,
    stripeW: 0xf8fafc, stripeB: 0x141418, gold: 0xfacc15
  };

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.05, flatShading: true });
  const root = new THREE.Group();
  root.name = 'arga_referee';
  root.scale.setScalar(0.054);

  const hips = createBone(mat, 'hips', root, [0, 14, 0], [[C.pants, 9.2, 2.2, 5, 0, 0.3, 0]]);

  // Striped Black & White Referee Shirt + Collar + Whistle!
  const torsoBoxes = [
    [C.stripeW, 9.4, 11.2, 5.6, 0, 6.6, 0],
    [C.stripeB, 9.6, 1.4, 5.8, 0, 1.1, 0], // Belt/waistband
    [C.stripeB, 4.4, 0.9, 4.4, 0, 12.3, 0], // Black collar
    [C.skin, 2.8, 2.4, 2.8, 0, 13, 0],
    // Lanyard & silver/gold whistle
    [C.stripeB, 0.35, 3.2, 0.25, -1.0, 10.6, 2.95],
    [C.stripeB, 0.35, 3.2, 0.25, 1.0, 10.6, 2.95],
    [C.gold, 1.1, 0.8, 0.9, 0, 8.7, 3.1]
  ];
  // Vertical black referee stripes front & back
  [-3.4, -1.15, 1.15, 3.4].forEach((sx) => {
    torsoBoxes.push([C.stripeB, 1.1, 10.6, 5.85, sx, 6.8, 0]);
  });
  const chest = createBone(mat, 'torso', hips, [0, 0, 0], torsoBoxes);

  // Arga's exact head from arga.html: round glasses, stubble, big layered curly hair!
  const head = [
    [C.skin, 7, 6.4, 6.8, 0, 4.8, 0],
    [C.skin, 5.8, 1.4, 6.2, 0, 1.1, 0.2], [C.skin, 3.8, 0.6, 5.4, 0, 0.3, 0.5],
    [C.skin, 0.8, 2, 1.3, -3.9, 4.4, 0], [C.skin, 0.8, 2, 1.3, 3.9, 4.4, 0],
    [C.white, 1.4, 0.7, 0.2, -1.7, 4.6, 3.45], [C.white, 1.4, 0.7, 0.2, 1.7, 4.6, 3.45],
    [C.eye, 0.7, 0.7, 0.2, -1.65, 4.6, 3.55], [C.eye, 0.7, 0.7, 0.2, 1.65, 4.6, 3.55],
    [C.hair, 2.2, 0.5, 0.3, -1.8, 6.4, 3.5], [C.hair, 2.2, 0.5, 0.3, 1.8, 6.4, 3.5],
    [C.skin, 0.8, 2, 0.8, 0, 3.8, 3.7], [C.skinD, 1.4, 0.7, 0.9, 0, 3, 3.75],
    [C.stubble, 2, 0.2, 0.2, 0, 2.35, 3.45],
    [C.lip, 2.1, 0.7, 0.25, 0, 1.8, 3.45],
    [C.stubble, 2.4, 0.4, 0.2, 0, 0.4, 3.25],
    [C.frame, 0.9, 0.3, 0.3, 0, 4.9, 4.3],
    [C.hair2, 7.4, 4, 1, 0, 6.2, -3.4]
  ];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      head.push([C.frame, 0.65, 0.65, 0.3, sx * 1.85 + Math.cos(a) * 1.45, 4.6 + Math.sin(a) * 1.45, 4.3]);
    }
    head.push([C.frame, 0.8, 0.3, 0.3, sx * 3.6, 4.9, 4.1], [C.frame, 0.25, 0.3, 4.2, sx * 4, 4.9, 2]);
  }
  let s = 23;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  [[7.8, 4.2, 3.4], [9.4, 4.6, 3.8], [11, 3.9, 3.1], [12.3, 2.4, 2]].forEach(([y, rx, rz]) => {
    for (let x = -rx; x <= rx + 0.1; x += 1.5) {
      for (let z = -rz; z <= rz + 0.1; z += 1.5) {
        const k = 1.5 + rnd() * 0.6;
        if ((x / rx) ** 2 + (z / rz) ** 2 < 1.7) {
          head.push([rnd() > 0.72 ? C.hair2 : C.hair, k, k, k, x + rnd() * 0.5 - 0.25, y + rnd() * 0.6, z + rnd() * 0.5 - 0.4]);
        }
      }
    }
  });
  const headBone = createBone(mat, 'head', chest, [0, 13.8, 0], head);

  // Arms with elbows (so Arga can put hands on head in shock, point, or wave!)
  const bones = { hips, torso: chest, head: headBone };
  for (const [side, sx] of [['R', -1], ['L', 1]]) {
    const arm = createBone(mat, 'arm' + side, chest, [sx * 6.1, 11.4, 0], [
      [C.stripeW, 3.2, 4.6, 3.6, 0, -1.7, 0],
      [C.stripeB, 3.3, 1.2, 3.7, 0, -2.0, 0],
      [C.skin, 2.3, 1.8, 2.5, 0, -4.8, 0]
    ]);
    const elbow = createBone(mat, 'elbow' + side, arm, [0, -5.2, 0], [
      [C.skin, 2.2, 5, 2.4, 0, -2.2, 0],
      [C.skin, 2, 2.2, 2.2, 0, -5.4, 0]
    ]);
    bones['arm' + side] = arm;
    bones['elbow' + side] = elbow;

    const thigh = createBone(mat, 'thigh' + side, hips, [sx * 2.4, 0, 0], [
      [C.pants, 4.5, 7.6, 4.8, 0, -3.4, 0],
      [C.pantsL, 2.2, 5, 0.2, 0, -3.8, 2.45]
    ]);
    const knee = createBone(mat, 'knee' + side, thigh, [0, -7, 0], [
      [C.pants, 4.6, 3, 4.8, 0, -1.2, 0],
      [C.pants, 4.9, 2.2, 5.1, 0, -3.6, 0],
      [C.pantsL, 2, 2.6, 0.2, 0, -1.2, 2.45],
      [C.shoe, 4.4, 1.9, 6.4, 0, -5.4, 0.9],
      [C.sole, 4.7, 0.8, 6.7, 0, -6.6, 0.9],
      [C.sole, 2, 0.3, 1.8, 0, -4.6, 3]
    ]);
    bones['thigh' + side] = thigh;
    bones['knee' + side] = knee;
  }

  root.userData.bones = bones;
  return root;
}

window.GAME.CHARACTERS = CHARACTERS;
window.GAME.OUTFITS = OUTFITS;
window.GAME.createCharacterModel = createCharacterModel;
window.GAME.createRefereeModel = createRefereeModel;
