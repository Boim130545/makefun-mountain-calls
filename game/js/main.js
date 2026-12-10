// main.js: Input handling, boot sequence, query param parsing (?seed=N & ?shot=start|encounter|return|end), shot state setup
window.Main = (function() {
  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;

    const params = window.RNG.parseQueryParams();
    const seed = Number(params.seed) || 7;
    const shot = params.shot || null;

    // Initialize Engine with seed
    window.Engine.init(seed);

    // If a shot state is requested, set up specific engine state for screenshots
    if (shot) {
      setupShotState(shot, seed);
    }

    // Bind Keyboard Input
    window.addEventListener('keydown', handleKeyDown);

    // Initial render
    window.Render.renderGame();
  }

  function setupShotState(shot, seed) {
    const world = window.Engine.getWorld();
    if (shot === 'start') {
      // Opening screen state: region 1, outbound, pristine
      world.currentRegionIdx = 0;
      world.phase = 'OUTBOUND';
    } else if (shot === 'encounter') {
      // Mid-run encounter state: in region 2, enemy encounter triggered
      world.currentRegionIdx = 1;
      const reg = world.regions[1];
      world.player.hp = 72;
      world.player.x = 10;
      world.player.y = 8;
      reg.grid[8][11] = 'b'; // enemy adjacent to player
      const enc = window.Encounters.createEncounter('b', 1);
      window.Engine.setActiveEncounter(enc);
      window.Engine.addLog("Ambushed by Mountain Brigand in Pine Ridge Ascent!", "warning");
      window.Engine.addLog("You blocked the initial lunge. Pack contains Climbing Rope.", "highlight");
    } else if (shot === 'return') {
      // Return phase state: quest completed in region 7, now returning
      world.currentRegionIdx = 6;
      const reg = world.regions[6];
      world.quest.completed = true;
      world.phase = 'RETURN';
      world.player.hp = 58;
      world.player.turns = 145;
      if (!world.player.gear.some(g => g.id === 'relic')) {
        world.player.gear.push({ id: 'relic', name: 'Sunstone Relic', desc: 'Ancient quest relic', uses: 1 });
      }
      // Changed pass visible on map
      reg.grid[8][10] = 'X';
      reg.grid[8][20] = 'X';
      reg.grid[5][15] = '~';
      reg.grid[10][15] = '~';
      reg.grid[7][12] = 's';
      window.Engine.addLog("CHANGED ON THE RETURN: Gales howl, rivers rise, shadow beasts prowl!", "warning");
    } else if (shot === 'end') {
      // Victory end state: returned home with quest completed
      world.currentRegionIdx = 0;
      world.quest.completed = true;
      world.phase = 'RETURN';
      world.player.turns = 218;
      world.player.regionsVisited = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      world.player.enemiesDefeated = 9;
      if (!world.player.gear.some(g => g.id === 'relic')) {
        world.player.gear.push({ id: 'relic', name: 'Sunstone Relic', desc: 'Ancient quest relic', uses: 1 });
      }
      window.Engine.setGameOverState("win");
      window.Engine.addLog("You returned safely to your hearth with the Sunstone Relic! Victory!", "success");
    }
  }

  function handleKeyDown(e) {
    const gameOver = window.Engine.getGameOverState();
    const enc = window.Engine.getActiveEncounter();

    // If game over, R restarts seed, N starts new seed
    if (gameOver) {
      if (e.key.toLowerCase() === 'r') {
        window.Engine.init(window.RNG.getSeed());
        window.Render.renderGame();
      } else if (e.key.toLowerCase() === 'n') {
        const newSeed = Math.floor(Math.random() * 99999) + 1;
        window.location.search = `?seed=${newSeed}`;
      }
      return;
    }

    // If encounter active, number keys 1-4 choose tactical action
    if (enc) {
      if (['1', '2', '3', '4'].includes(e.key)) {
        handleEncounterChoice(Number(e.key));
      }
      return;
    }

    // Normal movement / action keys
    const key = e.key.toLowerCase();
    let dx = 0, dy = 0;

    if (key === 'arrowup' || key === 'w' || key === 'k') dy = -1;
    else if (key === 'arrowdown' || key === 's' || key === 'j') dy = 1;
    else if (key === 'arrowleft' || key === 'a' || key === 'h') dx = -1;
    else if (key === 'arrowright' || key === 'd' || key === 'l') dx = 1;
    else if (key === 'n') {
      const newSeed = Math.floor(Math.random() * 99999) + 1;
      window.location.search = `?seed=${newSeed}`;
      return;
    } else if (key === 'r') {
      window.Engine.init(window.RNG.getSeed());
      window.Render.renderGame();
      return;
    } else if (key === 'h') {
      // Help / toggle instructions or log confirmation
      window.Engine.addLog("CONTROLS: Arrow keys / WASD / hjkl to move. 1-4 for combat choices. N for new seed, R for restart.", "highlight");
      window.Render.renderGame();
      return;
    } else if (key === '+') {
      // Use healing salve if available
      window.Engine.useSalve();
      window.Render.renderGame();
      return;
    }

    if (dx !== 0 || dy !== 0) {
      window.Engine.movePlayer(dx, dy);
      window.Render.renderGame();
    }
  }

  function handleEncounterChoice(choiceId) {
    window.Engine.resolveEncounterChoice(choiceId);
    window.Render.renderGame();
  }

  // Auto boot on DOM load
  window.addEventListener('DOMContentLoaded', init);

  return {
    handleEncounterChoice
  };
})();
