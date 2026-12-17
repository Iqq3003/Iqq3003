export const SHOP_ITEMS = [
  {
    id: 'forest_herb',
    name: 'Forest Herb',
    category: 'consumable',
    price: 15,
    description: 'Consumable: Restores 22 HP to active form.'
  },
  {
    id: 'soul_shard',
    name: 'Soul Shard',
    category: 'consumable',
    price: 20,
    description: 'Consumable: Restores 35 Soul Energy.'
  },
  {
    id: 'spirit_elixir',
    name: 'Spirit Elixir',
    category: 'consumable',
    price: 38,
    description: 'Consumable: Restores 35 HP & 30 Soul Energy.'
  },
  {
    id: 'soul_talisman',
    name: 'Soul Talisman',
    category: 'possession',
    price: 45,
    description: 'Possession Relic: +10% Possession chance (passive).'
  },
  {
    id: 'fang_charm',
    name: 'Hunter Fang Charm',
    category: 'equipment',
    slot: 'weapon',
    price: 55,
    bonuses: { atk: 2, luk: 1 },
    description: 'Equipment: +2 ATK, +1 LUK permanently while equipped.'
  },
  {
    id: 'ironbark_cloak',
    name: 'Ironbark Cloak',
    category: 'equipment',
    slot: 'armor',
    price: 55,
    bonuses: { def: 2, hp: 8 },
    description: 'Equipment: +2 DEF, +8 Max HP while equipped.'
  }
];

export function getShopItemById(id) {
  return SHOP_ITEMS.find((i) => i.id === id) || null;
}
