import { getFusedStats, getMonsterDerivedStats } from '../systems/StatSystem.js';
import { getMonsterExpForNextLevel } from '../systems/LevelSystem.js';

let nextMonsterUid = 1;

export class Monster {
  constructor(definition, options = {}) {
    if (!definition) {
      throw new Error('Cannot create Monster without a valid definition.');
    }

    this.uid = options.uid ?? `${definition.id}_${nextMonsterUid++}`;
    this.id = definition.id;
    this.definition = definition;
    this.name = options.name ?? definition.name;
    this.description = definition.description;
    this.element = definition.element;
    this.role = definition.role;
    this.rarity = definition.rarity;
    this.isBoss = Boolean(definition.isBoss);
    this.isSoul = false;
    this.isPlayerSide = Boolean(options.isPlayerSide);

    // Non-mutating reference to Soul when possessed (for dynamic Possession Status Fusion)
    this.boundSoul = options.boundSoul ?? null;

    // Permanent species Mastery bonuses (applied only for player-side possessed forms)
    this.masteryBonuses = options.masteryBonuses ?? null;

    // Immutable base stats & growth (never overwritten by possession fusion)
    this.statScale = options.statScale ?? 1.0;
    const srcStats = options.statOverrides ?? definition.stats;
    this.baseStats = {
      hp: srcStats.hp,
      atk: srcStats.atk,
      def: srcStats.def,
      spd: srcStats.spd,
      int: srcStats.int ?? 5,
      luk: srcStats.luk ?? 3
    };
    this.growth = {
      hp: definition.growth?.hp ?? 6,
      atk: definition.growth?.atk ?? 2,
      def: definition.growth?.def ?? 1,
      spd: definition.growth?.spd ?? 1,
      int: definition.growth?.int ?? 2,
      luk: definition.growth?.luk ?? 1
    };

    this.level = options.level ?? 1;
    this.exp = options.exp ?? 0;

    this.skills = options.skills ? [...options.skills] : [...definition.skills];
    this.passives = options.passives
      ? options.passives.map((p) => ({ ...p }))
      : (definition.passives ?? []).map((p) => ({ ...p }));

    // Apply any unlocked Mastery Lv.10 skills immediately
    if (this.isPlayerSide && this.masteryBonuses?.unlockedSkills) {
      for (const sid of this.masteryBonuses.unlockedSkills) {
        if (!this.skills.includes(sid)) {
          this.skills.push(sid);
        }
      }
    }

    this.possession = { ...definition.possession };
    this.evolution = { ...definition.evolution };

    this.spriteKey = definition.sprite.key;
    this.idleAnim = definition.sprite.idleAnim;
    this.defaultFacing = definition.sprite.defaultFacing ?? 'left';
    this.spriteScale = definition.sprite.scale ?? 2;

    this.hp =
      options.hp !== undefined
        ? Math.min(this.maxHp, Math.max(0, Math.floor(options.hp)))
        : this.maxHp;

    this.statuses = [];
    this.defending = false;
  }

  applyMasteryBonuses(bonuses) {
    this.masteryBonuses = bonuses;
    if (this.isPlayerSide && bonuses?.unlockedSkills) {
      for (const sid of bonuses.unlockedSkills) {
        if (!this.skills.includes(sid)) {
          this.skills.push(sid);
        }
      }
    }
  }

  getOwnDerivedStats() {
    return getMonsterDerivedStats(this);
  }

  getDerivedStats() {
    if (this.boundSoul) {
      return getFusedStats(this.boundSoul, this);
    }
    return getMonsterDerivedStats(this);
  }

  get maxHp() {
    return this.getDerivedStats().maxHp;
  }

  get atk() {
    return this.getDerivedStats().atk;
  }

  get def() {
    return this.getDerivedStats().def;
  }

  get spd() {
    return this.getDerivedStats().spd;
  }

  get int() {
    return this.getDerivedStats().int;
  }

  get luk() {
    return this.getDerivedStats().luk;
  }

  getNextLevelExp() {
    return getMonsterExpForNextLevel(this.level);
  }

  /**
   * Monster passives + Mastery passives + Soul passives (when possessed).
   */
  getAllPassives() {
    const soulPassives = this.boundSoul ? this.boundSoul.getAllPassives() : [];
    const masteryPassives = this.isPlayerSide ? (this.masteryBonuses?.passives ?? []) : [];
    return [...this.passives, ...masteryPassives, ...soulPassives];
  }

  isAlive() {
    return this.hp > 0;
  }

  getHpRatio() {
    const max = this.maxHp;
    return max > 0 ? Math.min(1, this.hp / max) : 0;
  }

  takeDamage(amount) {
    const dmg = Math.max(0, Math.floor(amount));
    this.hp = Math.max(0, this.hp - dmg);
    return dmg;
  }

  heal(amount) {
    const healAmt = Math.max(0, Math.floor(amount));
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + healAmt);
    return this.hp - before;
  }

  getEffectiveAtk() {
    return this.atk;
  }

  getEffectiveDef() {
    let def = this.def;
    const weakened = this.statuses.find((s) => s.id === 'weakened');
    if (weakened) {
      def = Math.max(1, Math.floor(def * (1 - (weakened.defReduction ?? 0.25))));
    }
    return def;
  }

  getEffectiveInt() {
    return this.int;
  }

  getEffectiveLuk() {
    return this.luk;
  }

  getEffectiveSpd() {
    let spd = this.spd;
    const haste = this.statuses.find((s) => s.id === 'haste');
    if (haste) {
      spd += haste.spdBonus ?? 3;
    }
    return spd;
  }

  hasStatus(statusId) {
    return this.statuses.some((s) => s.id === statusId);
  }

  addStatus(status) {
    const existing = this.statuses.find((s) => s.id === status.id);
    if (existing) {
      existing.turns = Math.max(existing.turns, status.turns);
      return;
    }
    this.statuses.push({ ...status });
  }

  clearBattleState() {
    this.defending = false;
    this.statuses = [];
  }

  toJSON() {
    return {
      uid: this.uid,
      id: this.id,
      level: this.level,
      exp: this.exp,
      hp: this.hp,
      skills: [...this.skills],
      passives: this.passives.map((p) => ({ ...p }))
    };
  }
}
