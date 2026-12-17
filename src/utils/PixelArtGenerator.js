/**
 * Procedural 2D Pixel Art Texture & Animation Generator
 * Creates crisp dark-fantasy spritesheets and backgrounds at runtime
 * with zero dependency on external image files.
 */

const PALETTE = {
  '.': null,
  // Outlines & shadows
  'k': '#0a0712',
  'd': '#1a102b',
  // Purples
  'p': '#381e5c',
  'P': '#6e3ba8',
  'v': '#a66cff',
  // Ghostly Cyan (Soul)
  'c': '#188899',
  'C': '#4de6f5',
  'w': '#c8fcff',
  // Wolf Fur / Greys
  'g': '#31374a',
  'G': '#56607d',
  's': '#8893b0',
  // Eyes / Danger Red / Amber
  'r': '#9e1c34',
  'R': '#ff3b5c',
  'y': '#ffd257',
  // Slime Water / Acid
  'b': '#1c4f7a',
  'B': '#3489c7',
  'a': '#5cd67c',
  'A': '#a6ffb8',
  // Skeleton Bone
  'o': '#8a8299',
  'O': '#cbc3db',
  'W': '#f0ecf7',
  // Metal / Wood
  'm': '#4f5569',
  'M': '#94a0bd'
};

function drawGridToContext(ctx, grid, offsetX, offsetY, scale = 1) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(offsetX + x * scale, offsetY + y * scale, scale, scale);
    }
  }
}

function createTwoFrameSprite(scene, key, frame0, frame1, animKey, frameRate = 3) {
  if (scene.textures.exists(key)) return;
  const w = 16;
  const h = 16;
  const pixelScale = 2; // 32x32 per frame
  const fw = w * pixelScale;
  const fh = h * pixelScale;

  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  drawGridToContext(ctx, frame0, 0, 0, pixelScale);
  drawGridToContext(ctx, frame1, fw, 0, pixelScale);

  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);

  if (!scene.anims.exists(animKey)) {
    scene.anims.create({
      key: animKey,
      frames: [
        { key, frame: 0 },
        { key, frame: 1 }
      ],
      frameRate,
      repeat: -1
    });
  }
}

const SOUL_FRAME_0 = [
  '......cccc......',
  '....ccCCCCcc....',
  '...cCCwwwwCCc...',
  '..cCCwwwwwwCCc..',
  '..cCwwkwwkwwCc..',
  '..cCwwCwwCwwCc..',
  '..cCCwwwwwwCCc..',
  '...cCCCCCCCCc...',
  '...pcCCCCCCcp...',
  '..pPcCCCCCCcPp..',
  '...pcCCCCCCcp...',
  '....ccCCCCcc....',
  '.....cCCCcc.....',
  '......cCc.......',
  '.......c........',
  '................'
];

const SOUL_FRAME_1 = [
  '................',
  '......cccc......',
  '....ccCCCCcc....',
  '...cCCwwwwCCc...',
  '..cCCwwwwwwCCc..',
  '..cCwwkwwkwwCc..',
  '..cCwwCwwCwwCc..',
  '..cCCwwwwwwCCc..',
  '..pcCCCCCCCCcp..',
  '...pCCCCCCCCp...',
  '....ccCCCCcc....',
  '....pcCCCCcp....',
  '.....ccCCc......',
  '......cCc.......',
  '.....c..........',
  '................'
];

// Facing left (enemies face left; flipX=true when player uses them)
const WOLF_FRAME_0 = [
  '................',
  '....kk..kk......',
  '...kGk..kGk.....',
  '..kGGkkkkGGk....',
  '.kGGgGGGGGGkk...',
  'kGRGggGGGGGGGk..',
  'kGGGGgGGGGGGSGk.',
  '.kWWkGGGGGGGGGGk',
  '..kk.kGGGGGGGgGk',
  '.....kGGGgGGGgk.',
  '....kGGk..kGGk..',
  '...kGGk....kGk..',
  '...kGk.....kGk..',
  '..kggk....kggk..',
  '..kkk......kkk..',
  '................'
].map((r) => r.replace(/S/g, 's'));

const WOLF_FRAME_1 = [
  '................',
  '................',
  '....kk..kk......',
  '...kGk..kGk.....',
  '..kGGkkkkGGk....',
  '.kGGgGGGGGGkk...',
  'kGRGggGGGGGGGkk.',
  'kGGGGgGGGGGGsGGk',
  '.kWWkGGGGGGGGGGk',
  '..kk.kGGGGGGGgk.',
  '....kGGk..kGGk..',
  '....kGk....kGk..',
  '...kGk.....kGk..',
  '...kggk...kggk..',
  '...kkk.....kkk..',
  '................'
];

