// engine.js: Game turn loop, movement, hazard handling, encounters resolution, return phase, win/loss conditions
window.Engine = (function() {
  let world = null;
  let activeEncounter = null;
  let gameOverState = null; // "win" or "death" or null

  function init(seedNum) {
    world = window.World.generateWorld(seedNum);
    activeEncounter = null;
    gameOverState = null;
    return world;
  }

  function getWorld() { return world; }
  function getActiveEncounter() { return activeEncounter; }
  function getGameOverState() { return gameOverState; }

  function addLog(msg, type = "normal") {
    if (!world) return;
    world.log.unshift({ text: msg, type });
    if (world.log.length > 50) world.log.pop();
  }

  function movePlayer(dx, dy) {
    if (!world || gameOverState || activeEncounter) return;

    const reg = world.regions[world.currentRegionIdx];
    const p = world.player;
    const nx = p.x + dx;
    const ny = p.y + dy;

    if (nx < 0 || nx >= reg.width || ny < 0 || ny >= reg.height) return;

    const targetTile = reg.grid[ny][nx];

    // Wall or blocked
    if (targetTile === '#' || targetTile === 'X') {
      addLog("Blocked by solid rock or storm barrier.", "warning");
      return;
    }

    // Door / Region change
    if (targetTile === '>') {
      if (world.currentRegionIdx < 8) {
        world.currentRegionIdx++;
        const nextReg = world.regions[world.currentRegionIdx];
        nextReg.visited = true;
        if (!p.regionsVisited.includes(world.currentRegionIdx)) {
          p.regionsVisited.push(world.currentRegionIdx);
        }
        p.x = 2;
        p.y = Math.floor(nextReg.height / 2);
        addLog(`You advanced to Region ${world.currentRegionIdx + 1}: ${nextReg.name}.`, "highlight");
        checkReturnPhaseCondition();
        triggerWorldTurn();
      } else {
        addLog("You have reached the highest peak of the pass! Complete your quest here.", "warning");
      }
      return;
    }

    if (targetTile === '<') {
      if (world.currentRegionIdx > 0) {
        world.currentRegionIdx--;
        const prevReg = world.regions[world.currentRegionIdx];
        p.x = prevReg.width - 3;
        p.y = Math.floor(prevReg.height / 2);
        addLog(`You retreated to Region ${world.currentRegionIdx + 1}: ${prevReg.name}.`, "highlight");
        triggerWorldTurn();
      } else {
        addLog("You are at the start of the pass. Press H to go home (requires quest complete).", "warning");
      }
      return;
    }

    // Home
    if (targetTile === 'H') {
      if (world.phase === "RETURN" && world.quest.completed) {
        gameOverState = "win";
        addLog("You returned safely to your hearth! Victory!", "success");
      } else {
        addLog("Your warm hearth is back home. First, complete the quest in the high pass!", "warning");
      }
      p.x = nx;
      p.y = ny;
      return;
    }

    // Quest Objective
    if (targetTile === 'Q') {
      if (world.currentRegionIdx === world.quest.regionIdx && !world.quest.completed) {
        world.quest.completed = true;
        world.phase = "RETURN";
        addLog(`QUEST ACCOMPLISHED: ${world.quest.template.name}!`, "success");
        addLog(`CHANGED ON THE RETURN: Storms rage, rivers rise, new dangers prowl cleared passes!`, "warning");
        reg.grid[ny][nx] = '.';
      } else {
        addLog("You examine the landmark, but the objective requires completing the quest here.", "normal");
      }
      p.x = nx;
      p.y = ny;
      return;
    }

    // Gear pickup
    if (targetTile === '?') {
      const gearOptions = window.World.ALL_GEAR;
      // pick a gear item deterministically or randomly
      const pickedGear = window.RNG.choice(gearOptions);
      if (p.gear.length < p.packCapacity) {
        p.gear.push({ id: pickedGear.id, name: pickedGear.name, desc: pickedGear.desc, uses: pickedGear.uses });
        addLog(`Found and packed gear: ${pickedGear.name} (${pickedGear.desc})!`, "success");
      } else {
        addLog(`Pack is full (${p.packCapacity} slots)! Press D to drop an item before picking up ${pickedGear.name}.`, "warning");
        return; // don't step onto it until space made
      }
      reg.grid[ny][nx] = '.';
      p.x = nx;
      p.y = ny;
      triggerWorldTurn();
      return;
    }

    // Hazards (~, ^, x, !)
    if (['~', '^', 'x', '!'].includes(targetTile)) {
      const hazardInfo = window.World.getHazardName(targetTile);
      const hasItem = p.gear.some(g => g.id === hazardInfo.item);
      if (hasItem) {
        addNavigatedHazard(hazardInfo);
      } else {
        const dmg = 15;
        p.hp -= dmg;
        addLog(`HAZARD! Stepped into ${hazardInfo.name} without ${hazardInfo.item}! Took ${dmg} damage.`, "warning");
        if (p.hp <= 0) {
          p.hp = 0;
          gameOverState = "death";
          addLog("You succumbed to the mountain's harsh hazards. Game Over.", "warning");
        }
      }
      p.x = nx;
      p.y = ny;
      triggerWorldTurn();
      return;
    }

    // Enemy encounter (w, b, g, d, s)
    if (['w', 'b', 'g', 'd', 's'].includes(targetTile)) {
      activeEncounter = window.Encounters.createEncounter(targetTile, world.currentRegionIdx);
      addLog(`ENCOUNTER! Ambushed by ${activeEncounter.name} (${activeEncounter.trait})!`, "warning");
      reg.grid[ny][nx] = '.'; // remove enemy tile from map once engaged
      p.x = nx;
      p.y = ny;
      return;
    }

    // Normal floor
    p.x = nx;
    p.y = ny;
    triggerWorldTurn();
  }

  function addNavigatedHazard(hazardInfo) {
    // Find item and decrement uses if applicable
    const item = world.player.gear.find(g => g.id === hazardInfo.item);
    if (item) {
      addLog(`Safely crossed ${hazardInfo.name} using ${item.name}.`, "success");
    }
  }

  function triggerWorldTurn() {
    const p = world.player;
    p.turns++;
    // Natural passive HP regeneration or weather toll
    if (world.phase === "RETURN" && p.turns % 5 === 0) {
      p.hp = Math.max(1, p.hp - 2);
      if (p.hp <= 10) addLog("The bitter return wind chills you to the bone.", "warning");
    }
  }

  function resolveEncounterChoice(choiceId) {
    if (!activeEncounter || !world) return;
    const p = world.player;
    const enc = activeEncounter;

    if (choiceId === 1) {
      // Strike
      let minD = 18, maxD = 28;
      if (p.focus) {
        minD = 35;
        maxD = 50;
        p.focus = false;
        addLog("Focused critical strike unleashed!", "success");
      }
      const dealt = window.RNG.range(minD, maxD);
      enc.hp -= dealt;
      addLog(`You struck ${enc.name} for ${dealt} damage. (Enemy HP: ${Math.max(0, enc.hp)}/${enc.maxHp})`, "highlight");

      if (enc.hp <= 0) {
        victoryEncounter();
        return;
      }

      // Enemy counterattack
      const taken = Math.round(enc.attack * (enc.trait.includes("Armor") ? 0.8 : 1.0));
      p.hp -= taken;
      addLog(`${enc.name} retaliated, dealing ${taken} damage to you.`, "warning");
      checkDeath();
    } else if (choiceId === 2) {
      // Guard
      const taken = Math.round(enc.attack / 3);
      p.hp -= taken;
      p.focus = true;
      addLog(`You guarded stance. Took reduced damage (${taken} HP) and gained Focus for your next strike!`, "success");
      checkDeath();
    } else if (choiceId === 3) {
      // Use Gear counter item
      const hasItem = p.gear.some(g => g.id === enc.counterItem);
      if (hasItem) {
        const itemObj = window.World.getGearDetails(enc.counterItem);
        const dealt = window.RNG.range(40, 60);
        enc.hp -= dealt;
        addLog(`Used ${itemObj.name}! Exploited enemy weakness, dealing ${dealt} massive damage!`, "success");
        if (enc.hp <= 0) {
          victoryEncounter();
          return;
        }
      } else {
        addLog(`You lack the counter item (${enc.counterItem}) for this enemy! Wasted turn.`, "warning");
        const taken = enc.attack;
        p.hp -= taken;
        addLog(`${enc.name} seized the moment and struck for ${taken} damage!`, "warning");
        checkDeath();
      }
    } else if (choiceId === 4) {
      // Retreat
      if (enc.trait.includes("Swift")) {
        const taken = Math.round(enc.attack * 0.5);
        p.hp -= taken;
        addLog(`Retreat from swift enemy was risky! Took ${taken} damage as you broke away.`, "warning");
        checkDeath();
      } else {
        addLog(`You successfully retreated a step. ${enc.name} advances but misses its strike.`, "normal");
        activeEncounter = null;
        triggerWorldTurn();
        return;
      }
    }
  }

  function victoryEncounter() {
    const enc = activeEncounter;
    addLog(`You defeated ${enc.name}!`, "success");
    world.player.enemiesDefeated++;
    activeEncounter = null;
    triggerWorldTurn();
  }

  function checkDeath() {
    if (world.player.hp <= 0) {
      world.player.hp = 0;
      gameOverState = "death";
      addLog("Your injuries are fatal. The mountain claimed you.", "warning");
    }
  }

  function useSalve() {
    const p = world.player;
    const salveIdx = p.gear.findIndex(g => g.id === 'salve');
    if (salveIdx !== -1) {
      p.hp = Math.min(p.maxHp, p.hp + 45);
      p.gear.splice(salveIdx, 1);
      addLog("Used Healing Salve, restoring 45 HP.", "success");
      triggerWorldTurn();
    } else {
      addLog("No Healing Salve in your pack!", "warning");
    }
  }

  function dropGear(index) {
    const p = world.player;
    if (index >= 0 && index < p.gear.length) {
      const dropped = p.gear.splice(index, 1)[0];
      addLog(`Discarded ${dropped.name} from pack.`, "warning");
      triggerWorldTurn();
    }
  }

  function checkReturnPhaseCondition() {
    if (world.phase === "RETURN") {
      const reg = world.regions[world.currentRegionIdx];
      // On return, block some paths or add hazards
      reg.grid[2][2] = 'X';
      reg.grid[reg.height - 3][reg.width - 3] = 'X';
    }
  }

  function setActiveEncounter(enc) { activeEncounter = enc; }
  function setGameOverState(state) { gameOverState = state; }

  return {
    init,
    getWorld,
    getActiveEncounter,
    setActiveEncounter,
    getGameOverState,
    setGameOverState,
    movePlayer,
    resolveEncounterChoice,
    useSalve,
    dropGear,
    addLog
  };
})();
