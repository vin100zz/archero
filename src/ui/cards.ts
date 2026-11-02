import Phaser from 'phaser';
import { C, CSS, RARITY } from '../config';
import type { SkillDef } from '../data/skills';
import { drawPanel, txt } from './widgets';

const SKILL_RARITY = [RARITY[0], RARITY[1], RARITY[2]];

/** Vertical card showing a skill (icon, name, description). (x, y) is the center. */
export function skillCard(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  skill: { icon: string; name: string; desc: string; rarity: number },
  o: { owned?: number; tag?: string; onPick?: () => void } = {},
): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const rc = SKILL_RARITY[skill.rarity] ?? RARITY[0];
  const g = scene.add.graphics();
  drawPanel(g, -w / 2, -h / 2, w, h, { fill: C.panel, edge: rc.color, lineWidth: 5, radius: 22 });
  g.fillStyle(rc.color, 0.16);
  g.fillRoundedRect(-w / 2 + 10, -h / 2 + 10, w - 20, 132, 16);
  const icon = scene.add.image(0, -h / 2 + 78, skill.icon).setScale(1.25);
  const glow = scene.add.image(0, -h / 2 + 78, 'glow').setTint(rc.color).setAlpha(0.35).setScale(1.3).setBlendMode(Phaser.BlendModes.ADD);
  const name = txt(scene, 0, -h / 2 + 172, skill.name, 27, { wrap: w - 24, lineSpacing: -4 });
  const desc = txt(scene, 0, -h / 2 + 214, skill.desc, 21, { font: 'body', color: CSS.text, wrap: w - 30, origin: [0.5, 0] });
  const rarity = txt(scene, 0, h / 2 - 26, o.tag ?? rc.name, 19, { color: rc.css });
  c.add([g, glow, icon, name, desc, rarity]);
  if (o.owned) {
    const own = txt(scene, w / 2 - 16, -h / 2 + 22, `×${o.owned}`, 22, { color: CSS.flameHi, origin: [1, 0.5] });
    c.add(own);
  }
  c.setSize(w, h);
  if (o.onPick) {
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => c.setScale(0.96));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => {
      c.setScale(1);
      o.onPick!();
    });
  }
  return c;
}

export type { SkillDef };