const SLIME_FRAME_0 = [
  '................',
  '................',
  '................',
  '.....kkkkkk.....',
  '...kkBBBBBBkk...',
  '..kBBBaBBBBBBk..',
  '.kBBBAaBBBBBBBk.',
  '.kBBBBBBBBBBBBk.',
  'kBBkWBBBBkWBBBBk',
  'kBBkkBBBBkkBBBBk',
  'kBBBBBBBBBBBBBBk',
  'kBbBBBBaaBBBBbBk',
  'kbbbBBBBBBBBbbbk',
  '.kbbbbbbbbbbbbk.',
  '..kkkkkkkkkkkk..',
  '................'
];

const SLIME_FRAME_1 = [
  '................',
  '................',
  '................',
  '................',
  '....kkkkkkkk....',
  '..kkBBBBBBBBkk..',
  '.kBBBaBBBBBBBBk.',
  'kBBBAaBBBBBBBBBk',
  'kBBkWBBBBkWBBBBk',
  'kBBkkBBBBkkBBBBk',
  'kBBBBBBBBBBBBBBk',
  'kBbbBBaaBBBBbbBk',
  'kbbbbBBBBBBbbbbk',
  'kbbbbbbbbbbbbbbk',
  '.kkkkkkkkkkkkkk.',
  '................'
];

const SKELETON_FRAME_0 = [
  '......kkkk......',
  '.....kWWWWk.....',
  '....kWWOOOWk....',
  '....kWkPWkPk....',
  '....kWWWWWWk....',
  '.....kOkOkO.....',
  '..k...kkkk..kk..',
  '.kMk.kOOOOkkmmk.',
  '.kMk.kWkkWkkMmk.',
  '..kMkkOOOOkkmmk.',
  '...kk.kOOkk.kk..',
  '.....kOkkOk.....',
  '.....kOk.kOk....',
  '....kOOk.kOOk...',
  '....kkk...kkk...',
  '................'
];

const SKELETON_FRAME_1 = [
  '................',
  '......kkkk......',
  '.....kWWWWk.....',
  '....kWWOOOWk....',
  '....kWkPWkPk....',
  '....kWWWWWWk....',
  '.k...kOkOkO.....',
  '.kMk..kkkk..kk..',
  '..kMkkOOOOkkmmk.',
  '...kkkWkkWkkMmk.',
  '.....kOOOOkkmmk.',
  '.....kOkkOk.kk..',
  '....kOk..kOk....',
  '....kOOk.kOOk...',
  '....kkk...kkk...',
  '................'
];

const DIRE_WOLF_FRAME_0 = [
  '...kk....kk.....',
  '..kPk...kPk.....',
  '..kPPkkkPPkk....',
  '.kPPPpPPPPPPkk..',
  'kPRPgPPvPPPPPPk.',
  'kPPPgPvvPPPPPPPk',
  '.kWWkPPPPPPvPPPk',
  '..kk.kPPPPPPPpPk',
  '....kPPPgPPPPpk.',
  '...kPPPk..kPPk..',
  '..kPPk.....kPk..',
  '..kPk......kPk..',
  '.kppk.....kppk..',
  '.kkk.......kkk..',
  '................',
  '................'
];

const DIRE_WOLF_FRAME_1 = [
  '................',
  '...kk....kk.....',
  '..kPk...kPk.....',
  '..kPPkkkPPkk....',
  '.kPPPpPPPPPPkk..',
  'kPRPgPPvPPPPPPkk',
  'kPPPgPvvPPPPPPPk',
  '.kWWkPPPPPPvPPPk',
  '..kk.kPPPPPPPpk.',
  '...kPPPk..kPPk..',
  '...kPk.....kPk..',
  '..kPk......kPk..',
  '..kppk....kppk..',
  '..kkk......kkk..',
  '................',
  '................'
];

