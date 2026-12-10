// render.js: Renders ASCII map, side panel, log, encounter box, and end screens
window.Render = (function() {

  function renderGame() {
    const world = window.Engine.getWorld();
    if (!world) return;

    const enc = window.Engine.getActiveEncounter();
    const gameOver = window.Engine.getGameOverState();

    // Update Header
    document.getElementById('header-seed').textContent = `SEED: #${world.seed}`;
    document.getElementById('header-region').textContent = `REGION ${world.currentRegionIdx + 1}/9`;
    document.getElementById('header-phase').textContent = `PHASE: ${world.phase}`;

    // Render Map
    renderMap(world);

    // Render Sidebar Panel
    renderSidebar(world);

    // Render Log
    renderLog(world);

    // Render Encounter Box
    renderEncounter(enc);

    // Render End Screen if gameOver
    renderEndScreen(gameOver, world);
  }

  function renderMap(world) {
    const reg = world.regions[world.currentRegionIdx];
    const p = world.player;

    document.getElementById('map-region-label').textContent = `REGION ${reg.index + 1}: ${reg.name}`;

    let mapHtml = '';

    for (let y = 0; y < reg.height; y++) {
      let rowStr = '';
      for (let x = 0; x < reg.width; x++) {
        if (x === p.x && y === p.y) {
          rowStr += `<span class="g-player">@</span>`;
          continue;
        }
        const tile = reg.grid[y][x];
        let cls = 'g-floor';
        if (tile === '#') cls = 'g-wall';
        else if (['w', 'b', 'g', 'd', 's'].includes(tile)) cls = 'g-enemy';
        else if (tile === '?') cls = 'g-gear';
        else if (['~', '^', 'x', '!'].includes(tile)) cls = 'g-hazard';
        else if (tile === 'Q') cls = 'g-quest';
        else if (tile === 'H') cls = 'g-home';
        else if (tile === '>' || tile === '<') cls = 'g-door';
        else if (tile === 'X') cls = 'g-blocked';

        rowStr += `<span class="${cls}">${tile}</span>`;
      }
      mapHtml += rowStr + '\n';
    }

    document.getElementById('map-view').innerHTML = mapHtml;
  }

  function renderSidebar(world) {
    const p = world.player;

    // Region Name
    const reg = world.regions[world.currentRegionIdx];
    document.getElementById('panel-region-name').textContent = reg.name;

    // Phase
    const phaseEl = document.getElementById('panel-phase');
    phaseEl.textContent = world.phase;
    phaseEl.style.color = world.phase === 'RETURN' ? '#f85149' : '#3fb950';

    // Quest & Clue
    document.getElementById('panel-quest').textContent = world.quest.template.name;
    document.getElementById('panel-clue').textContent = world.clue;

    // HP Bar
    const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    document.getElementById('hp-fill').style.width = hpPct + '%';
    document.getElementById('hp-text').textContent = `HP: ${p.hp} / ${p.maxHp}`;

    // Gear & Pack slots
    let gearHtml = `<div>Pack Slots: ${p.gear.length} / ${p.packCapacity}</div>`;
    p.gear.forEach((g, idx) => {
      gearHtml += `<div style="margin-top: 2px; font-size: 11px; color: #d29922;">• ${g.name} (Uses: ${g.uses})</div>`;
    });
    if (p.gear.length === 0) {
      gearHtml += `<div style="color: #8b949e; font-style: italic;">Pack is empty</div>`;
    }
    document.getElementById('panel-gear').innerHTML = gearHtml;

    // Changed on return section
    const returnBox = document.getElementById('panel-return-changed');
    if (world.phase === 'RETURN') {
      returnBox.style.display = 'block';
    } else {
      returnBox.style.display = 'none';
    }
  }

  function renderLog(world) {
    const logBox = document.getElementById('log-box');
    if (!logBox) return;
    let html = '';
    // Show last 4 log entries
    const recentLogs = world.log.slice(0, 4);
    recentLogs.forEach(entry => {
      let cls = '';
      if (entry.type === 'highlight') cls = 'highlight';
      else if (entry.type === 'warning') cls = 'warning';
      else if (entry.type === 'success') cls = 'success';
      html += `<div class="${cls}">[${entry.text}]</div>`;
    });
    logBox.innerHTML = html;
  }

  function renderEncounter(enc) {
    const box = document.getElementById('encounter-box');
    if (!enc) {
      box.className = 'inactive';
      box.innerHTML = `
        <h3>Encounter Area</h3>
        <div style="font-size: 11px; color: #8b949e; margin-top: 2px;">
          No active combat. Explore the region, gather gear, and seek the quest objective.
        </div>
      `;
      return;
    }

    box.className = '';
    const choices = window.Encounters.getTacticalChoices(enc, window.Engine.getWorld().player);

    let choicesHtml = '';
    choices.forEach(c => {
      let disabled = c.available === false ? 'opacity: 0.5; cursor: not-allowed;' : '';
      choicesHtml += `<button class="choice-btn" style="${disabled}" onclick="window.Main.handleEncounterChoice(${c.id})">${c.title}: ${c.desc}</button>`;
    });

    box.innerHTML = `
      <div>
        <h3 style="color: #f85149; margin-bottom: 2px; font-size: 12px;">COMBAT: ${enc.name} [${enc.glyph}]</h3>
        <div style="font-size: 11px; color: #e6edf3;">Trait: <b>${enc.trait}</b> | HP: ${enc.hp}/${enc.maxHp} | Atk: ${enc.attack}</div>
      </div>
      <div style="margin-top: 4px;">
        ${choicesHtml}
      </div>
    `;
  }

  function renderEndScreen(gameOver, world) {
    let overlay = document.getElementById('end-screen');
    if (!gameOver) {
      if (overlay) overlay.remove();
      return;
    }

    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'end-screen';
      document.body.appendChild(overlay);
    }

    const isWin = gameOver === 'win';
    overlay.className = isWin ? 'win' : 'death';

    const outcomeText = isWin ? 'OUTCOME: YOU CAME HOME' : 'OUTCOME: THE MOUNTAIN KEPT YOU';
    const gearListStr = world.player.gear.map(g => g.name).join(', ') || 'None';

    overlay.innerHTML = `
      <h2>${outcomeText}</h2>
      <div class="stats-box">
        <div><b>Seed:</b> #${world.seed}</div>
        <div><b>Quest:</b> ${world.quest.template.name}</div>
        <div><b>Turns Taken:</b> ${world.player.turns}</div>
        <div><b>Regions Visited:</b> ${world.player.regionsVisited.length} / 9</div>
        <div><b>Enemies Defeated:</b> ${world.player.enemiesDefeated}</div>
        <div><b>Gear Carried:</b> ${gearListStr}</div>
        <div style="margin-top: 12px; color: #58a6ff; text-align: center;">Press <b>R</b> to Restart Seed, or <b>N</b> for New Seed.</div>
      </div>
      <div style="margin-top: 15px; font-size: 12px; color: #8b949e; letter-spacing: 1px;">
        ASCII art: original, drawn in code; no external assets
      </div>
    `;
  }

  return {
    renderGame
  };
})();
