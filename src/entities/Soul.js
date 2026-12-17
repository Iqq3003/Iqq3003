import {
  getSoulDerivedStats,
  SOUL_PASSIVES,
  STAT_KEYS,
  UPGRADE_PER_POINT
} from '../systems/StatSystem.js';
import { getSoulExpForNextLevel } from '../systems/LevelSystem.js';
import { SOUL_BASE_STATS } from '../data/balance.js';

export class Soul {
  constructor(overrides = {}) {
    this.id = 'soul';
    this.uid = 'player_soul';
    this.name = 'Wandering Soul';
    this.description =
      'A disembodied spirit bound to the Cursed Forest. Fragile alone, limitless through possession.';
    this.element = 'Soul';
    this.role = 'Spirit Vessel';
    this.isSoul = true;
    this.isPlayerSide = true;

    // Immutable base stats (from centralized balance.js, stored separately from upgrades)
    this.baseStats = {
      hp: overrides.maxHp ?? overrides.baseStats?.hp ?? SOUL_BASE_STATS.hp,
      atk: overrides.atk ?? overrides.baseStats?.atk ?? SOUL_BASE_STATS.atk,
      def: overrides.def ?? overrides.baseStats?.def ?? SOUL_BASE_STATS.def,
      spd: overrides.spd ?? overrides.baseStats?.spd ?? SOUL_BASE_STATS.spd,
      int: overrides.int ?? overrides.baseStats?.int ?? SOUL_BASE_STATS.int,
      luk: overrides.luk ?? overrides.baseStats?.luk ?? SOUL_BASE_STATS.luk
    };
    this.baseMaxEnergy = overrides.maxEnergy ?? overrides.baseMaxEnergy ?? SOUL_BASE_STATS.maxEnergy;

    // Permanent Soul upgrade bonuses (persist across runs)
    this.permanentBonuses = {
      hp: overrides.permanentBonuses?.hp ?? 0,
      atk: overrides.permanentBonuses?.atk ?? 0,
      def: overrides.permanentBonuses?.def ?? 0,
      spd: overrides.permanentBonuses?.spd ?? 0,
      int: overrides.permanentBonuses?.int ?? 0,
      luk: overrides.permanentBonuses?.luk ?? 0,
      maxEnergy: overrides.permanentBonuses?.maxEnergy ?? 0,
      possessionCostReduction: overrides.permanentBonuses?.possessionCostReduction ?? 0
    };

    // Temporary in-run allocated status upgrade points (reset each run)
    this.allocatedPoints = {
      hp: overrides.allocatedPoints?.hp ?? 0,
      atk: overrides.allocatedPoints?.atk ?? 0,
      def: overrides.allocatedPoints?.def ?? 0,
      spd: overrides.allocatedPoints?.spd ?? 0,
      int: overrides.allocatedPoints?.int ?? 0,
      luk: overrides.allocatedPoints?.luk ?? 0
    };

    this.level = overrides.level ?? 1;
    this.exp = overrides.exp ?? 0;
    this.statusPoints = overrides.statusPoints ?? 0;

    this.hp = overrides.hp !== undefined ? Math.min(this.maxHp, Math.max(0, overrides.hp)) : this.maxHp;
    this.energy =
      overrides.energy !== undefined
        ? Math.min(this.maxEnergy, overrides.energy)
        : Math.min(this.maxEnergy, SOUL_BASE_STATS.startingEnergy + (this.permanentBonuses.maxEnergy ?? 0));

    this.skills = ['soul_strike', 'soul_recovery'];
    this.passives = SOUL_PASSIVES.map((p) => ({ ...p }));
    this.statuses = [];
    this.defending = false;

    this.spriteKey = 'player_soul';
    this.idleAnim = 'soul_idle';
    this.defaultFacing = 'right';
    this.spriteScale = 2;
  }

  applyPermanentBonuses(bonuses = {}) {
    const prevMaxHp = this.maxHp;
    const prevMaxEn = this.maxEnergy;
    this.permanentBonuses = {
      hp: bonuses.hp ?? 0,
      atk: bonuses.atk ?? 0,
      def: bonuses.def ?? 0,
      spd: bonuses.spd ?? 0,
      int: bonuses.int ?? 0,
      luk: bonuses.luk ?? 0,
      maxEnergy: bonuses.maxEnergy ?? 0,
      possessionCostReduction: bonuses.possessionCostReduction ?? 0
    };
    const hpDiff = this.maxHp - prevMaxHp;
    if (hpDiff > 0) this.hp = Math.min(this.maxHp, this.hp + hpDiff);
    const enDiff = this.maxEnergy - prevMaxEn;
    if (enDiff > 0) this.energy = Math.min(this.maxEnergy, this.energy + enDiff);
  }

  getDerivedStats() {
    return getSoulDerivedStats(this);
  }

  get maxHp() {
    return getSoulDerivedStats(this).maxHp;
  }

  get atk() {
    return getSoulDerivedStats(this).atk;
  }

  get def() {
    return getSoulDerivedStats(this).def;
  }

  get spd() {
    return getSoulDerivedStats(this).spd;
  }

  get int() {
    return getSoulDerivedStats(this).int;
  }

  get luk() {
    return getSoulDerivedStats(this).luk;
  }

  get maxEnergy() {
    return Math.max(10, this.baseMaxEnergy + (this.permanentBonuses.maxEnergy ?? 0));
  }

  get possessionCostReduction() {
    return this.permanentBonuses.possessionCostReduction ?? 0;
  }

  getNextLevelExp() {
    return getSoulExpForNextLevel(this.level);
  }

  getAllPassives() {
    return [...this.passives];
  }

  allocateStatPoint(statKey) {
    if (!STAT_KEYS.includes(statKey)) {
      return { ok: false, message: `Invalid stat: ${statKey}` };
    }
    if (this.statusPoints <= 0) {
      return { ok: false, message: 'No Status Points available.' };
    }

    this.allocatedPoints[statKey] = (this.allocatedPoints[statKey] ?? 0) + 1;
    this.statusPoints -= 1;

    if (statKey === 'hp') {
      this.hp = Math.min(this.maxHp, this.hp + UPGRADE_PER_POINT.hp);
    }

    return {
      ok: true,
      statKey,
      gain: UPGRADE_PER_POINT[statKey],
      remainingPoints: this.statusPoints,
      derived: this.getDerivedStats()
    };
  }

  isAlive() {
    return this.hp > 0;
  }

  getHpRatio() {
    const max = this.maxHp;
    return max > 0 ? this.hp / max : 0;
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

  spendEnergy(cost) {
    if (this.energy < cost) return false;
    this.energy -= cost;
    return true;
  }

  restoreEnergy(amount) {
    const before = this.energy;
    this.energy = Math.min(this.maxEnergy, this.energy + Math.max(0, Math.floor(amount)));
    return this.energy - before;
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
      level: this.level,
      exp: this.exp,
      statusPoints: this.statusPoints,
      hp: this.hp,
      energy: this.energy,
      baseStats: { ...this.baseStats },
      baseMaxEnergy: this.baseMaxEnergy,
      allocatedPoints: { ...this.allocatedPoints }
    };
  }
}
