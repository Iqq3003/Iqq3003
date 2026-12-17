import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { getAllMonsterDefinitions } from '../data/monsters.js';
import { getSkillById } from '../data/skills.js';
import { ELEMENT_COLORS } from '../data/elements.js';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { createButton, createPanel, THEME } from '../ui/RetroUI.js';

export class CollectionScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CollectionScene' });
  }

  create(data = {}) {
    this.mode = data.mode ?? 'bestiary'; // 'bestiary' | 'run'
    this.returnScene = data.returnScene ?? 'MenuScene';
    this.selectedIndex = 0;

    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x090612, 0.72).setOrigin(0, 0);

    // Header
    createPanel(this, 10, 8, 620, 34);
    const title = this.mode === 'run' ? 'POSSESSED MONSTER FORMS (CURRENT RUN)' : 'MONSTER BESTIARY (PERMANENT)';
    this.add
      .text(22, 25, title, {
        fontFamily: THEME.fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0, 0.5);

    createButton(this, 536, 13, 84, 24, 'BACK', () => {
      this.scene.start(this.returnScene);
    });

    // Left List Panel
    createPanel(this, 10, 50, 210, 300);
    // Right Detail Panel
    createPanel(this, 228, 50, 402, 300);

    this.listContainer = this.add.container(0, 0);
    this.detailContainer = this.add.container(0, 0);

    this.buildEntries();
    this.renderList();
    this.renderDetail();
  }

  buildEntries() {
    if (this.mode === 'run') {
      const run = gameManager.runManager;
      this.entries = [
        {
          kind: 'soul',
          formIndex: -1,
          discovered: true,
          unit: run.soul,
          name: `${run.soul.name} Lv.${run.soul.level}`,
          subtitle: `HP ${run.soul.hp}/${run.soul.maxHp} · EXP ${run.soul.exp}/${run.soul.getNextLevelExp()}`
        },
        ...run.forms.map((form, idx) => ({
          kind: 'form',
          formIndex: idx,
          discovered: true,
          unit: form,
          name: `${form.name} Lv.${form.level}`,
          subtitle: `HP ${form.hp}/${form.maxHp} · EXP ${form.exp}/${form.getNextLevelExp()}`
        }))
      ];
    } else {
      const defs = getAllMonsterDefinitions();
      this.entries = defs.map((def) => {
        const discovered = gameManager.saveManager.isDiscovered(def.id);
        return {
          kind: 'bestiary',
          discovered,
          def,
          name: discovered ? def.name : '??? (Undiscovered)',
          subtitle: discovered ? `${def.element} · ${def.role}` : 'Encounter or possess to unlock'
        };
      });
    }
  }

  renderList() {
    this.listContainer.removeAll(true);

    this.entries.forEach((entry, idx) => {
      const y = 60 + idx * 42;
      const isSelected = idx === this.selectedIndex;
      const isActiveRunForm =
        this.mode === 'run' && entry.formIndex === gameManager.runManager.activeFormIndex;

      const label = `${isActiveRunForm ? '★ ' : ''}${entry.name}\n${entry.subtitle}`;
      const btn = createButton(
        this,
        20,
        y,
        190,
        36,
        label,
        () => {
          this.selectedIndex = idx;
          this.renderList();
          this.renderDetail();
        },
        {
          fontSize: '8px',
          borderColor: isSelected ? 0x5ef2ff : THEME.panelBorder,
          fill: isSelected ? 0x311e52 : THEME.btnBg,
          textColor: entry.discovered ? THEME.textMain : THEME.textMuted
        }
      );
      this.listContainer.add(btn.container);
    });
  }

  renderDetail() {
    this.detailContainer.removeAll(true);
    const entry = this.entries[this.selectedIndex];
    if (!entry) return;

    if (!entry.discovered) {
      const msg = this.add
        .text(
          429,
          190,
          'UNKNOWN SPECIES\n\nEncounter and possess this creature\nin the Cursed Forest to record its lore.',
          {
            fontFamily: THEME.fontFamily,
            fontSize: '11px',
            color: THEME.textMuted,
            align: 'center'
          }
        )
        .setOrigin(0.5);
      this.detailContainer.add(msg);
      return;
    }

    const isUnit = entry.kind === 'soul' || entry.kind === 'form';
    const spriteKey = isUnit ? entry.unit.spriteKey : entry.def.sprite.key;
    const idleAnim = isUnit ? entry.unit.idleAnim : entry.def.sprite.idleAnim;
    const defaultFacing = isUnit
      ? entry.unit.defaultFacing
      : (entry.def.sprite.defaultFacing ?? 'left');
    const name = isUnit ? `${entry.unit.name} (Lv.${entry.unit.level})` : entry.def.name;
    const element = isUnit ? entry.unit.element : entry.def.element;
    const role = isUnit ? entry.unit.role : entry.def.role;
    const desc = isUnit ? entry.unit.description : entry.def.description;
    const skillIds = isUnit ? entry.unit.skills : entry.def.skills;

    const preview = this.add.sprite(280, 108, spriteKey).setScale(2.2);
    preview.setFlipX(resolveSpriteFlipX(defaultFacing, 'player'));
    preview.play(idleAnim);
    this.detailContainer.add(preview);

    const nameText = this.add.text(334, 62, name, {
      fontFamily: THEME.fontFamily,
      fontSize: '14px',
      fontStyle: 'bold',
      color: ELEMENT_COLORS[element] ?? THEME.textCyan
    });

    const roleText = this.add.text(334, 82, `Element: ${element}  |  Role: ${role}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textGold
    });

    let statsLine1 = '';
    let statsLine2 = '';
    if (isUnit) {
      const u = entry.unit;
      statsLine1 = `HP ${u.hp}/${u.maxHp}  ATK ${u.atk}  DEF ${u.def}`;
      statsLine2 = `SPD ${u.spd}  INT ${u.int}  LUK ${u.luk}  |  EXP ${u.exp}/${u.getNextLevelExp()}`;
    } else {
      const s = entry.def.stats;
      statsLine1 = `Base HP ${s.hp}  ATK ${s.atk}  DEF ${s.def}`;
      statsLine2 = `SPD ${s.spd}  INT ${s.int}  LUK ${s.luk}`;
    }

    const statsText = this.add.text(334, 98, `${statsLine1}\n${statsLine2}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textMain,
      lineSpacing: 3
    });

    const descText = this.add.text(242, 144, desc, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textMuted,
      wordWrap: { width: 374 }
    });

    this.detailContainer.add([nameText, roleText, statsText, descText]);

    // Skills
    const skillHeader = this.add.text(242, 180, 'ABILITIES:', {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });
    this.detailContainer.add(skillHeader);

    skillIds.forEach((sid, i) => {
      const sk = getSkillById(sid);
      if (!sk) return;
      const line = this.add.text(
        242,
        196 + i * 24,
        `• ${sk.name} (${sk.energyCost} EN) — ${sk.description}`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          color: THEME.textMain,
          wordWrap: { width: 374 }
        }
      );
      this.detailContainer.add(line);
    });

    // Passives
    const passives = isUnit
      ? entry.unit.getAllPassives()
      : (entry.def.passives ?? []);
    if (passives.length > 0) {
      const pText = this.add.text(
        242,
        270,
        `Passives: ${passives.map((p) => p.name).join(', ')}`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          color: THEME.textGold,
          wordWrap: { width: 374 }
        }
      );
      this.detailContainer.add(pText);
    }

    if (entry.kind === 'bestiary' && entry.def.possession) {
      const poss = entry.def.possession;
      const possText = this.add.text(
        242,
        292,
        `Possession: ${poss.conditionText} | Cost: ${poss.energyCost} EN | Base: ${Math.round(poss.baseChance * 100)}%`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          color: THEME.textCyan
        }
      );
      this.detailContainer.add(possText);
    }

    if (this.mode === 'run') {
      const isCurrent = entry.formIndex === gameManager.runManager.activeFormIndex;
      const btn = createButton(
        this,
        452,
        306,
        160,
        30,
        isCurrent ? 'ACTIVE FORM' : 'SET ACTIVE FORM',
        () => {
          const res = gameManager.runManager.switchForm(entry.formIndex);
          if (res.ok) {
            this.buildEntries();
            this.renderList();
            this.renderDetail();
          }
        },
        {
          disabled: isCurrent,
          borderColor: 0x5ef2ff,
          textColor: THEME.textCyan
        }
      );
      this.detailContainer.add(btn.container);
    }
  }
}
