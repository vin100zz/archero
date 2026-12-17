import Phaser from 'phaser';
import { C, CSS, H, W, PAINTED } from '../config';
import { sfx, vibrate } from '../audio/sfx';
import { profileLevel, save } from '../state/save';
import { bar, fmt, pill, txt } from './widgets';

// Shared chrome for the menu scenes: top bar with account level and currencies,
// bottom navigation between Équipement, Talents, Accueil, Bestiaire and Options.

export const NAV_H = 132;
export const HEADER_H = 120;

const TABS = [
  { key: 'Equipment', icon: 'nav-lantern', label: 'Équipement' },
  { key: 'Talents', icon: 'nav-star', label: 'Talents' },
  { key: 'Hub', icon: 'nav-flame', label: 'Accueil' },
  { key: 'Bestiary', icon: 'nav-book', label: 'Bestiaire' },
  { key: 'Options', icon: 'nav-gear', label: 'Options' },
];

export function background(scene: Phaser.Scene): void {
  scene.cameras.main.fadeIn(170,18,12,21);
  scene.add.image(W / 2, H / 2, 'bg').setDisplaySize(W, H);
}

export interface Header {
  refresh: () => void;
}

export function header(scene: Phaser.Scene, title?: string): Header {
  const g = scene.add.graphics();
  g.fillStyle(0x0d080f, 0.85);
  g.fillRect(0, 0, W, HEADER_H);
  g.lineStyle(2, C.edge, 1);
  g.lineBetween(0, HEADER_H, W, HEADER_H);

  const badge = scene.add.graphics();
  badge.fillStyle(C.ink, 1);
  badge.fillCircle(58, 62, 36);
  badge.fillStyle(C.flame, 1);
  badge.fillCircle(58, 58, 32);
  if (PAINTED) badge.lineStyle(3, C.flameHi).strokeCircle(58, 58, 32).lineStyle(2, 0x99512c).strokeCircle(58, 58, 28);
  const lvl = txt(scene, 58, 58, '', 30, { color: CSS.ink, stroke: 0 });
  const name = txt(scene, 104, 40, title ?? 'Mèche', 28, { align: 'left' });
  const xp = bar(scene, 106, 66, 200, 16, C.flameHi);
  const gold = pill(scene, W - 270, 60, 'coin', '', 170);
  const shards = pill(scene, W - 92, 60, 'shard', '', 150);

  const refresh = () => {
    const p = profileLevel();
    lvl.setText(String(p.level));
    xp.set(p.cur / p.need, true);
    gold.set(fmt(save.gold));
    shards.set(fmt(save.shards));
    if (!title) name.setText(`Niveau ${p.level}`);
  };
  refresh();
  return { refresh };
}

export function navBar(scene: Phaser.Scene, active: string): void {
  let switching = false;
  const y0 = H - NAV_H;
  const g = scene.add.graphics();
  g.fillStyle(0x0d080f, 0.92);
  g.fillRect(0, y0, W, NAV_H);
  g.lineStyle(2, C.edge, 1);
  g.lineBetween(0, y0, W, y0);
  const w = W / TABS.length;
  TABS.forEach((t, i) => {
    const cx = w * i + w / 2;
    const on = t.key === active;
    const c = scene.add.container(cx, y0 + NAV_H / 2);
    if (on) {
      const hl = scene.add.graphics();
      hl.fillStyle(C.panelHi, 1);
      hl.fillRoundedRect(-w / 2 + 6, -NAV_H / 2 + 8, w - 12, NAV_H - 16, 20);
      hl.fillStyle(C.flame, 1);
      hl.fillRoundedRect(-24, -NAV_H / 2 + 8, 48, 6, 3);
      c.add(hl);
    }
    const ic = scene.add.image(0, -14, t.icon).setScale(t.key === 'Hub' ? 1.05 : 0.9);
    if (PAINTED) ic.setAlpha(on ? 1 : 0.84);
    else ic.setTint(on ? C.flameHi : C.dim);
    const label = txt(scene, 0, 34, t.label, 19, { color: on ? CSS.flameHi : CSS.dim, stroke: 3 });
    c.add([ic, label]);
    c.setSize(w, NAV_H);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => ic.setScale(ic.scale * 0.9));
    c.on('pointerout', () => ic.setScale(t.key === 'Hub' ? 1.05 : 0.9));
    c.on('pointerup', () => {
      ic.setScale(t.key === 'Hub' ? 1.05 : 0.9);
      if (on || switching) return;
      switching = true;
      sfx.click();
      vibrate(9);
      scene.cameras.main.fade(110,18,12,21,true);
      scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,()=>scene.scene.start(t.key));
    });
  });
}

/** A vertically scrollable area between y0 and y1 (drag to scroll). */
export function scrollArea(scene: Phaser.Scene, y0: number, y1: number): { content: Phaser.GameObjects.Container; setHeight: (h: number) => void; dragged: () => boolean } {
  const content = scene.add.container(0, y0);
  const shape = scene.make.graphics({}, false);
  shape.fillStyle(0xffffff);
  shape.fillRect(0, y0, W, y1 - y0);
  content.setMask(shape.createGeometryMask());
  let height = 0;
  let startY = 0;
  let startC = 0;
  let down = false;
  let moved = 0;
  const clamp = (v: number) => Phaser.Math.Clamp(v, Math.min(y0, y1 - height), y0);
  scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
    if (p.y < y0 || p.y > y1) return;
    down = true;
    moved = 0;
    startY = p.y;
    startC = content.y;
  });
  scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
    if (!down) return;
    moved = Math.max(moved, Math.abs(p.y - startY));
    content.y = clamp(startC + p.y - startY);
  });
  scene.input.on('pointerup', () => {
    down = false;
  });
  scene.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
    content.y = clamp(content.y - dy);
  });
  return {
    content,
    setHeight: (h: number) => {
      height = h;
      content.y = clamp(content.y);
    },
    dragged: () => moved > 12,
  };
}
