// Motor de mundo isométrico y generador procedural de sprites Pixel Art
// THE WITCHER: LEGACY OF THE SCHOOLS

const TILE_W = 48;
const TILE_H = 24;
const MAP_SIZE = 24;

// 0: pasto oscuro, 1: pasto musgo/claro, 2: camino tierra, 3: agua pantano, 4: piedra ruinas
const WORLD_MAP = [
  [0,0,0,1,0,0,0,0,1,0,2,2,0,0,0,1,0,0,0,0,1,0,0,0],
  [0,1,0,0,0,1,0,0,0,2,2,0,0,1,0,0,0,1,0,0,0,0,1,0],
  [0,0,0,0,1,0,0,0,2,2,0,0,0,0,0,0,0,0,0,1,0,0,0,0],
  [1,0,0,0,0,0,0,2,2,0,0,0,1,0,0,0,1,0,0,0,0,0,1,0],
  [0,0,1,0,0,0,2,2,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,2,2,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0],
  [0,1,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,2,2,0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0,0,1,0],
  [0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4,0,0,0],
  [0,0,2,0,0,0,1,0,0,0,0,0,0,1,0,0,0,4,4,4,4,4,0,0],
  [0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4,4,4,0,0],
  [2,2,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,4,4,4,0,0,0],
  [2,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0],
  [0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,3,3,3,0,0,0,0,0],
  [0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,3,3,3,3,3,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,1,0,0,0,0,3,3,3,3,3,3,0,0,1,0],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,3,3,3,0,0,0,0,0],
  [0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,3,3,3,0,0,0,0,0,0],
  [0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0],
  [0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,0],
  [0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
];

// Objetos estáticos del mundo (árboles, casas, ruinas, tocones, hierbas)
const WORLD_PROPS = [
  // Aldea Valdombra
  { type: 'house', x: 3.5, y: 4.5, solid: true, light: true },
  { type: 'house', x: 7.5, y: 2.5, solid: true, light: true },
  { type: 'house', x: 1.8, y: 8.5, solid: true, light: true },
  { type: 'lantern', x: 5.5, y: 5.2, solid: false, light: true },
  { type: 'lantern', x: 9.2, y: 3.4, solid: false, light: true },

  // Árboles alrededor de la aldea y bosque
  { type: 'tree', x: 1.5, y: 1.5, solid: true },
  { type: 'tree', x: 5.5, y: 1.2, solid: true },
  { type: 'tree', x: 12.5, y: 2.2, solid: true },
  { type: 'tree', x: 14.5, y: 4.5, solid: true },
  { type: 'tree', x: 11.2, y: 7.5, solid: true },
  { type: 'tree', x: 13.8, y: 10.2, solid: true },
  { type: 'tree', x: 6.2, y: 11.5, solid: true },
  { type: 'tree', x: 3.2, y: 13.2, solid: true },
  { type: 'tree', x: 9.5, y: 14.2, solid: true },
  { type: 'tree', x: 12.5, y: 16.5, solid: true },
  { type: 'tree', x: 20.5, y: 13.5, solid: true },
  { type: 'tree', x: 21.5, y: 6.5, solid: true },
  { type: 'tree', x: 16.5, y: 2.5, solid: true },

  // Ruinas al este (zona de anomalía y necrófagos)
  { type: 'ruin', x: 18.5, y: 8.5, solid: true, light: true },
  { type: 'ruin', x: 20.8, y: 10.2, solid: true },

  // Tocones y detalles orgánicos
  { type: 'stump', x: 8.2, y: 7.8, solid: true },
  { type: 'stump', x: 14.5, y: 12.8, solid: true },
  { type: 'tuft', x: 4.5, y: 7.2, solid: false },
  { type: 'tuft', x: 6.8, y: 8.5, solid: false },
  { type: 'tuft', x: 10.5, y: 5.8, solid: false },
  { type: 'tuft', x: 12.2, y: 11.4, solid: false },
  { type: 'tuft', x: 15.5, y: 14.8, solid: false },
  { type: 'tuft', x: 17.5, y: 6.5, solid: false },
  { type: 'tuft', x: 19.2, y: 12.5, solid: false },

  // Hierbas recolectables
  { type: 'herb', x: 7.2, y: 13.5, solid: false, collected: false },
  { type: 'herb', x: 13.2, y: 5.5, solid: false, collected: false }
];

