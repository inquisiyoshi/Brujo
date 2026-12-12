// Control de interfaz, retrato del brujo, minimapa circular, diálogos, mochila y modo horizontal
// THE WITCHER: LEGACY OF THE SCHOOLS

const UI = (() => {
  let selectedSchool = 'lobo';
  let selectedHair = '#d8d6cf';
  let selectedSkin = '#d9b79c';
  let currentTab = 'inventory';
  let toastTimer = null;

  function initCreator(hasSave, onStart, onLoadSave) {
    const schoolList = document.getElementById('school-list');
    schoolList.innerHTML = '';

    Object.values(SCHOOLS).forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'school-btn' + (s.id === selectedSchool ? ' active' : '');
      btn.textContent = s.name;
      btn.addEventListener('click', () => {
        selectedSchool = s.id;
        document.querySelectorAll('.school-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderSchoolPreview();
      });
      schoolList.appendChild(btn);
    });

    setupSwatches('hair-swatches', (col) => { selectedHair = col; });
    setupSwatches('skin-swatches', (col) => { selectedSkin = col; });
    renderSchoolPreview();

    const loadBtn = document.getElementById('btn-load-existing');
    if (hasSave) {
      loadBtn.classList.remove('hidden');
      loadBtn.onclick = onLoadSave;
    }

    document.getElementById('btn-start-game').onclick = () => {
      const nameInput = document.getElementById('char-name').value.trim() || 'Brujo';
      onStart({
        name: nameInput,
        schoolId: selectedSchool,
        hairColor: selectedHair,
        skinColor: selectedSkin
      });
    };
  }

  function setupSwatches(containerId, cb) {
    const box = document.getElementById(containerId);
    box.querySelectorAll('.swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        box.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        cb(sw.dataset.color);
      });
    });
  }

  function renderSchoolPreview() {
    const s = SCHOOLS[selectedSchool];
    const preview = document.getElementById('school-preview');
    preview.innerHTML = `
      <div>
        <h2>${s.name}</h2>
        <p class="mini-label">Fortaleza: ${s.fortress}</p>
        <p class="school-lore">${s.lore}</p>
        <p class="school-lore" style="color:#d4af63;"><strong>Pasiva:</strong> ${s.passive}</p>
        <div class="stat-chips">
          <span class="stat-chip">Fuerza ${s.stats.fuerza}</span>
          <span class="stat-chip">Agilidad ${s.stats.agilidad}</span>
          <span class="stat-chip">Resistencia ${s.stats.resistencia}</span>
          <span class="stat-chip">Inteligencia ${s.stats.inteligencia}</span>
          <span class="stat-chip">Concentración ${s.stats.concentracion}</span>
          <span class="stat-chip">Alquimia ${s.stats.alquimia}</span>
        </div>
      </div>
    `;
  }

  function showGameScreen() {
    document.getElementById('creator-screen').classList.add('hidden');
    document.getElementById('game-wrapper').classList.remove('hidden');
  }

  function drawPortrait(player) {
    const c = document.getElementById('portraitCanvas');
    if (!c) return;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#1d221b';
    g.fillRect(0, 0, 44, 44);

    const school = SCHOOLS[player.schoolId];
    // Hombros / armadura
    g.fillStyle = school.armorColor;
    g.fillRect(8, 28, 28, 16);
    g.fillStyle = school.accentColor;
    g.fillRect(19, 32, 6, 6);

    // Rostro
    g.fillStyle = player.skinColor;
    g.fillRect(14, 12, 16, 16);
    // Ojos ámbar de brujo
    g.fillStyle = '#f2b830';
    g.fillRect(17, 19, 3, 2);
    g.fillRect(24, 19, 3, 2);
    // Cicatriz sutil
    g.fillStyle = '#8f5b4a';
    g.fillRect(25, 16, 2, 7);

    // Cabello
    g.fillStyle = player.hairColor;
    g.fillRect(12, 8, 20, 6);
    g.fillRect(11, 12, 4, 14);
    g.fillRect(29, 12, 4, 14);
  }

  function drawMinimap(player, npcs, enemies) {
    const c = document.getElementById('minimapCanvas');
    if (!c) return;
    const g = c.getContext('2d');
    const size = c.width;
    const half = size / 2;
    const scale = 3.2;

    g.fillStyle = '#151c13';
    g.fillRect(0, 0, size, size);

    const colors = { 0: '#263822', 1: '#314729', 2: '#6b553b', 3: '#1d3a45', 4: '#4e514d' };
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const dx = (x - player.x) * scale;
        const dy = (y - player.y) * scale;
        const px = half + dx;
        const py = half + dy;
        if (px < -4 || py < -4 || px > size || py > size) continue;
        g.fillStyle = colors[WORLD_MAP[y][x]] || '#263822';
        g.fillRect(px, py, scale + 0.5, scale + 0.5);
      }
    }

    // NPCs (dorado)
    npcs.forEach(n => {
      g.fillStyle = '#f5cc67';
      g.fillRect(half + (n.x - player.x) * scale - 1.5, half + (n.y - player.y) * scale - 1.5, 3, 3);
    });

    // Enemigos vivos (rojo)
    enemies.forEach(e => {
      if (!e.alive) return;
      g.fillStyle = '#e84843';
      g.fillRect(half + (e.x - player.x) * scale - 1.5, half + (e.y - player.y) * scale - 1.5, 3, 3);
    });

    // Jugador en el centro (blanco)
    g.fillStyle = '#ffffff';
    g.fillRect(half - 2, half - 2, 4, 4);
  }

  function updateHUD(player, quest, signIndex, npcs, enemies) {
    const school = SCHOOLS[player.schoolId];
    document.getElementById('hud-name').textContent = player.name;
    document.getElementById('hud-school').textContent = school.short;
    document.getElementById('hud-level').textContent = `Nv.${player.level}`;

    setBar('hp', player.hp, player.maxHp);
    setBar('energy', Math.floor(player.energy), player.maxEnergy);
    setBar('tox', Math.floor(player.toxicity), player.maxToxicity);

    document.getElementById('qty-golondrina').textContent = player.inventory.golondrina || 0;
    document.getElementById('qty-aceite').textContent = player.inventory.aceite_necrofagos || 0;

    const sign = SIGNS[signIndex];
    document.getElementById('hud-sign-symbol').textContent = sign.rune;
    document.getElementById('touch-sign-rune').textContent = sign.rune;
    document.getElementById('hud-sign-name').textContent = sign.name;

    document.getElementById('sword-label').textContent = player.sword === 'plata' ? '⚔ Plata' : '⚔ Acero';
    document.getElementById('hud-gold').textContent = `🪙 ${player.gold}`;

    document.getElementById('quest-title').textContent = quest.title.toUpperCase();
    document.getElementById('quest-step').textContent = quest.stepText;

    if (npcs && enemies) drawMinimap(player, npcs, enemies);
  }

  function setBar(id, val, max) {
    const pct = Math.max(0, Math.min(100, (val / max) * 100));
    document.getElementById(`bar-${id}`).style.width = `${pct}%`;
    document.getElementById(`text-${id}`).textContent = `${Math.max(0, Math.round(val))}/${max}`;
  }

  function toast(msg, ms = 2600) {
    const box = document.getElementById('toast-box');
    box.textContent = msg;
    box.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.add('hidden'), ms);
  }

  function setInteractPrompt(visible, label = 'E · Interactuar') {
    const el = document.getElementById('interact-prompt');
    if (visible) {
      el.textContent = label;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  function openDialogue(speaker, text, choices) {
    document.getElementById('dlg-speaker').textContent = speaker;
    document.getElementById('dlg-text').textContent = text;
    const box = document.getElementById('dlg-choices');
    box.innerHTML = '';
    choices.forEach(ch => {
      const b = document.createElement('button');
      b.className = 'choice-btn';
      b.textContent = ch.label;
      b.onclick = () => {
        if (ch.close) closeDialogue();
        if (ch.action) ch.action();
      };
      box.appendChild(b);
    });
    document.getElementById('dialogue-modal').classList.remove('hidden');
  }

  function closeDialogue() {
    document.getElementById('dialogue-modal').classList.add('hidden');
  }

  function openBag(player, bestiaryUnlocked, onUseItem, onCraftPotion) {
    renderBag(player, bestiaryUnlocked, onUseItem, onCraftPotion);
    document.getElementById('bag-modal').classList.remove('hidden');
  }

  function renderBag(player, bestiaryUnlocked, onUseItem, onCraftPotion) {
    const content = document.getElementById('bag-content');
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === currentTab);
      btn.onclick = () => {
        currentTab = btn.dataset.tab;
        renderBag(player, bestiaryUnlocked, onUseItem, onCraftPotion);
      };
    });

    if (currentTab === 'inventory') {
      let html = '';
      Object.entries(player.inventory).forEach(([id, qty]) => {
        if (qty <= 0) return;
        const item = ITEMS_CATALOG[id];
        if (!item) return;
        html += `<div class="bag-item">
          <div><strong>${item.name} (x${qty})</strong><div class="mini-label">${item.desc}</div></div>
          ${item.type !== 'Ingrediente' ? `<button class="btn-secondary use-item-btn" data-id="${id}">Usar</button>` : ''}
        </div>`;
      });
      const herbs = player.inventory.hierba_valdombra || 0;
      html += `<div class="bag-item" style="border-color:rgba(212,175,99,0.45)">
        <div><strong>Destilar Poción Golondrina</strong><div class="mini-label">Requiere 2 Celidonia Salvaje (tienes ${herbs})</div></div>
        <button id="btn-craft-golondrina" class="btn-primary" ${herbs < 2 ? 'disabled' : ''}>Crear</button>
      </div>`;
      content.innerHTML = html || '<p>Tu mochila está vacía.</p>';

      content.querySelectorAll('.use-item-btn').forEach(b => {
        b.onclick = () => {
          onUseItem(b.dataset.id);
          renderBag(player, bestiaryUnlocked, onUseItem, onCraftPotion);
        };
      });
      const craftBtn = document.getElementById('btn-craft-golondrina');
      if (craftBtn) {
        craftBtn.onclick = () => {
          onCraftPotion();
          renderBag(player, bestiaryUnlocked, onUseItem, onCraftPotion);
        };
      }
    } else if (currentTab === 'bestiary') {
      let html = '';
      Object.entries(BESTIARY_DATA).forEach(([id, entry]) => {
        const unlocked = bestiaryUnlocked.includes(id);
        html += `<div class="bag-item">
          <div>
            <strong>${unlocked ? entry.name : 'Criatura desconocida'}</strong>
            <div class="mini-label">${unlocked ? entry.category + ' · Debilidad: ' + entry.weakness : 'Investiga o derrota a la criatura para desbloquear.'}</div>
            ${unlocked ? `<p style="margin:4px 0 0;font-size:0.8rem">${entry.desc}</p>` : ''}
          </div>
        </div>`;
      });
      content.innerHTML = html;
    } else {
      const s = player.stats;
      content.innerHTML = `
        <div class="stat-chips">
          <span class="stat-chip">Fuerza: ${s.fuerza}</span>
          <span class="stat-chip">Agilidad: ${s.agilidad}</span>
          <span class="stat-chip">Resistencia: ${s.resistencia}</span>
          <span class="stat-chip">Inteligencia: ${s.inteligencia}</span>
          <span class="stat-chip">Concentración: ${s.concentracion}</span>
          <span class="stat-chip">Alquimia: ${s.alquimia}</span>
        </div>
        <p class="mini-label">Nivel ${player.level} · XP ${player.xp}/${player.xpNext}</p>
      `;
    }
  }

  async function toggleLandscapeFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape').catch(() => {});
        }
        toast('Modo pantalla completa activado. Gira tu teléfono si es necesario.');
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast('Gira tu celular a horizontal para jugar en vista panorámica.');
    }
  }

  return {
    initCreator,
    showGameScreen,
    drawPortrait,
    updateHUD,
    toast,
    setInteractPrompt,
    openDialogue,
    closeDialogue,
    openBag,
    toggleLandscapeFullscreen
  };
})();
