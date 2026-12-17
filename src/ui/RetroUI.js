import { soundFX } from '../utils/SoundFX.js';

export const THEME = {
  bgDark: 0x0d0818,
  panelBg: 0x160f28,
  panelBorder: 0x4b3078,
  panelHighlight: 0x5ef2ff,
  btnBg: 0x22163b,
  btnHover: 0x332159,
  btnDisabled: 0x140e21,
  danger: 0xe83b52,
  hpGreen: 0x4fd17b,
  hpWarn: 0xf0b44c,
  energyCyan: 0x4de6f5,
  textMain: '#e8e4f5',
  textMuted: '#998eb5',
  textCyan: '#5ef2ff',
  textRed: '#ff5c77',
  textGold: '#ffd257',
  fontFamily: '"Courier New", Courier, monospace'
};

export function createPanel(scene, x, y, width, height, options = {}) {
  const container = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, width, height, options.fill ?? THEME.panelBg, options.alpha ?? 0.94);
  bg.setOrigin(0, 0);
  bg.setStrokeStyle(options.borderWidth ?? 2, options.borderColor ?? THEME.panelBorder, 1);
  container.add(bg);
  return { container, bg };
}

export function createButton(scene, x, y, width, height, label, onClick, options = {}) {
  const disabled = Boolean(options.disabled);
  const fill = disabled ? THEME.btnDisabled : (options.fill ?? THEME.btnBg);
  const hoverFill = options.hoverFill ?? THEME.btnHover;
  const border = disabled ? 0x2b2042 : (options.borderColor ?? THEME.panelBorder);

  const container = scene.add.container(x, y);
  const rect = scene.add.rectangle(0, 0, width, height, fill, 1).setOrigin(0, 0);
  rect.setStrokeStyle(1, border, 1);

  const text = scene.add
    .text(width / 2, height / 2, label, {
      fontFamily: THEME.fontFamily,
      fontSize: options.fontSize ?? '11px',
      fontStyle: 'bold',
      color: disabled ? '#5d5473' : (options.textColor ?? THEME.textMain)
    })
    .setOrigin(0.5);

  container.add([rect, text]);

  if (!disabled) {
    rect.setInteractive({ useHandCursor: true });
    rect.on('pointerover', () => {
      rect.setFillStyle(hoverFill, 1);
      rect.setStrokeStyle(1, options.hoverBorder ?? THEME.panelHighlight, 1);
    });
    rect.on('pointerout', () => {
      rect.setFillStyle(fill, 1);
      rect.setStrokeStyle(1, border, 1);
    });
    rect.on('pointerdown', () => {
      soundFX.click();
      onClick?.();
    });
  }

  return { container, rect, text };
}

export function createBar(scene, x, y, width, height, color, bgColor = 0x0b0714) {
  const container = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, width, height, bgColor, 1).setOrigin(0, 0);
  bg.setStrokeStyle(1, 0x3b2a5c, 1);
  const fill = scene.add.rectangle(1, 1, Math.max(0, width - 2), Math.max(0, height - 2), color, 1).setOrigin(0, 0);
  container.add([bg, fill]);

  return {
    container,
    setRatio(ratio, overrideColor = null) {
      const clamped = Math.max(0, Math.min(1, ratio));
      fill.width = Math.round((width - 2) * clamped);
      if (overrideColor !== null) {
        fill.setFillStyle(overrideColor, 1);
      }
    }
  };
}
