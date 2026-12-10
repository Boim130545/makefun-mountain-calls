// world.js: 9-region pass generation, quest, truthful clue, gear, hazards, and map layout
window.World = (function() {
  const REGION_NAMES = [
    "1. Whispering Foothills",
    "2. Pine Ridge Ascent",
    "3. Frozen Gorge",
    "4. Windswept Plateau",
    "5. Crag of Echoes",
    "6. Obsidian Pass",
    "7. Mist-Veiled Caldera",
    "8. Skyreach Spire",
    "9. Summit Sanctuary"
  ];

  const LANDMARKS = [
    "near the broken stone monolith",
    "beside the frozen waterfall",
    "within the echoing cavern mouth",
    "under the gnarled pine root",
    "atop the wind-scoured ridge",
    "inside the ancient warden's cairn",
    "by the sulphurous hot spring",
    "near the hanging rope bridge",
    "deep within the shadow cleft"
  ];

  const QUEST_TYPES = [
    { type: "relic", name: "Retrieve the Sunstone Relic", desc: "Recover the ancient Sunstone relic from its resting place." },
    { type: "shrine", name: "Lift the Curse at the Shrine", desc: "Cleanse the corrupted mountain shrine with ritual purity." },
    { type: "beast", name: "Slay the Frost-Winged Chimera", desc: "Defeat the apex beast terrorizing the high passes." }
  ];

  const ALL_GEAR = [
    { id: "rope", name: "Climbing Rope", icon: "~", desc: "Cross deep chasms and abyssal gaps.", uses: 3 },
    { id: "crampons", name: "Iron Crampons", icon: "^", desc: "Traverse treacherous black ice fields safely.", uses: 4 },
    { id: "lantern", name: "Spirit Lantern", icon: "o", desc: "Illuminates dark caves and weakens shadowy beasts.", uses: 3 },
    { id: "salve", name: "Healing Salve", icon: "+", desc: "Restores 45 HP when applied.", uses: 2 },
    { id: "charm", name: "Ward Charm", icon: "*", desc: "Protects against curses and toxic miasma.", uses: 3 },
    { id: "pitons", name: "Steel Pitons", icon: "!", desc: "Stabilizes crumbling rockfalls and slopes.", uses: 3 }
  ];

  function generateWorld(seedNum) {
    window.RNG.setSeed(seedNum);

    // Pick quest
    const questTemplate = window.RNG.choice(QUEST_TYPES);
    // Quest placed in region 6 to 9 (deep mountain)
    const questRegionIdx = window.RNG.range(5, 8); // 0-indexed: 5..8 is regions 6..9
    const landmark = window.RNG.choice(LANDMARKS);

    const clue = `Search Region ${questRegionIdx + 1} (${REGION_NAMES[questRegionIdx].split('. ')[1]}), ${landmark}.`;

    const regions = [];
    for (let i = 0; i < 9; i++) {
      const rName = REGION_NAMES[i];
      const width = 32;
      const height = 16;
      const grid = createRegionGrid(width, height, i, questRegionIdx === i, questTemplate.type);

      regions.push({
        index: i,
        name: rName,
        width,
        height,
        grid,
        cleared: false,
        visited: i === 0
      });
    }

    return {
      seed: seedNum,
      quest: {
        template: questTemplate,
        regionIdx: questRegionIdx,
        landmark: landmark,
        completed: false
      },
      clue: clue,
      regions: regions,
      currentRegionIdx: 0,
      player: {
        x: 3,
        y: 8,
        hp: 100,
        maxHp: 100,
        focus: false,
        packCapacity: 4,
        gear: [
          { id: "rope", name: "Climbing Rope", desc: "Cross chasms", uses: 3 },
          { id: "salve", name: "Healing Salve", desc: "Heals 45 HP", uses: 2 }
        ],
        turns: 0,
        regionsVisited: [0],
        enemiesDefeated: 0
      },
      phase: "OUTBOUND", // "OUTBOUND" or "RETURN"
      log: [
        `You step onto the Whispering Foothills. Seed #${seedNum}.`,
        `QUEST: ${questTemplate.name}.`,
        `CLUE: ${clue}`,
        `Use arrow keys / WASD to move. Press H for help.`
      ]
    };
  }

  function createRegionGrid(w, h, regIdx, hasQuestObj, questType) {
    // Generate terrain: '#' walls, '.' floor, hazards ('~' chasm, '^' ice, 'x' miasma), gear ('?'), enemies ('E' or specific glyphs), quest obj ('Q'), home ('H')
    let grid = [];
    for (let y = 0; y < h; y++) {
      let row = [];
      for (let x = 0; x < w; x++) {
        // Border walls
        if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
          row.push('#');
        } else {
          // Interior rocks/walls
          if ((x * 7 + y * 13 + regIdx * 19) % 11 === 0 && x > 2 && x < w - 3 && y > 2 && y < h - 3) {
            row.push('#');
          } else {
            row.push('.');
          }
        }
      }
      grid.push(row);
    }

    // Ensure passages (open up some paths)
    for (let y = 1; y < h - 1; y++) {
      grid[y][Math.floor(w / 2)] = '.';
    }
    for (let x = 1; x < w - 1; x++) {
      grid[Math.floor(h / 2)][x] = '.';
    }

    // Place doors / exits (left/right connection)
    grid[Math.floor(h / 2)][0] = '<'; // to previous region
    grid[Math.floor(h / 2)][w - 1] = '>'; // to next region

    if (regIdx === 0) {
      grid[Math.floor(h / 2)][3] = 'H'; // Home in region 1
    }

    // Place hazards based on region difficulty
    let hazardCount = regIdx + 1;
    for (let i = 0; i < hazardCount; i++) {
      let hx = window.RNG.range(2, w - 3);
      let hy = window.RNG.range(2, h - 3);
      if (grid[hy][hx] === '.') {
        let hType = (regIdx % 2 === 0) ? '~' : (regIdx % 3 === 0 ? '^' : 'x');
        grid[hy][hx] = hType;
      }
    }

    // Place gear
    if (regIdx < 6) {
      let gx = window.RNG.range(2, w - 3);
      let gy = window.RNG.range(2, h - 3);
      if (grid[gy][gx] === '.') {
        grid[gy][gx] = '?';
      }
    }

    // Place enemies (2 to 4 enemies per region)
    let enemyCount = 2 + Math.floor(regIdx / 2);
    for (let i = 0; i < enemyCount; i++) {
      let ex = window.RNG.range(5, w - 5);
      let ey = window.RNG.range(2, h - 3);
      if (grid[ey][ex] === '.') {
        // Enemy glyph: w (wolf), b (brigand), g (golem), d (drake), s (spectre)
        const glyphs = ['w', 'b', 'g', 'd', 's'];
        let eg = glyphs[Math.min(regIdx, glyphs.length - 1)];
        grid[ey][ex] = eg;
      }
    }

    // Place quest objective if this is the quest region
    if (hasQuestObj) {
      let qx = window.RNG.range(10, w - 5);
      let qy = window.RNG.range(3, h - 4);
      grid[qy][qx] = 'Q';
    }

    return grid;
  }

  function getHazardName(glyph) {
    if (glyph === '~') return { name: "Deep Chasm", item: "rope", desc: "Requires Climbing Rope (~)" };
    if (glyph === '^') return { name: "Black Ice", item: "crampons", desc: "Requires Iron Crampons (^)" };
    if (glyph === 'x') return { name: "Toxic Miasma", item: "charm", desc: "Requires Ward Charm (*)" };
    if (glyph === '!') return { name: "Crumbling Slope", item: "pitons", desc: "Requires Steel Pitons (!)" };
    return { name: "Hazard", item: "rope", desc: "Hazardous terrain" };
  }

  function getGearDetails(glyphOrId) {
    return ALL_GEAR.find(g => g.id === glyphOrId || g.icon === glyphOrId) || ALL_GEAR[0];
  }

  return {
    REGION_NAMES,
    ALL_GEAR,
    generateWorld,
    getHazardName,
    getGearDetails
  };
})();
