import { Monster } from './Monster.js';
import { getSkillById } from '../data/skills.js';

export class Enemy extends Monster {
  constructor(definition, options = {}) {
    super(definition, { ...options, isPlayerSide: false });
    this.isElite = Boolean(options.isElite);
    this.isStoryBoss = Boolean(options.isStoryBoss ?? definition.isStoryBoss);
    this.roleTag = options.roleTag ?? (this.isBoss ? 'Boss' : this.isElite ? 'Elite' : 'Basic');
    this.turnCount = 0;
    this.lastPhase = 1;
    this.healsUsed = 0;
    if (this.isElite && !this.isBoss && !this.name.startsWith('Cursed ')) {
      this.name = `Cursed ${this.name}`;
    }
  }

  /**
   * Story Boss (Fatehowl) cannot be accidentally killed before possession —
   * clamps at 1 HP staggered so the player must execute POSSESS to claim his body.
   */
  takeDamage(amount) {
    const dmg = Math.max(0, Math.floor(amount));
    if (this.isStoryBoss) {
      const nextHp = Math.max(1, this.hp - dmg);
      const dealt = this.hp - nextHp;
      this.hp = nextHp;
      return dealt;
    }
    this.hp = Math.max(0, this.hp - dmg);
    return dmg;
  }

  getBossPhase() {
    if (!this.isBoss) return 1;
    const ratio = this.getHpRatio();
    if (ratio <= 0.3) return 3;
    if (ratio <= 0.65) return 2;
    return 1;
  }

  getBossPhaseName(phase = this.getBossPhase()) {
    if (this.id === 'fatehowl') {
      if (phase === 3) return 'Cornered Fang';
      if (phase === 2) return 'Lunar Instinct';
      return "Adventurer's Stance";
    }
    if (phase === 3) return 'Desperate Eclipse';
    if (phase === 2) return 'Cursed Frenzy';
    return 'Stalking Hunter';
  }

  chooseAction(rng = Math.random) {
    this.turnCount += 1;
    const hpRatio = this.getHpRatio();

    if (this.isBoss) {
      const phase = this.getBossPhase();
      let phaseTransition = null;
      if (phase > this.lastPhase) {
        this.lastPhase = phase;
        phaseTransition = `${this.name} enters Phase ${phase}: ${this.getBossPhaseName(phase)}!`;
      }

      // Dedicated Werewolf Adventurer (Fatehowl) tactical pattern: attack, defend, counter, unique skills
      if (this.id === 'fatehowl') {
        if (phase === 1) {
          const step = (this.turnCount - 1) % 3;
          if (step === 0) return { type: 'skill', skillId: 'howling_claw', phaseTransition };
          if (step === 1) return { type: 'skill', skillId: 'counter', phaseTransition };
          return { type: 'attack', phaseTransition };
        }
        if (phase === 2) {
          const step = (this.turnCount - 1) % 3;
          if (step === 0) return { type: 'skill', skillId: 'lunar_rush', phaseTransition };
          if (step === 1) return { type: 'skill', skillId: 'howling_claw', phaseTransition };
          return { type: 'defend', phaseTransition };
        }
        const step = (this.turnCount - 1) % 2;
        if (step === 0) return { type: 'skill', skillId: 'howling_claw', phaseTransition };
        return { type: 'attack', phaseTransition };
      }

      // Alpha Direwolf multi-phase pattern
      if (phase === 1) {
        const step = (this.turnCount - 1) % 3;
        if (step === 0) return { type: 'skill', skillId: 'bite', phaseTransition };
        if (step === 1) return { type: 'skill', skillId: 'quick_dash', phaseTransition };
        return { type: 'attack', phaseTransition };
      }

      if (phase === 2) {
        const step = (this.turnCount - 1) % 3;
        if (step === 0) return { type: 'skill', skillId: 'dread_howl', phaseTransition };
        if (step === 1) return { type: 'skill', skillId: 'quick_dash', phaseTransition };
        return { type: 'defend', phaseTransition };
      }

      const step = (this.turnCount - 1) % 2;
      if (step === 0) return { type: 'skill', skillId: 'dread_howl', phaseTransition };
      return { type: 'attack', phaseTransition };
    }

    // Healing monsters (e.g., Slime) heal at most twice per battle so fights never stall endlessly
    const healSkillId = this.skills.find((id) => getSkillById(id)?.type === 'heal');
    if (healSkillId && hpRatio <= 0.5 && this.healsUsed < 2 && rng() < 0.55) {
      this.healsUsed += 1;
      return { type: 'skill', skillId: healSkillId };
    }

    // Defensive buff skill (e.g., Skeleton Counter)
    const buffSkillId = this.skills.find((id) => getSkillById(id)?.type === 'buff');
    if (buffSkillId && !this.hasStatus('counter_stance') && rng() < 0.35) {
      return { type: 'skill', skillId: buffSkillId };
    }

    // Offensive skills (slightly lower frequency for basic Floor 1 enemies so combat feels fair)
    const attackSkills = this.skills.filter((id) => getSkillById(id)?.type === 'attack');
    const skillChance = this.isElite ? 0.6 : this.roleTag === 'Weak' ? 0.25 : 0.45;
    if (attackSkills.length > 0 && rng() < skillChance) {
      const chosen = attackSkills[Math.floor(rng() * attackSkills.length)];
      return { type: 'skill', skillId: chosen };
    }

    // Occasional defend for defensive enemies when weakened
    if (this.roleTag === 'Defensive' && hpRatio < 0.35 && rng() < 0.2) {
      return { type: 'defend' };
    }

    return { type: 'attack' };
  }
}
