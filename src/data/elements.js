export const ELEMENTS = {
  SOUL: 'Soul',
  NATURE: 'Nature',
  WATER: 'Water',
  SPIRIT: 'Spirit'
};

// Multiplier table: attackerElement -> defenderElement
const ELEMENT_CHART = {
  Soul: { Soul: 1.0, Nature: 1.0, Water: 1.0, Spirit: 1.15 },
  Nature: { Soul: 1.0, Nature: 0.85, Water: 1.25, Spirit: 0.9 },
  Water: { Soul: 1.0, Nature: 0.8, Water: 0.85, Spirit: 1.15 },
  Spirit: { Soul: 1.1, Nature: 1.2, Water: 0.9, Spirit: 0.85 }
};

export const ELEMENT_COLORS = {
  Soul: '#5ef2ff',
  Nature: '#6be36b',
  Water: '#5aa9ff',
  Spirit: '#c586ff'
};

export function getElementMultiplier(attackerElement, defenderElement) {
  if (!attackerElement || !defenderElement) return 1.0;
  return ELEMENT_CHART[attackerElement]?.[defenderElement] ?? 1.0;
}