function createCursedForestBackground(scene) {
  const key = 'bg_cursed_forest';
  if (scene.textures.exists(key)) return;

  const w = 640;
  const h = 360;
  const canvasTex = scene.textures.createCanvas(key, w, h);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  // Sky gradient bands (pixel-art stepped dark purple to midnight blue)
  const skyBands = ['#090612', '#110a21', '#180f2e', '#1f153b', '#221c44'];
  const bandH = Math.ceil(230 / skyBands.length);
  skyBands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, w, bandH + 2);
  });

  // Crescent Moon
  ctx.fillStyle = '#c8d6f0';
  ctx.fillRect(496, 36, 36, 36);
  ctx.fillRect(492, 42, 44, 24);
  ctx.fillRect(502, 32, 24, 44);
  ctx.fillStyle = '#110a21';
  ctx.fillRect(508, 34, 30, 34);
  ctx.fillRect(504, 40, 32, 22);

  // Distant pixel stars
  ctx.fillStyle = '#6f85b8';
  const stars = [
    [40, 28], [92, 54], [148, 22], [210, 44], [288, 30],
    [354, 62], [412, 26], [460, 74], [578, 42], [608, 86]
  ];
  for (const [sx, sy] of stars) {
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Far misty forest silhouettes
  ctx.fillStyle = '#140e26';
  for (let x = 0; x < w; x += 26) {
    const th = 70 + ((x * 19) % 55);
    ctx.fillRect(x, 225 - th, 16, th);
    ctx.fillRect(x - 6, 225 - th + 18, 28, 12);
    ctx.fillRect(x - 10, 225 - th + 36, 36, 14);
  }

  // Forgotten stone ruins in mid-ground
  ctx.fillStyle = '#25213d';
  ctx.fillRect(264, 152, 22, 78);
  ctx.fillRect(258, 148, 34, 8);
  ctx.fillRect(342, 168, 20, 62);
  ctx.fillRect(338, 164, 28, 8);
  ctx.fillRect(264, 152, 98, 10);
  // Cracks & moss on ruins
  ctx.fillStyle = '#151024';
  ctx.fillRect(272, 174, 4, 28);
  ctx.fillRect(348, 184, 4, 20);
  ctx.fillStyle = '#244d47';
  ctx.fillRect(260, 148, 12, 4);
  ctx.fillRect(344, 164, 14, 4);

  // Foreground twisted dark trees
  ctx.fillStyle = '#0d0818';
  const trunks = [24, 118, 520, 594];
  for (const tx of trunks) {
    ctx.fillRect(tx, 58, 24, 185);
    ctx.fillRect(tx - 16, 94, 22, 8);
    ctx.fillRect(tx + 18, 112, 26, 8);
    ctx.fillRect(tx - 24, 86, 14, 6);
    ctx.fillRect(tx + 36, 104, 16, 6);
  }

  // Ground mist layer
  ctx.fillStyle = 'rgba(77, 230, 245, 0.06)';
  ctx.fillRect(0, 214, w, 18);

  // Battleground floor (stone & cursed forest earth)
  ctx.fillStyle = '#171124';
  ctx.fillRect(0, 226, w, 134);
  ctx.fillStyle = '#221a36';
  ctx.fillRect(0, 226, w, 6);

  // Ground stones / grass tufts
  ctx.fillStyle = '#2b2242';
  for (let gx = 16; gx < w; gx += 44) {
    ctx.fillRect(gx, 236 + ((gx * 7) % 14), 18, 4);
  }
  ctx.fillStyle = '#1d3c47';
  for (let mx = 30; mx < w; mx += 64) {
    ctx.fillRect(mx, 224, 6, 4);
    ctx.fillRect(mx + 2, 220, 2, 4);
  }

  // Ghostly cyan spores
  ctx.fillStyle = '#5ef2ff';
  const spores = [
    [88, 182], [176, 158], [298, 192], [430, 166], [516, 198]
  ];
  for (const [px, py] of spores) {
    ctx.fillRect(px, py, 2, 2);
  }

  canvasTex.refresh();
}

function createParticleTexture(scene) {
  const key = 'fx_particle';
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, 4, 4);
  const ctx = canvasTex.getContext();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 4, 4);
  canvasTex.refresh();
}

function createSoulOrbTexture(scene) {
  const key = 'fx_soul_orb';
  if (scene.textures.exists(key)) return;
  const orbGrid = [
    '....cccc....',
    '..ccCCCCcc..',
    '.cCCwwwwCCc.',
    '.cCwwwwwwCc.',
    'cCCwwwwwwCCc',
    'cCwwwwwwwwCc',
    'cCwwwwwwwwCc',
    'cCCwwwwwwCCc',
    '.cCwwwwwwCc.',
    '.cCCwwwwCCc.',
    '..ccCCCCcc..',
    '....cccc....'
  ];
  const scale = 2; // 24x24 crisp pixel orb
  const canvasTex = scene.textures.createCanvas(key, 12 * scale, 12 * scale);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  drawGridToContext(ctx, orbGrid, 0, 0, scale);
  canvasTex.refresh();
}

