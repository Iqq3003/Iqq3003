# MONSTER SOUL

**2D Pixel Art Turn-Based Roguelike RPG** built with **Phaser 3**, **JavaScript (ES Modules)**, and **Vite**.

> *"Become the monster. Experience its power. Survive through possession."*

---

## Chapter 0 – The Awakening (Prologue Campaign)

1. **Five-Floor Sequential Tutorial Dungeon** (`src/data/balance.js`, `src/systems/DungeonSystem.js`):
   - **Floor 1 – Forgotten Woods** (*Very Easy*): Basic movement/exploration, turn-based combat, basic attacks, HP & damage.
   - **Floor 2 – Withered Ruins** (*Easy*): Skills, Soul Energy costs, items, buffs/debuffs (`Poison`, `Haste`, `Counter`), enemy roles.
   - **Floor 3 – Corrupted Hollow** (*Normal*): Soul Possession, possession conditions, Soul + Monster stat fusion (`Monster + Soul × 0.5`), form switching, and form death rules.
   - **Floor 4 – Soulbound Altar** (*Hard*): Monster Mastery, Soul Energy management, recovery shrines, and Cursed Elite encounters.
   - **Floor 5 – The Final Encounter**: Controlled Final Boss Arena featuring **Fatehowl**, the Werewolf Adventurer.
2. **Final Boss – Fatehowl (Werewolf Adventurer)**:
   - Multi-phase Physical DPS / Balanced boss (`Howling Claw`, `Lunar Rush`, `Counter`, `Defend`).
   - Clamps at `1 HP` staggered on lethal combat hits so you cannot accidentally break the story—weaken Fatehowl to `<= 25% HP` and execute **POSSESS** to trigger the 4-stage Possession Cinematic and claim his physical body.
3. **Post-Boss Story & Playable Cave Exit** (`src/scenes/StoryScene.js`):
   - Fatehowl collapses, your Soul settles in, he slowly rises and inspects his new physical body, and you walk him out of the dark cave into a warmer dawn/twilight sunrise overlooking **Dawnwatch**.
4. **Player Naming Screen** (`src/scenes/NamingScene.js`):
   - Enter and validate a custom display name (1–16 characters, non-empty) while preserving **Fatehowl** as the vessel's original identity.

---

## First Town Hub – Dawnwatch (`src/scenes/TownScene.js`)

Walk around the dawn/twilight town square with **Arrow Keys / A-D** or click any landmark (press **E** when nearby):

- **Quest Board** (`src/data/quests.js`): View available quests, check required vs owned monster materials (`Wolf Fang`, `Slime Gel`, `Bone Shard`), deliver materials, and earn Gold, EXP, and permanent Soul Essence.
- **Item Shop** (`src/data/shop.js`): Buy consumables (`Forest Herb`, `Soul Shard`, `Spirit Elixir`), possession relics (`Soul Talisman` +10% possession chance), and permanent equipment (`Hunter Fang Charm`, `Ironbark Cloak`), or sell monster materials for Gold.
- **The Amber Hearth Tavern**: Rest with Innkeeper Bram to fully restore HP & Soul Energy (safe-haven only, never exploitable in combat) and save your game with an overwrite confirmation prompt.
- **Dungeon Gate**: Re-enter the Cursed Forest dungeon anytime while keeping Fatehowl as your available vessel.

---

## Core Systems & Balance

- **Starting Soul Stats**: `HP 40 · ATK 5 · DEF 4 · SPD 6 · INT 5 · LUK 3 · Soul Energy 100`.
- **Possession Stat Fusion**: `Final Stat = Math.round(Monster Stat + Soul Stat × 0.5)` with strict HP preservation and automatic horizontal sprite facing (`resolveSpriteFlipX`).
- **Possession Cinematic Animation** (`src/systems/PossessionAnimation.js`): 4-stage success sequence and failure rebound with input locking and scene-shutdown cleanup.
- **Permanent Progression**: Soul Essence (`SE`), 7 permanent Soul Upgrades (`SoulUpgradeScene`), per-species Monster Mastery Lv.0–10 with anti-exploit caps (`MasteryScene`), and `SaveManager` v4 (`localStorage` with automatic v1/v2/v3 migration).

---

## Installation, Controls & Testing

Requires **Node.js 18+**.

```bash
cd MonsterSoul
npm install
npm run dev
```

### Controls
- **Mouse**: Click menu buttons, battle actions, enemy targets, or town buildings.
- **Keyboard**: `Arrow Keys` / `A` & `D` to walk in Cave Exit & Dawnwatch Town; `E` to interact with nearby Town locations; type directly on the Naming Screen (`Enter` to confirm).

### Automated Tests & Build

```bash
npm test
npm run build
```

All 23 unit and combat balance simulation tests verify combat math, 5-floor balance pacing, Possession Cinematic safety, Soul Essence & Upgrades, Monster Mastery anti-exploit caps, Chapter 0 Fatehowl boss mechanics, Player Naming validation, Dawnwatch Quest Board, Item Shop, Tavern Rest, and Save/Reload persistence.
"# Iqq3003" 
