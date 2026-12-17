export const ITEMS = {
  forest_herb: {
    id: 'forest_herb',
    name: 'Forest Herb',
    description: 'Restores 22 HP to your active form.',
    type: 'heal_hp',
    amount: 22
  },
  soul_shard: {
    id: 'soul_shard',
    name: 'Soul Shard',
    description: 'Restores 35 Soul Energy.',
    type: 'restore_energy',
    amount: 35
  },
  spirit_elixir: {
    id: 'spirit_elixir',
    name: 'Spirit Elixir',
    description: 'Restores 35 HP and 30 Soul Energy.',
    type: 'heal_both',
    hpAmount: 35,
    energyAmount: 30
  }
};

export function getItemById(itemId) {
  return ITEMS[itemId] || null;
}