function createEyeGlowTexture(scene) {
  const key = 'fx_eye_glow';
  if (scene.textures.exists(key)) return;
  const eyeGrid = [
    '.cC....Cc.',
    'cCwC..CwCc',
    '.cC....Cc.'
  ];
  const scale = 2; // 20x6 twin cyan glowing eyes
  const canvasTex = scene.textures.createCanvas(key, 10 * scale, 3 * scale);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  drawGridToContext(ctx, eyeGrid, 0, 0, scale);
  canvasTex.refresh();
}

const FATEHOWL_PALETTE = {
  '.': null,
  'k': '#221d1a', // crisp dark outline
  'f': '#a8a196', // primary warm taupe-grey fur
  'F': '#857e74', // shaded grey fur
  'e': '#eae4d7', // cream/off-white fur (chest, muzzle, inner limbs, tail underside)
  'd': '#4a3f37', // dark charcoal-brown (ear tips, hair tuft, nose, collar tuft, paw pads)
  't': '#5ad1c2', // bright teal/mint-cyan eyes
  's': '#3d3f42', // dark charcoal athletic shorts
  'y': '#f2dc72', // yellow/gold shorts trim & front drawstring
  'c': '#6cc5d6'  // light cyan shorts side accent stripe
};

// 18x20 upright muscular werewolf adventurer facing left (flipX=true on player side -> faces right)
const FATEHOWL_FRAME_0 = [
  '.....kk...kk......',
  '....kdk..kdk......',
  '....kfkddkfk......',
  '...kfffffffk......',
  '..kftefftefk......',
  '..kdeeefeeek......',
  '...keeeeeeek......',
  '....kkddkkk.......',
  '..kkfffefffkk.....',
  '.kffffeeeffffk....',
  '.kffkfeeefkffk....',
  '.kdekfeeefkedk....',
  '..kk.ksssk.kk..kk.',
  '.....ksyck....kffk',
  '....kssyssk..kfeek',
  '....ksycysk.kfeek.',
  '....kyyyyykkfeek..',
  '....kffkkffk.kk...',
  '....kefkkefk......',
  '...kdddkkdddk.....'
];

const FATEHOWL_FRAME_1 = [
  '..................',
  '.....kk...kk......',
  '....kdk..kdk......',
  '....kfkddkfk......',
  '...kfffffffk......',
  '..kftefftefk......',
  '..kdeeefeeek......',
  '...keeeeeeek......',
  '..kkffddfffkk.....',
  '.kffffeeeffffk....',
  '.kffkfeeefkffk....',
  '.kdekfeeefkedk....',
  '..kk.ksssk.kk.kk..',
  '.....ksyck...kffk.',
  '....kssyssk..kfeek',
  '....ksycysk.kfeek.',
  '....kyyyyykkfeek..',
  '....kffkkffk.kk...',
  '....kefkkefk......',
  '...kdddkkdddk.....'
];

function drawCustomGrid(ctx, grid, palette, offsetX, offsetY, scale = 2) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(offsetX + x * scale, offsetY + y * scale, scale, scale);
    }
  }
}

function createFatehowlSprite(scene) {
  const key = 'monster_fatehowl';
  if (scene.textures.exists(key)) return;
  const pixelScale = 2;
  const fw = 18 * pixelScale; // 36
  const fh = 20 * pixelScale; // 40

  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  drawCustomGrid(ctx, FATEHOWL_FRAME_0, FATEHOWL_PALETTE, 0, 0, pixelScale);
  drawCustomGrid(ctx, FATEHOWL_FRAME_1, FATEHOWL_PALETTE, fw, 0, pixelScale);

  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);

  if (!scene.anims.exists('fatehowl_idle')) {
    scene.anims.create({
      key: 'fatehowl_idle',
      frames: [
        { key, frame: 0 },
        { key, frame: 1 }
      ],
      frameRate: 3,
      repeat: -1
    });
  }
}

/**
 * Warmer dawn/twilight Cave Exit background transitioning from dark cave mouth on the left
 * into a golden-peach sunrise horizon and distant First Town silhouettes on the right.
 */
