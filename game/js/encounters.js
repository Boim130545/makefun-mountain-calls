// encounters.js: Enemy types, traits, tactical choice resolution
window.Encounters = (function() {
  const ENEMY_DEFS = {
    w: { name: "Mountain Wolf", glyph: "w", trait: "Swift & Feral", hp: 35, attack: 14, counterItem: "salve", desc: "A lean predator pacing on nimble paws." },
    b: { name: "Mountain Brigand", glyph: "b", trait: "Armed & Cunning", hp: 50, attack: 18, counterItem: "rope", desc: "An outlaw lying in wait along the track." },
    g: { name: "Stone Golem", glyph: "g", trait: "Heavy Armor", hp: 80, attack: 22, counterItem: "pitons", desc: "An animate construct of granite and ice." },
    d: { name: "Frost Drake", glyph: "d", trait: "Venomous Breath", hp: 95, attack: 28, counterItem: "charm", desc: "A scaled terror exhaling freezing mist." },
    s: { name: "Storm Spectre", glyph: "s", trait: "Shadowy & Ethereal", hp: 70, attack: 25, counterItem: "lantern", desc: "A phantom born of howling gales." }
  };

  function createEncounter(glyph, regionIdx) {
    const def = ENEMY_DEFS[glyph] || ENEMY_DEFS.w;
    const scale = 1 + (regionIdx * 0.15);
    const hp = Math.round(def.hp * scale);
    const attack = Math.round(def.attack * scale);
    return {
      glyph: def.glyph,
      name: def.name,
      trait: def.trait,
      hp: hp,
      maxHp: hp,
      attack: attack,
      counterItem: def.counterItem,
      desc: def.desc,
      active: true
    };
  }

  function getTacticalChoices(enemy, player) {
    const hasCounter = player.gear.some(g => g.id === enemy.counterItem);
    const counterObj = window.World.getGearDetails(enemy.counterItem);

    // [1] Strike
    let strikeDmgMin = 18;
    let strikeDmgMax = 28;
    if (player.focus) {
      strikeDmgMin = 35;
      strikeDmgMax = 50;
    }
    const enemyCounterHit = Math.round(enemy.attack * (enemy.trait.includes("Armor") ? 0.8 : 1.0));

    // [2] Guard
    const guardTaken = Math.round(enemy.attack / 3);

    // [3] Use Gear
    const gearText = hasCounter ? `Use ${counterObj.name} (Weakens enemy & deals damage)` : `No suitable gear (${counterObj.name} needed)`;

    // [4] Retreat
    const retreatRisk = enemy.trait.includes("Swift") ? "Risky (Enemy strikes for half dmg)" : "Safe step back (Enemy advances 1 tile)";

    return [
      {
        id: 1,
        title: `[1] Strike`,
        desc: `Deal ${strikeDmgMin}-${strikeDmgMax} dmg. Enemy hits back for ${enemyCounterHit} HP.`,
        action: "strike"
      },
      {
        id: 2,
        title: `[2] Guard`,
        desc: `Brace for impact. Take only ${guardTaken} damage, gain Focus for next critical strike.`,
        action: "guard"
      },
      {
        id: 3,
        title: `[3] Use Gear`,
        desc: gearText,
        action: "gear",
        available: hasCounter,
        item: enemy.counterItem
      },
      {
        id: 4,
        title: `[4] Retreat`,
        desc: retreatRisk,
        action: "retreat"
      }
    ];
  }

  return {
    ENEMY_DEFS,
    createEncounter,
    getTacticalChoices
  };
})();