function tileToScreen(tx, ty) {
  return {
    x: (tx - ty) * (TILE_W / 2),
    y: (tx + ty) * (TILE_H / 2)
  };
}

function screenToTile(sx, sy) {
  return {
    x: (sx / (TILE_W / 2) + sy / (TILE_H / 2)) / 2,
    y: (sy / (TILE_H / 2) - sx / (TILE_W / 2)) / 2
  };
}

// Generador de sprites pixel art en Canvas offscreen (sin archivos externos)
const PixelArt = (() => {
  const tileCache = {};
  const propCache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { c, g };
  }

  function hash(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function buildTile(type) {
    if (tileCache[type]) return tileCache[type];
    const { c, g } = makeCanvas(TILE_W, TILE_H + 4);

    // Polígono isométrico base
    const palettes = {
      0: ['#2e4228', '#273822', '#374f2e', '#1f2e1b'], // pasto oscuro
      1: ['#38502e', '#2f4527', '#445e36', '#25381f'], // pasto musgo
      2: ['#6b553b', '#5a452f', '#7d6447', '#473624'], // camino tierra
      3: ['#1c343d', '#152830', '#294852', '#101f26'], // agua pantano
      4: ['#4a4c49', '#3b3d3a', '#5b5e58', '#2a2c29']  // piedra ruina
    };
    const pal = palettes[type] || palettes[0];

    // Dibujar píxel a píxel dentro del rombo isométrico para textura real
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    for (let py = 0; py < TILE_H; py++) {
      for (let px = 0; px < TILE_W; px++) {
        const dx = Math.abs(px - hw + 0.5) / hw;
        const dy = Math.abs(py - hh + 0.5) / hh;
        if (dx + dy <= 1.0) {
          const r = hash(px + type * 17, py + type * 31);
          let col = pal[0];
          if (r < 0.25) col = pal[1];
          else if (r > 0.82) col = pal[2];
          else if (r > 0.72 && type === 2) col = pal[3];

          // Borde sutil de relieve
          if (dx + dy > 0.92 && py > hh) col = pal[3];
          g.fillStyle = col;
          g.fillRect(px, py, 1, 1);
        }
      }
    }

    // Brizna o detalle extra
    if (type === 1) {
      g.fillStyle = '#5f7a44';
      g.fillRect(20, 10, 1, 2);
      g.fillRect(22, 11, 1, 2);
      g.fillStyle = '#a9b573';
      g.fillRect(21, 9, 1, 1);
    } else if (type === 3) {
      g.fillStyle = '#477682';
      g.fillRect(16, 11, 6, 1);
      g.fillRect(25, 14, 4, 1);
    }

    tileCache[type] = c;
    return c;
  }

  function buildProp(type) {
    if (propCache[type]) return propCache[type];

    if (type === 'tree') {
      const { c, g } = makeCanvas(44, 58);
      // Sombra en suelo
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(10, 48, 24, 6);
      // Raíces y tronco pixel art
      g.fillStyle = '#1b120c';
      g.fillRect(17, 30, 10, 20);
      g.fillRect(14, 47, 16, 4);
      g.fillStyle = '#4a3121';
      g.fillRect(18, 30, 8, 19);
      g.fillRect(15, 48, 14, 2);
      g.fillStyle = '#694731';
      g.fillRect(19, 32, 3, 15);
      // Copa frondosa por capas (oscuro -> medio -> luz)
      const blobs = [
        [22, 22, 16, '#142413'],
        [14, 25, 10, '#142413'],
        [30, 25, 10, '#142413'],
        [22, 20, 14, '#243d1d'],
        [14, 23, 9, '#243d1d'],
        [30, 23, 9, '#243d1d'],
        [21, 16, 11, '#395c2a'],
        [15, 20, 6, '#395c2a'],
        [20, 12, 7, '#587d39']
      ];
      blobs.forEach(([cx, cy, r, col]) => {
        g.fillStyle = col;
        for (let y = -r; y <= r; y++) {
          for (let x = -r; x <= r; x++) {
            if (x * x + y * y <= r * r) g.fillRect(cx + x, cy + y, 1, 1);
          }
        }
      });
      propCache[type] = { c, anchorX: 22, anchorY: 50 };
      return propCache[type];
    }

    if (type === 'house') {
      const { c, g } = makeCanvas(64, 62);
      // Sombra
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(8, 48, 48, 10);
      // Paredes madera oscura
      g.fillStyle = '#241b14';
      g.fillRect(12, 26, 40, 26);
      g.fillStyle = '#5c4634';
      g.fillRect(14, 28, 36, 22);
      // Vigas
      g.fillStyle = '#38291d';
      g.fillRect(14, 28, 3, 22);
      g.fillRect(31, 28, 2, 22);
      g.fillRect(47, 28, 3, 22);
      // Puerta
      g.fillStyle = '#2b1c12';
      g.fillRect(26, 36, 9, 14);
      g.fillStyle = '#b59449';
      g.fillRect(33, 43, 1, 2);
      // Ventana iluminada cálida
      g.fillStyle = '#ffbe55';
      g.fillRect(18, 34, 5, 5);
      g.fillRect(39, 34, 5, 5);
      g.fillStyle = '#fff0b3';
      g.fillRect(19, 35, 3, 3);
      g.fillRect(40, 35, 3, 3);
      // Tejado de paja/madera
      for (let i = 0; i < 20; i++) {
        g.fillStyle = i < 4 ? '#261e16' : i % 2 === 0 ? '#4d3b27' : '#3d2f1e';
        g.fillRect(8 + i, 28 - i, 48 - i * 2, 2);
      }
      propCache[type] = { c, anchorX: 32, anchorY: 52 };
      return propCache[type];
    }

    if (type === 'ruin') {
      const { c, g } = makeCanvas(38, 46);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(6, 38, 26, 6);
      g.fillStyle = '#252825';
      g.fillRect(10, 10, 18, 30);
      g.fillStyle = '#565952';
      g.fillRect(12, 12, 14, 26);
      g.fillStyle = '#757a70';
      g.fillRect(12, 12, 4, 24);
      // Runa brillante de la Conjunción
      g.fillStyle = '#6fe3c1';
      g.fillRect(17, 19, 4, 8);
      g.fillStyle = '#d4fff3';
      g.fillRect(18, 21, 2, 4);
      // Musgo
      g.fillStyle = '#3b592c';
      g.fillRect(11, 11, 6, 4);
      g.fillRect(20, 33, 6, 5);
      propCache[type] = { c, anchorX: 19, anchorY: 40 };
      return propCache[type];
    }

    if (type === 'stump') {
      const { c, g } = makeCanvas(20, 18);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(4, 12, 12, 4);
      g.fillStyle = '#3d281a';
      g.fillRect(5, 7, 10, 7);
      g.fillStyle = '#7a583b';
      g.fillRect(6, 6, 8, 3);
      propCache[type] = { c, anchorX: 10, anchorY: 14 };
      return propCache[type];
    }

    if (type === 'lantern') {
      const { c, g } = makeCanvas(14, 28);
      g.fillStyle = '#2b2016';
      g.fillRect(6, 8, 2, 18);
      g.fillStyle = '#ffbe4d';
      g.fillRect(5, 4, 4, 5);
      g.fillStyle = '#fff3b8';
      g.fillRect(6, 5, 2, 3);
      propCache[type] = { c, anchorX: 7, anchorY: 25 };
      return propCache[type];
    }

    if (type === 'tuft') {
      const { c, g } = makeCanvas(16, 12);
      g.fillStyle = '#3b5729';
      g.fillRect(3, 6, 2, 4);
      g.fillRect(7, 4, 2, 6);
      g.fillRect(11, 6, 2, 4);
      g.fillStyle = '#688542';
      g.fillRect(7, 3, 1, 3);
      g.fillStyle = '#c8c27a';
      g.fillRect(4, 5, 1, 1);
      g.fillRect(11, 5, 1, 1);
      propCache[type] = { c, anchorX: 8, anchorY: 10 };
      return propCache[type];
    }

    // Hierba recolectable
    const { c, g } = makeCanvas(16, 14);
    g.fillStyle = '#3c6e38';
    g.fillRect(4, 6, 8, 5);
    g.fillStyle = '#8ce063';
    g.fillRect(5, 4, 2, 3);
    g.fillRect(9, 4, 2, 3);
    g.fillStyle = '#ffe169';
    g.fillRect(7, 3, 2, 2);
    propCache[type] = { c, anchorX: 8, anchorY: 11 };
    return propCache[type];
  }

  // Dibujar sprite de personaje pixel art (16x22)
  function drawCharacter(ctx, sx, sy, opts) {
    const {
      bodyColor = '#4e555d',
      accentColor = '#c9a659',
      hairColor = '#d8d6cf',
      skinColor = '#d9b79c',
      isMonster = false,
      monsterType = 'necrofago',
      walkPhase = 0,
      facing = 1,
      hasSword = false,
      swordColor = '#d8dfe6',
      shielded = false
    } = opts;

    const bob = Math.sin(walkPhase) * 1.5;
    const x = Math.round(sx);
    const y = Math.round(sy + bob);

    // Sombra suelo
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x - 6, Math.round(sy) - 2, 12, 4);

    if (isMonster) {
      if (monsterType === 'ahogado') {
        ctx.fillStyle = '#142426';
        ctx.fillRect(x - 5, y - 16, 10, 14);
        ctx.fillStyle = '#386d6d';
        ctx.fillRect(x - 4, y - 15, 8, 12);
        ctx.fillStyle = '#5aa19b';
        ctx.fillRect(x - 3, y - 17, 6, 5);
        // Ojos brillantes
        ctx.fillStyle = '#a8ffea';
        ctx.fillRect(x - 2, y - 15, 1, 1);
        ctx.fillRect(x + 1, y - 15, 1, 1);
      } else {
        // Necrófago
        ctx.fillStyle = '#241414';
        ctx.fillRect(x - 5, y - 15, 10, 13);
        ctx.fillStyle = '#734a46';
        ctx.fillRect(x - 4, y - 14, 8, 11);
        ctx.fillStyle = '#996862';
        ctx.fillRect(x - 3, y - 17, 6, 4);
        ctx.fillStyle = '#ff594f';
        ctx.fillRect(x - 2, y - 15, 1, 1);
        ctx.fillRect(x + 1, y - 15, 1, 1);
      }
      return;
    }

    // Contorno oscuro humanoide
    ctx.fillStyle = '#121210';
    ctx.fillRect(x - 5, y - 19, 10, 18);

    // Piernas
    ctx.fillStyle = '#26211c';
    ctx.fillRect(x - 3, y - 6, 2, 5);
    ctx.fillRect(x + 1, y - 6, 2, 5);

    // Torso / Armadura
    ctx.fillStyle = bodyColor;
    ctx.fillRect(x - 4, y - 13, 8, 8);
    // Cinturón / detalle escuela
    ctx.fillStyle = accentColor;
    ctx.fillRect(x - 4, y - 8, 8, 1);
    ctx.fillRect(x - 1, y - 12, 2, 2);

    // Cabeza y cabello
    ctx.fillStyle = skinColor;
    ctx.fillRect(x - 3, y - 17, 6, 4);
    ctx.fillStyle = hairColor;
    ctx.fillRect(x - 3, y - 19, 6, 3);
    ctx.fillRect(x - 4 * facing, y - 17, 2, 4);

    // Espada en la mano/espalda
    if (hasSword) {
      ctx.fillStyle = swordColor;
      ctx.fillRect(x + 4 * facing, y - 17, 2, 10);
      ctx.fillStyle = '#8b682c';
      ctx.fillRect(x + 3 * facing, y - 9, 4, 1);
    }

    // Aura Quen
    if (shielded) {
      ctx.strokeStyle = 'rgba(255, 217, 102, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y - 9, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return { buildTile, buildProp, drawCharacter };
})();
