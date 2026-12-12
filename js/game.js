// Motor principal del juego, combate en tiempo real, señales, iluminación y guardado
// THE WITCHER: LEGACY OF THE SCHOOLS

const SAVE_KEY = 'witcher_legacy_save_v1';

function safeStorageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeStorageSet(key, val) {
  try { localStorage.setItem(key, val); return true; } catch { return false; }
}
function safeStorageRemove(key) {
  try { localStorage.removeItem(key); } catch {}
}

(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  let pixelScale = 2;
  let viewW = 480;
  let viewH = 270;

  let gameRunning = false;
  let lastTime = 0;
  let selectedSignIdx = 0;

  const keys = {};
  const touchDirs = { up: false, down: false, left: false, right: false };

  let player = null;
  let quest = null;
  let npcs = [];
  let enemies = [];
  let vfxList = [];
  let bestiaryUnlocked = [];

  function createInitialState(config) {
    const school = SCHOOLS[config.schoolId];
    const maxHp = 100 + (school.id === 'oso' ? 30 : 0);
    const maxTox = 100 + (school.id === 'manticora' ? 30 : 0);

    player = {
      name: config.name,
      schoolId: config.schoolId,
      hairColor: config.hairColor,
      skinColor: config.skinColor,
      stats: { ...school.stats },
      x: 5.2,
      y: 5.8,
      facing: 1,
      walkPhase: 0,
      hp: maxHp,
      maxHp,
      energy: 100,
      maxEnergy: 100,
      toxicity: 0,
      maxToxicity: maxTox,
      sword: 'acero',
      gold: 25,
      level: 1,
      xp: 0,
      xpNext: 100,
      attackCd: 0,
      dodgeCd: 0,
      dodgeTimer: 0,
      quenTimer: 0,
      oilTimer: 0,
      inventory: {
        golondrina: 2,
        aceite_necrofagos: 1,
        hierba_valdombra: 0
      }
    };

    quest = {
      id: 'rumores_valdombra',
      title: 'Rumores en Valdombra',
      stage: 'talk_alda',
      stepText: 'Habla con Alda, la aldeana.',
      killsNecro: 0,
      killsAhogado: 0
    };

    bestiaryUnlocked = [];
    spawnEntities();
  }

  function spawnEntities() {
    npcs = [
      { id: 'alda', name: 'Alda', x: 5.8, y: 4.5, bodyColor: '#6b4f3b', accentColor: '#c9a659', hairColor: '#4f3524', skinColor: '#d9b79c' },
      { id: 'guardia', name: 'Guardia', x: 7.4, y: 5.4, bodyColor: '#414a54', accentColor: '#8c96a1', hairColor: '#2e2924', skinColor: '#cfa588' }
    ];

    enemies = [
      { id: 'necro1', kind: 'necrofago', name: 'Necrófago', x: 17.5, y: 9.2, hp: 65, maxHp: 65, speed: 1.55, dmg: 12, cd: 0, stun: 0, burn: 0, slow: 0, alive: true },
      { id: 'necro2', kind: 'necrofago', name: 'Necrófago', x: 19.6, y: 10.6, hp: 65, maxHp: 65, speed: 1.55, dmg: 12, cd: 0, stun: 0, burn: 0, slow: 0, alive: true },
      { id: 'ahogado1', kind: 'ahogado', name: 'Ahogado', x: 15.8, y: 16.2, hp: 75, maxHp: 75, speed: 1.85, dmg: 14, cd: 0, stun: 0, burn: 0, slow: 0, alive: true }
    ];
  }

  function resizeCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    pixelScale = w < 640 ? 2 : (h < 540 ? 2 : 2.5);
    viewW = Math.max(300, Math.floor(w / pixelScale));
    viewH = Math.max(200, Math.floor(h / pixelScale));
    canvas.width = viewW;
    canvas.height = viewH;
    ctx.imageSmoothingEnabled = false;
  }

  function saveGame() {
    if (!player) return;
    const payload = {
      player,
      quest,
      bestiaryUnlocked,
      enemiesAlive: enemies.map(e => ({ id: e.id, alive: e.alive, hp: e.hp })),
      herbsCollected: WORLD_PROPS.map(p => !!p.collected)
    };
    if (safeStorageSet(SAVE_KEY, JSON.stringify(payload))) {
      UI.toast('Partida guardada en LocalStorage.');
    }
  }

  function loadGame() {
    const raw = safeStorageGet(SAVE_KEY);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      player = data.player;
      quest = data.quest;
      bestiaryUnlocked = data.bestiaryUnlocked || [];
      spawnEntities();
      if (data.enemiesAlive) {
        data.enemiesAlive.forEach(saved => {
          const e = enemies.find(x => x.id === saved.id);
          if (e) { e.alive = saved.alive; e.hp = saved.hp; }
        });
      }
      if (data.herbsCollected) {
        data.herbsCollected.forEach((col, i) => {
          if (WORLD_PROPS[i]) WORLD_PROPS[i].collected = col;
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  function isBlocked(tx, ty) {
    if (tx < 0.6 || ty < 0.6 || tx > MAP_SIZE - 1.6 || ty > MAP_SIZE - 1.6) return true;
    const tile = WORLD_MAP[Math.floor(ty)][Math.floor(tx)];
    if (tile === 3) return true;
    for (const p of WORLD_PROPS) {
      if (!p.solid) continue;
      if (Math.hypot(tx - p.x, ty - p.y) < 0.72) return true;
    }
    return false;
  }

  function performAttack() {
    if (!gameRunning || !player || player.attackCd > 0) return;
    player.attackCd = 0.42;

    vfxList.push({
      type: 'slash',
      x: player.x,
      y: player.y,
      facing: player.facing,
      life: 0.24,
      maxLife: 0.24,
      color: player.sword === 'plata' ? '#ffe08a' : '#d6e3ef'
    });

    enemies.forEach(e => {
      if (!e.alive) return;
      const dist = Math.hypot(e.x - player.x, e.y - player.y);
      if (dist <= 1.85) {
        let dmg = 14 + player.stats.fuerza * 1.8;
        if (player.schoolId === 'lobo') dmg *= 1.15;
        if (player.sword === 'plata') dmg *= 1.35;
        else dmg *= 0.65;

        if (player.oilTimer > 0) dmg *= 1.35;
        if (player.schoolId === 'gato' && Math.random() < 0.3) dmg *= 1.5;

        e.hp -= Math.round(dmg);
        if (player.schoolId === 'vibora') e.burn = Math.max(e.burn, 2.5);
        unlockBestiary(e.kind);

        vfxList.push({ type: 'hit', x: e.x, y: e.y, life: 0.22, maxLife: 0.22, color: '#ffcf6e' });
        if (e.hp <= 0) handleEnemyDeath(e);
      }
    });
  }

  function castSign() {
    if (!gameRunning || !player) return;
    const sign = SIGNS[selectedSignIdx];
    const cost = player.schoolId === 'grifo' ? Math.round(sign.cost * 0.75) : sign.cost;
    if (player.energy < cost) {
      UI.toast('Energía insuficiente para lanzar ' + sign.name);
      return;
    }
    player.energy -= cost;
    const power = player.schoolId === 'grifo' ? 1.25 : 1;

    if (sign.id === 'quen') {
      player.quenTimer = 8 * power;
      UI.toast('Escudo Quen activado');
      vfxList.push({ type: 'ring', x: player.x, y: player.y, life: 0.4, maxLife: 0.4, color: sign.color });
      return;
    }

    if (sign.id === 'yrden') {
      vfxList.push({ type: 'yrden', x: player.x, y: player.y, life: 6 * power, maxLife: 6 * power, color: sign.color });
      UI.toast('Trampa Yrden colocada');
      return;
    }

    vfxList.push({ type: 'ring', x: player.x, y: player.y, life: 0.38, maxLife: 0.38, color: sign.color });

    enemies.forEach(e => {
      if (!e.alive) return;
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d <= 2.9) {
        if (sign.id === 'aard') {
          const ang = Math.atan2(e.y - player.y, e.x - player.x);
          const nx = e.x + Math.cos(ang) * 1.4;
          const ny = e.y + Math.sin(ang) * 1.4;
          if (!isBlocked(nx, ny)) { e.x = nx; e.y = ny; }
          e.stun = 1.4 * power;
        } else if (sign.id === 'igni') {
          e.hp -= Math.round((20 + player.stats.inteligencia * 2) * power);
          e.burn = 3.5;
          unlockBestiary(e.kind);
          if (e.hp <= 0) handleEnemyDeath(e);
        } else if (sign.id === 'axii') {
          e.stun = 3.2 * power;
        }
      }
    });
  }

  function handleEnemyDeath(e) {
    e.alive = false;
    player.xp += 35;
    player.gold += 12;
    if (player.xp >= player.xpNext) {
      player.level += 1;
      player.xp -= player.xpNext;
      player.xpNext = Math.round(player.xpNext * 1.4);
      player.maxHp += 15;
      player.hp = player.maxHp;
      UI.toast(`¡Subiste a nivel ${player.level}!`);
    }

    if (e.kind === 'necrofago') quest.killsNecro++;
    if (e.kind === 'ahogado') quest.killsAhogado++;

    if (quest.stage === 'hunt' && quest.killsNecro >= 2 && quest.killsAhogado >= 1) {
      quest.stage = 'return_alda';
      quest.stepText = 'Vuelve con Alda en Valdombra para informarle.';
      UI.toast('¡Contrato completado! Regresa con Alda.');
    }
  }

  function unlockBestiary(kind) {
    if (!bestiaryUnlocked.includes(kind)) {
      bestiaryUnlocked.push(kind);
      UI.toast(`Bestiario actualizado: ${BESTIARY_DATA[kind].name}`);
    }
  }

  function performDodge() {
    if (!gameRunning || !player || player.dodgeCd > 0 || player.energy < 15) return;
    player.energy -= 15;
    player.dodgeCd = 1.0;
    player.dodgeTimer = 0.25;
  }

  function tryInteract() {
    if (!gameRunning || !player) return;
    for (const p of WORLD_PROPS) {
      if (p.type === 'herb' && !p.collected && Math.hypot(player.x - p.x, player.y - p.y) < 1.3) {
        p.collected = true;
        player.inventory.hierba_valdombra = (player.inventory.hierba_valdombra || 0) + 1;
        UI.toast('Recogiste Celidonia Salvaje (+1)');
        return;
      }
    }

    const ruin = WORLD_PROPS.find(p => p.type === 'ruin');
    if (ruin && Math.hypot(player.x - ruin.x, player.y - ruin.y) < 2.0) {
      UI.openDialogue('Inscripción en la Ruina',
        'La piedra vibra con una distorsión de la Conjunción. Un sello antiguo menciona experimentos de un tal "Maese Vael" con sangre mutada.',
        [{ label: 'Guardar el hallazgo en tu memoria', close: true }]
      );
      return;
    }

    const nearNpc = npcs.find(n => Math.hypot(player.x - n.x, player.y - n.y) < 1.9);
    if (!nearNpc) return;

    if (nearNpc.id === 'alda') {
      if (quest.stage === 'talk_alda') {
        UI.openDialogue('Alda',
          `${SCHOOLS[player.schoolId].intro} Por favor, brujo: dos necrófagos merodean las ruinas del este y un ahogado acecha el pantano del sur.`,
          [
            {
              label: 'Acepto el contrato. Me encargaré con mi espada de plata.',
              close: true,
              action: () => {
                quest.stage = 'hunt';
                quest.stepText = 'Elimina 2 Necrófagos (este) y 1 Ahogado (sur).';
                UI.toast('Nuevo objetivo: Ruinas del este y pantano sur.');
              }
            },
            { label: 'Luego hablamos.', close: true }
          ]
        );
      } else if (quest.stage === 'hunt') {
        UI.openDialogue('Alda',
          `Llevas ${quest.killsNecro}/2 necrófagos y ${quest.killsAhogado}/1 ahogado. Recuerda cambiar a espada de plata (Tab) contra monstruos.`,
          [{ label: 'Sigo en ello.', close: true }]
        );
      } else if (quest.stage === 'return_alda') {
        UI.openDialogue('Alda',
          '¡Lo lograste! Valdombra vuelve a respirar tranquila. Toma estas monedas y ten cuidado: el Guardia vio a un erudito llamado Maese Vael cerca de las ruinas.',
          [
            {
              label: 'Recibir recompensa (+60 Orens, +1 Golondrina)',
              close: true,
              action: () => {
                player.gold += 60;
                player.inventory.golondrina = (player.inventory.golondrina || 0) + 1;
                quest.stage = 'completed';
                quest.stepText = 'Contrato completado. Explora las ruinas al este.';
                saveGame();
              }
            }
          ]
        );
      } else {
        UI.openDialogue('Alda', 'Que la Senda te sea propicia, brujo.', [{ label: 'Adiós.', close: true }]);
      }
    } else if (nearNpc.id === 'guardia') {
      UI.openDialogue('Guardia de Valdombra',
        'No confiamos mucho en los mutantes... pero si llevas espada de plata, el pantano está al sureste y las ruinas viejas al este.',
        [{ label: 'Entendido.', close: true }]
      );
    }
  }

  function useItem(id) {
    if (!player || !player.inventory[id] || player.inventory[id] <= 0) return;
    const item = ITEMS_CATALOG[id];
    if (id === 'golondrina') {
      if (player.toxicity + item.tox > player.maxToxicity) {
        UI.toast('¡Toxicidad demasiado alta!');
        return;
      }
      player.inventory[id]--;
      player.hp = Math.min(player.maxHp, player.hp + item.heal);
      player.toxicity += item.tox;
      UI.toast('Bebiste Golondrina (+45 PV)');
    } else if (id === 'aceite_necrofagos') {
      player.inventory[id]--;
      player.oilTimer = item.buffDuration;
      UI.toast('Aplicaste Aceite contra Necrófagos');
    }
  }

  function craftPotion() {
    if (player && (player.inventory.hierba_valdombra || 0) >= 2) {
      player.inventory.hierba_valdombra -= 2;
      player.inventory.golondrina = (player.inventory.golondrina || 0) + 1;
      UI.toast('Destilaste 1 Poción Golondrina');
    }
  }

  function update(dt) {
    if (!gameRunning || !player) return;

    const regen = player.schoolId === 'lobo' ? 9 : 6;
    player.energy = Math.min(player.maxEnergy, player.energy + regen * dt);
    player.toxicity = Math.max(0, player.toxicity - 1.8 * dt);
    if (player.attackCd > 0) player.attackCd -= dt;
    if (player.dodgeCd > 0) player.dodgeCd -= dt;
    if (player.dodgeTimer > 0) player.dodgeTimer -= dt;
    if (player.quenTimer > 0) player.quenTimer -= dt;
    if (player.oilTimer > 0) player.oilTimer -= dt;

    let mx = 0, my = 0;
    if (keys['KeyW'] || keys['ArrowUp'] || touchDirs.up) { mx -= 1; my -= 1; }
    if (keys['KeyS'] || keys['ArrowDown'] || touchDirs.down) { mx += 1; my += 1; }
    if (keys['KeyA'] || keys['ArrowLeft'] || touchDirs.left) { mx -= 1; my += 1; }
    if (keys['KeyD'] || keys['ArrowRight'] || touchDirs.right) { mx += 1; my -= 1; }

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      let spd = 3.2 + (player.stats.agilidad * 0.12);
      if (player.schoolId === 'gato') spd *= 1.15;
      if (player.dodgeTimer > 0) spd *= 2.2;

      const nx = player.x + mx * spd * dt;
      const ny = player.y + my * spd * dt;
      if (!isBlocked(nx, player.y)) player.x = nx;
      if (!isBlocked(player.x, ny)) player.y = ny;

      if (mx - my !== 0) player.facing = (mx - my) > 0 ? 1 : -1;
      player.walkPhase += dt * 12;
    }

    enemies.forEach(e => {
      if (!e.alive) return;
      if (e.cd > 0) e.cd -= dt;
      if (e.stun > 0) { e.stun -= dt; return; }
      if (e.burn > 0) {
        e.burn -= dt;
        e.hp -= 6 * dt;
        if (e.hp <= 0) { handleEnemyDeath(e); return; }
      }

      let speedMult = 1;
      vfxList.forEach(v => {
        if (v.type === 'yrden' && Math.hypot(e.x - v.x, e.y - v.y) < 1.8) {
          speedMult = 0.45;
          e.hp -= 4 * dt;
          if (e.hp <= 0) handleEnemyDeath(e);
        }
      });

      const d = Math.hypot(player.x - e.x, player.y - e.y);
      if (d < 5.5 && d > 0.95) {
        const ang = Math.atan2(player.y - e.y, player.x - e.x);
        const nx = e.x + Math.cos(ang) * e.speed * speedMult * dt;
        const ny = e.y + Math.sin(ang) * e.speed * speedMult * dt;
        if (!isBlocked(nx, ny)) { e.x = nx; e.y = ny; }
      } else if (d <= 0.95 && e.cd <= 0) {
        e.cd = 1.25;
        if (player.dodgeTimer > 0) {
          UI.toast('¡Esquivado!');
        } else if (player.quenTimer > 0) {
          player.quenTimer = 0;
          UI.toast('¡Quen absorbió el golpe!');
        } else {
          const armorRed = player.schoolId === 'oso' ? 0.75 : 1;
          player.hp -= Math.round(e.dmg * armorRed);
          vfxList.push({ type: 'hit', x: player.x, y: player.y, life: 0.2, maxLife: 0.2, color: '#ff4f4f' });
          if (player.hp <= 0) {
            player.hp = 0;
            gameRunning = false;
            document.getElementById('gameover-modal').classList.remove('hidden');
          }
        }
      }
    });

    vfxList = vfxList.filter(v => {
      v.life -= dt;
      return v.life > 0;
    });

    const nearNpc = npcs.some(n => Math.hypot(player.x - n.x, player.y - n.y) < 1.9);
    const nearHerb = WORLD_PROPS.some(p => p.type === 'herb' && !p.collected && Math.hypot(player.x - p.x, player.y - p.y) < 1.3);
    const ruin = WORLD_PROPS.find(p => p.type === 'ruin');
    const nearRuin = ruin && Math.hypot(player.x - ruin.x, player.y - ruin.y) < 2.0;
    UI.setInteractPrompt(nearNpc || nearHerb || nearRuin);

    UI.updateHUD(player, quest, selectedSignIdx, npcs, enemies);
  }

  function render() {
    if (!player) return;

    ctx.fillStyle = '#0c100b';
    ctx.fillRect(0, 0, viewW, viewH);

    const cam = tileToScreen(player.x, player.y);
    const offsetX = Math.round(viewW / 2 - cam.x);
    const offsetY = Math.round(viewH / 2 - cam.y);

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const pos = tileToScreen(x, y);
        const sx = offsetX + pos.x - TILE_W / 2;
        const sy = offsetY + pos.y - TILE_H / 2;
        if (sx < -TILE_W || sy < -TILE_H || sx > viewW || sy > viewH) continue;
        ctx.drawImage(PixelArt.buildTile(WORLD_MAP[y][x]), sx, sy);
      }
    }

    vfxList.forEach(v => {
      if (v.type !== 'yrden') return;
      const p = tileToScreen(v.x, v.y);
      ctx.strokeStyle = 'rgba(180, 124, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(offsetX + p.x, offsetY + p.y, 26, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    const drawables = [];

    WORLD_PROPS.forEach(p => {
      if (p.type === 'herb' && p.collected) return;
      const sc = tileToScreen(p.x, p.y);
      drawables.push({
        depth: p.x + p.y,
        draw: () => {
          const sprite = PixelArt.buildProp(p.type);
          ctx.drawImage(sprite.c, Math.round(offsetX + sc.x - sprite.anchorX), Math.round(offsetY + sc.y - sprite.anchorY));
        }
      });
    });

    npcs.forEach(n => {
      const sc = tileToScreen(n.x, n.y);
      drawables.push({
        depth: n.x + n.y,
        draw: () => {
          PixelArt.drawCharacter(ctx, offsetX + sc.x, offsetY + sc.y, n);
          ctx.fillStyle = '#e8e2d5';
          ctx.font = '8px Georgia';
          ctx.textAlign = 'center';
          ctx.fillText(n.name, offsetX + sc.x, offsetY + sc.y - 23);
        }
      });
    });

    enemies.forEach(e => {
      if (!e.alive) return;
      const sc = tileToScreen(e.x, e.y);
      drawables.push({
        depth: e.x + e.y,
        draw: () => {
          PixelArt.drawCharacter(ctx, offsetX + sc.x, offsetY + sc.y, { isMonster: true, monsterType: e.kind });
          const bw = 18;
          ctx.fillStyle = '#1b1414';
          ctx.fillRect(offsetX + sc.x - bw / 2, offsetY + sc.y - 22, bw, 3);
          ctx.fillStyle = '#c9443e';
          ctx.fillRect(offsetX + sc.x - bw / 2, offsetY + sc.y - 22, Math.max(0, (e.hp / e.maxHp) * bw), 3);
        }
      });
    });

    const pSc = tileToScreen(player.x, player.y);
    const school = SCHOOLS[player.schoolId];
    drawables.push({
      depth: player.x + player.y,
      draw: () => {
        PixelArt.drawCharacter(ctx, offsetX + pSc.x, offsetY + pSc.y, {
          bodyColor: school.armorColor,
          accentColor: school.accentColor,
          hairColor: player.hairColor,
          skinColor: player.skinColor,
          walkPhase: player.walkPhase,
          facing: player.facing,
          hasSword: true,
          swordColor: player.sword === 'plata' ? '#eef6ff' : '#9aa4ad',
          shielded: player.quenTimer > 0
        });
      }
    });

    drawables.sort((a, b) => a.depth - b.depth);
    drawables.forEach(d => d.draw());

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    WORLD_PROPS.forEach(p => {
      if (!p.light) return;
      const sc = tileToScreen(p.x, p.y);
      const gx = offsetX + sc.x;
      const gy = offsetY + sc.y - 12;
      const rad = p.type === 'ruin' ? 36 : 44;
      const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, rad);
      grad.addColorStop(0, p.type === 'ruin' ? 'rgba(90, 220, 185, 0.24)' : 'rgba(255, 175, 70, 0.25)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, rad, 0, Math.PI * 2);
      ctx.fill();
    });

    vfxList.forEach(v => {
      const sc = tileToScreen(v.x, v.y);
      const vx = offsetX + sc.x;
      const vy = offsetY + sc.y - 8;
      const ratio = v.life / v.maxLife;
      if (v.type === 'slash') {
        ctx.strokeStyle = v.color;
        ctx.globalAlpha = ratio;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(vx, vy, 22, v.facing > 0 ? -0.9 : Math.PI - 0.9, v.facing > 0 ? 1.1 : Math.PI + 1.1);
        ctx.stroke();
      } else if (v.type === 'ring') {
        ctx.strokeStyle = v.color;
        ctx.globalAlpha = ratio;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(vx, vy, (1 - ratio) * 42 + 8, 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === 'hit') {
        ctx.fillStyle = v.color;
        ctx.globalAlpha = ratio;
        ctx.fillRect(vx - 3, vy - 3, 6, 6);
      }
    });
    ctx.restore();
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    update(dt);
    render();
  }

  function bindEvents() {
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 150));

    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (!gameRunning) return;
      if (e.code === 'Space') { e.preventDefault(); performAttack(); }
      if (e.code === 'KeyQ') castSign();
      if (e.code === 'KeyE') tryInteract();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') performDodge();
      if (e.code === 'Tab') {
        e.preventDefault();
        player.sword = player.sword === 'acero' ? 'plata' : 'acero';
        UI.toast('Espada: ' + (player.sword === 'plata' ? 'Plata' : 'Acero'));
      }
      if (e.code === 'KeyI') UI.openBag(player, bestiaryUnlocked, useItem, craftPotion);
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
        selectedSignIdx = Number(e.code.replace('Digit', '')) - 1;
      }
    });

    window.addEventListener('keyup', e => { keys[e.code] = false; });

    document.querySelectorAll('.dpad-btn').forEach(btn => {
      const dir = btn.dataset.dir;
      const on = (ev) => { ev.preventDefault(); touchDirs[dir] = true; };
      const off = (ev) => { ev.preventDefault(); touchDirs[dir] = false; };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointerleave', off);
      btn.addEventListener('pointercancel', off);
    });

    document.getElementById('touch-attack').addEventListener('pointerdown', e => { e.preventDefault(); performAttack(); });
    document.getElementById('touch-sign').addEventListener('pointerdown', e => { e.preventDefault(); castSign(); });
    document.getElementById('touch-interact').addEventListener('pointerdown', e => { e.preventDefault(); tryInteract(); });
    document.getElementById('touch-dodge').addEventListener('pointerdown', e => { e.preventDefault(); performDodge(); });
    document.getElementById('touch-sign-cycle').addEventListener('pointerdown', e => {
      e.preventDefault();
      selectedSignIdx = (selectedSignIdx + 1) % SIGNS.length;
    });
    document.getElementById('touch-potion').addEventListener('pointerdown', e => {
      e.preventDefault();
      useItem('golondrina');
    });

    document.getElementById('interact-prompt').onclick = tryInteract;
    document.getElementById('btn-sword-toggle').onclick = () => {
      if (player) player.sword = player.sword === 'acero' ? 'plata' : 'acero';
    };
    document.getElementById('slot-golondrina').onclick = () => useItem('golondrina');
    document.getElementById('slot-aceite').onclick = () => useItem('aceite_necrofagos');
    document.getElementById('btn-cycle-sign-hud').onclick = () => {
      selectedSignIdx = (selectedSignIdx + 1) % SIGNS.length;
    };
    document.getElementById('btn-save').onclick = saveGame;
    document.getElementById('btn-landscape').onclick = UI.toggleLandscapeFullscreen;
    document.getElementById('btn-inventory').onclick = () => UI.openBag(player, bestiaryUnlocked, useItem, craftPotion);
    document.getElementById('btn-close-bag').onclick = () => document.getElementById('bag-modal').classList.add('hidden');
    document.getElementById('btn-controls').onclick = () => document.getElementById('controls-modal').classList.remove('hidden');
    document.getElementById('btn-close-controls').onclick = () => document.getElementById('controls-modal').classList.add('hidden');

    document.getElementById('btn-toggle-quest').onclick = () => {
      document.getElementById('quest-banner').classList.toggle('collapsed');
    };

    document.getElementById('btn-reset-save').onclick = () => {
      safeStorageRemove(SAVE_KEY);
      location.reload();
    };

    document.getElementById('btn-respawn').onclick = () => {
      player.hp = player.maxHp;
      player.x = 5.2;
      player.y = 5.8;
      document.getElementById('gameover-modal').classList.add('hidden');
      gameRunning = true;
    };
  }

  const hasSave = !!safeStorageGet(SAVE_KEY);
  UI.initCreator(
    hasSave,
    (config) => {
      createInitialState(config);
      UI.showGameScreen();
      UI.drawPortrait(player);
      resizeCanvas();
      gameRunning = true;
      UI.updateHUD(player, quest, selectedSignIdx, npcs, enemies);
      render();
      saveGame();
    },
    () => {
      if (loadGame()) {
        UI.showGameScreen();
        UI.drawPortrait(player);
        resizeCanvas();
        gameRunning = true;
        UI.updateHUD(player, quest, selectedSignIdx, npcs, enemies);
        render();
      }
    }
  );
  bindEvents();
  requestAnimationFrame(loop);
})();
