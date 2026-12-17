import Phaser from 'phaser';
import { C, CSS, RARITY, PAINTED } from '../config';
import type { SkillDef } from '../data/skills';
import { drawPanel, txt } from './widgets';
import { vibrate } from '../audio/sfx';

const SKILL_RARITY = [RARITY[0], RARITY[1], RARITY[2]];

/** Vertical card showing a skill (icon, name, description). (x, y) is the center. */
export function skillCard(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  skill: { icon: string; name: string; desc: string; penalty?: string; rarity: number },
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
  const description = skill.penalty ? skill.desc + ' ' + skill.penalty : skill.desc;
  const desc = txt(scene, 0, -h / 2 + 214, description, 21, { font: 'body', color: CSS.text, wrap: w - 30, origin: [0.5, 0] });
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

/** Wide level-up choice. Require a press on this row before accepting release. */
export function skillRow(scene: Phaser.Scene, x: number, y: number, skill: SkillDef, owned: number, onPick: () => void) {
  const row = scene.add.container(x, y);
  const rc = RARITY[skill.rarity];
  const g = scene.add.graphics();
  if (PAINTED) {
    row.add(scene.add.image(0, 0, 'brass', 'card').setDisplaySize(660, 182));
    g.lineStyle(2, 0xf3b772, 0.65).lineBetween(-172, -66, -172, 66);
    g.fillStyle(rc.color, 0.09).fillRoundedRect(-308, -66, 126, 132, 12);
  } else {
    drawPanel(g, -326, -89, 652, 178, { edge: rc.color, radius: 24 });
    g.fillStyle(rc.color, 0.12).fillRoundedRect(-312, -75, 136, 150, 16);
  }
  const label = owned ? `${rc.name} ×${owned}` : rc.name;
  row.add([
    g,
    scene.add.image(-244, -15, skill.icon).setScale(1.25),
    txt(scene, -244, 51, label, 21, { color: rc.css }),
    txt(scene, -150, -46, skill.name, 34, { align: 'left' }),
    txt(scene, -150, skill.penalty ? 0 : 20, skill.desc, 26, { align: 'left', font: 'body', color: CSS.text, wrap: 448 }),
  ]);
  if (skill.penalty) {
    row.add(txt(scene, -150, 37, skill.penalty, 26, { align: 'left', font: 'body', color: '#ff9582' }));
  }
  let pressed = false;
  row.setSize(652, 178).setInteractive({ useHandCursor: true });
  row.on('pointerdown', () => {
    pressed = true;
    row.setScale(0.98);
  });
  row.on('pointerout', () => {
    pressed = false;
    row.setScale(1);
  });
  row.on('pointerup', () => {
    if (!pressed) return;
    pressed = false;
    row.setScale(1);
    vibrate(14);
    onPick();
  });
  return row;
}

export type { SkillDef };