function createCaveExitBackground(scene) {
  const key = 'bg_cave_exit';
  if (scene.textures.exists(key)) return;
  const w = 640;
  const h = 360;
  const canvasTex = scene.textures.createCanvas(key, w, h);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  // Dawn/twilight sky bands
  const bands = ['#231b3d', '#3e2954', '#6b3e62', '#a85a63', '#dc8760', '#f4c078'];
  const bh = Math.ceil(236 / bands.length);
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh, w, bh + 2);
  });

  // Rising warm dawn sun on the right horizon
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(468, 168, 56, 56);
  ctx.fillRect(462, 176, 68, 40);
  ctx.fillStyle = '#fff6d6';
  ctx.fillRect(476, 176, 40, 40);

  // Distant rolling twilight hills
  ctx.fillStyle = '#3c2b47';
  for (let x = 160; x < w; x += 28) {
    const hillH = 34 + ((x * 13) % 28);
    ctx.fillRect(x, 236 - hillH, 32, hillH);
  }

  // Distant silhouette of Dawnwatch town roofs & warm lanterns
  ctx.fillStyle = '#291d36';
  ctx.fillRect(450, 204, 24, 32);
  ctx.fillRect(482, 196, 30, 40);
  ctx.fillRect(520, 208, 22, 28);
  ctx.fillStyle = '#ffcf66';
  ctx.fillRect(458, 216, 4, 4);
  ctx.fillRect(492, 212, 4, 4);
  ctx.fillRect(502, 212, 4, 4);
  ctx.fillRect(528, 220, 4, 4);

  // Left-side dark cave arch framing the exit
  ctx.fillStyle = '#120b1f';
  ctx.fillRect(0, 0, 152, 360);
  ctx.fillRect(152, 0, 56, 72);
  ctx.fillRect(208, 0, 36, 42);
  ctx.fillStyle = '#1e1430';
  ctx.fillRect(142, 60, 18, 184);
  ctx.fillRect(156, 48, 22, 36);

  // Path & grass ground
  ctx.fillStyle = '#2b202e';
  ctx.fillRect(0, 236, w, 124);
  ctx.fillStyle = '#5e4648';
  ctx.fillRect(110, 246, 530, 34);
  ctx.fillStyle = '#85655c';
  for (let gx = 128; gx < w; gx += 38) {
    ctx.fillRect(gx, 256 + ((gx * 5) % 10), 18, 4);
  }
  ctx.fillStyle = '#3a4a3e';
  ctx.fillRect(152, 234, 488, 10);

  canvasTex.refresh();
}

/**
 * Warmer dawn/twilight First Town Hub (Dawnwatch) background with cobblestone square
 * and three distinct interactive landmarks: Quest Board, Item Shop, and Tavern.
 */
