export class TurnSystem {
  constructor() {
    this.queue = [];
  }

  /**
   * Builds a fresh round turn order sorted by Speed descending.
   * Ties favor the player side, then earlier order.
   */
  buildRound(playerUnit, enemies) {
    const combatants = [];
    if (playerUnit && playerUnit.isAlive()) {
      combatants.push({ side: 'player', unit: playerUnit });
    }
    for (const enemy of enemies) {
      if (enemy && enemy.isAlive()) {
        combatants.push({ side: 'enemy', unit: enemy });
      }
    }

    combatants.sort((a, b) => {
      const spdA = typeof a.unit.getEffectiveSpd === 'function' ? a.unit.getEffectiveSpd() : a.unit.spd;
      const spdB = typeof b.unit.getEffectiveSpd === 'function' ? b.unit.getEffectiveSpd() : b.unit.spd;
      if (spdB !== spdA) {
        return spdB - spdA;
      }
      if (a.side !== b.side) {
        return a.side === 'player' ? -1 : 1;
      }
      return 0;
    });

    this.queue = combatants;
    return this.queue;
  }

  /**
   * Replaces the active player reference in the queue when transforming forms mid-battle.
   */
  updatePlayerUnit(newPlayerUnit) {
    for (const entry of this.queue) {
      if (entry.side === 'player') {
        entry.unit = newPlayerUnit;
      }
    }
  }

  /**
   * Pops the next living combatant from the queue.
   */
  nextTurn() {
    while (this.queue.length > 0) {
      const next = this.queue.shift();
      if (next.unit && next.unit.isAlive()) {
        return next;
      }
    }
    return null;
  }

  /**
   * Returns upcoming living combatants for HUD turn order display.
   */
  getUpcoming(activeEntry = null) {
    const list = [];
    if (activeEntry && activeEntry.unit && activeEntry.unit.isAlive()) {
      list.push(activeEntry);
    }
    for (const entry of this.queue) {
      if (entry.unit && entry.unit.isAlive()) {
        list.push(entry);
      }
    }
    return list;
  }
}
