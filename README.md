[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Boim130545/makefun-mountain-calls.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Boim130545/makefun-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Boim130545/makefun-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls: The ASCII Roguelike

When the Mountain Calls is an original, pure-ASCII roguelike game built for the make.fun bounty. You are the intrepid adventurer `@`, crossing a seeded mountain pass of exactly nine connected named regions to fulfill a sacred quest in the high peaks, and then returning safely to your warm hearth. Featuring deterministic seeded generation, deep tactical encounters, pack management, and a dynamic return journey where the mountain itself changes against you.

## Screenshots

### 1. Opening Cover
![Cover](screenshots/01-cover.png)

### 2. Tactical Encounter
![Encounter](screenshots/02-encounter.png)

### 3. Return Phase
![Return](screenshots/03-return.png)

### 4. Victory End Screen
![End](screenshots/04-end.png)

---

## How to Play

### Controls
- **Movement:** Arrow Keys, WASD, or `h j k l` (1 tile per turn).
- **Combat Choices:** Number keys `[1]` to `[4]` during encounters.
- **Use Healing Salve:** `[+]` key.
- **Help Log:** `[H]` key.
- **New Seed:** `[N]` key.
- **Restart Seed:** `[R]` key.

### Encounter Choices & Trade-offs
When engaged by mountain beasts or brigands, combat opens an encounter box with 4 tactical choices:
1. **[1] Strike:** Deals high direct damage (`18-28+`), but the enemy strikes back with counter-attack damage.
2. **[2] Guard:** Braces for impact, taking reduced damage (`Z/3`) and gaining **Focus** for your next critical strike.
3. **[3] Use Gear:** Uses the specific counter-item needed for the enemy type (weakening them and dealing bonus damage, consuming a use).
4. **[4] Retreat:** Steps back safely (or risks a glancing blow against swift foes), creating distance.

### Gear & Pack
Your pack holds a maximum of 4 items. Swapping or dropping items is prompted when your pack is full and you encounter new gear.
- **Climbing Rope (`~`):** Crosses deep chasms and abyssal gaps safely.
- **Iron Crampons (`^`):** Traverses treacherous black ice fields.
- **Spirit Lantern (`o`):** Illuminates dark caves and weakens shadowy spectres.
- **Healing Salve (`+`):** Restores 45 HP when applied.
- **Ward Charm (`*`):** Protects against curses and toxic miasma.
- **Steel Pitons (`!`):** Stabilizes crumbling rockfalls and slopes.

### Quest Types & Clue
Each seed generates one randomized quest:
- **Retrieve the Sunstone Relic**
- **Lift the Curse at the Shrine**
- **Slay the Frost-Winged Chimera**

The on-screen **Clue** is 100% truthful and points directly to the correct region and landmark.

### The Return Journey
Once you accomplish your quest in the high pass, the world phase shifts to **RETURN**. The mountain visibly changes: storms block previously open paths (`X`), rivers rise, and elite shadow beasts prowl regions you previously cleared. You must battle your way back to `H` in Region 1 to claim victory.

---

## Run It
Open `game/index.html` directly in desktop Chrome, or serve locally with Node:
```bash
node serve.ts
```
Visit `http://localhost:8080`. Append `?seed=N` or `?shot=start|encounter|return|end` to test specific states.

---

## Project Structure
- `game/index.html` — Page shell and layout structure.
- `game/style.css` — High-contrast CSS grid layout, ASCII typography, and panel styling.
- `game/js/rng.js` — Seeded PRNG (Mulberry32) and query parameter parser.
- `game/js/world.js` — 9-region pass generator, quest, truthful clue, gear, and hazards.
- `game/js/encounters.js` — Enemy types, traits, and 4-choice tactical resolution.
- `game/js/engine.js` — Turn loop, movement, hazard mitigation, return phase logic, and win/loss states.
- `game/js/render.js` — ASCII map, side panel, log, encounter box, and end screen rendering.
- `game/js/main.js` — Input binding, boot sequence, and shot state setup.

---

## Credits
ASCII art: original, drawn in code; no external assets.

## License
MIT License (see LICENSE).