function createTownBackground(scene) {
  const key = 'bg_town_dawnwatch';
  if (scene.textures.exists(key)) return;
  const w = 640;
  const h = 360;
  const canvasTex = scene.textures.createCanvas(key, w, h);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  // Dawn/twilight sky
  const bands = ['#1f1938', '#38264f', '#633c5e', '#9e5662', '#d6835e', '#f0be7a'];
  const bh = Math.ceil(224 / bands.length);
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh, w, bh + 2);
  });

  // Distant timber silhouettes & low hills
  ctx.fillStyle = '#352542';
  ctx.fillRect(0, 188, w, 40);
  ctx.fillStyle = '#2a1d36';
  for (let x = 0; x < w; x += 48) {
    ctx.fillRect(x, 174 + ((x * 7) % 14), 26, 22);
  }

  // ---- BUILDING 1 (Left-Center, x=130..226): QUEST BOARD PAVILION ----
  ctx.fillStyle = '#472c22';
  ctx.fillRect(142, 166, 8, 66);
  ctx.fillRect(210, 166, 8, 66);
  ctx.fillStyle = '#694331';
  ctx.fillRect(148, 174, 64, 42);
  ctx.fillStyle = '#3d241b';
  ctx.fillRect(134, 156, 92, 12);
  // Pinned quest parchments
  ctx.fillStyle = '#efe0b9';
  ctx.fillRect(156, 182, 14, 16);
  ctx.fillRect(174, 180, 14, 18);
  ctx.fillRect(192, 184, 12, 14);
  ctx.fillStyle = '#d44c54';
  ctx.fillRect(162, 180, 3, 3);
  ctx.fillRect(180, 178, 3, 3);
  ctx.fillRect(197, 182, 3, 3);

  // ---- BUILDING 2 (Center, x=268..396): ITEM SHOP ----
  ctx.fillStyle = '#4a353b';
  ctx.fillRect(276, 136, 112, 96);
  // Roof
  ctx.fillStyle = '#2c2238';
  ctx.fillRect(268, 124, 128, 16);
  ctx.fillRect(278, 114, 108, 12);
  // Striped awning
  for (let ax = 276; ax < 388; ax += 14) {
    ctx.fillStyle = ((ax / 14) | 0) % 2 === 0 ? '#c94c4c' : '#f2dc9b';
    ctx.fillRect(ax, 168, 14, 12);
  }
  // Shop door & warm lit window
  ctx.fillStyle = '#2e1d18';
  ctx.fillRect(292, 188, 26, 44);
  ctx.fillStyle = '#ffd978';
  ctx.fillRect(334, 186, 38, 24);
  ctx.fillStyle = '#4a353b';
  ctx.fillRect(352, 186, 3, 24);
  ctx.fillRect(334, 197, 38, 3);

  // ---- BUILDING 3 (Right, x=440..606): THE AMBER HEARTH TAVERN ----
  ctx.fillStyle = '#573a32';
  ctx.fillRect(452, 114, 144, 118);
  // Steep roof & chimney
  ctx.fillStyle = '#33202e';
  ctx.fillRect(442, 102, 164, 16);
  ctx.fillRect(458, 88, 132, 16);
  ctx.fillRect(558, 66, 16, 26);
  // Timber beams
  ctx.fillStyle = '#3b251e';
  ctx.fillRect(452, 158, 144, 6);
  ctx.fillRect(498, 114, 6, 118);
  ctx.fillRect(548, 114, 6, 118);
  // Glowing tavern windows & arched door
  ctx.fillStyle = '#ffcf66';
  ctx.fillRect(466, 128, 24, 20);
  ctx.fillRect(512, 128, 26, 20);
  ctx.fillRect(562, 128, 22, 20);
  ctx.fillStyle = '#361f18';
  ctx.fillRect(508, 180, 32, 52);
  ctx.fillStyle = '#ffd978';
  ctx.fillRect(516, 190, 16, 14);

  // Warm street lanterns
  const lanterns = [116, 248, 420];
  for (const lx of lanterns) {
    ctx.fillStyle = '#241a2b';
    ctx.fillRect(lx, 176, 4, 56);
    ctx.fillStyle = '#ffd978';
    ctx.fillRect(lx - 2, 172, 8, 8);
    ctx.fillStyle = 'rgba(255, 217, 120, 0.2)';
    ctx.fillRect(lx - 10, 164, 24, 24);
  }

  // Far-left Dungeon Gate signpost
  ctx.fillStyle = '#2a2238';
  ctx.fillRect(24, 162, 54, 70);
  ctx.fillStyle = '#120b1f';
  ctx.fillRect(34, 176, 34, 56);
  ctx.fillStyle = '#5ef2ff';
  ctx.fillRect(48, 170, 6, 4);

  // Cobblestone town square
  ctx.fillStyle = '#3a303d';
  ctx.fillRect(0, 232, w, 128);
  ctx.fillStyle = '#524454';
  ctx.fillRect(0, 232, w, 8);
  ctx.fillStyle = '#483b4a';
  for (let y = 246; y < 344; y += 16) {
    for (let x = (y % 32 === 0 ? 8 : 22); x < w; x += 34) {
      ctx.fillRect(x, y, 22, 8);
    }
  }

  canvasTex.refresh();
}

export function generateAllPixelArt(scene) {
  createCursedForestBackground(scene);
  createCaveExitBackground(scene);
  createTownBackground(scene);
  createParticleTexture(scene);
  createSoulOrbTexture(scene);
  createEyeGlowTexture(scene);

  createTwoFrameSprite(scene, 'player_soul', SOUL_FRAME_0, SOUL_FRAME_1, 'soul_idle', 3);
  createTwoFrameSprite(scene, 'monster_wolf', WOLF_FRAME_0, WOLF_FRAME_1, 'wolf_idle', 4);
  createTwoFrameSprite(scene, 'monster_slime', SLIME_FRAME_0, SLIME_FRAME_1, 'slime_idle', 3);
  createTwoFrameSprite(scene, 'monster_skeleton', SKELETON_FRAME_0, SKELETON_FRAME_1, 'skeleton_idle', 3);
  createTwoFrameSprite(scene, 'monster_dire_wolf', DIRE_WOLF_FRAME_0, DIRE_WOLF_FRAME_1, 'dire_wolf_idle', 4);
  createFatehowlSprite(scene);
}
