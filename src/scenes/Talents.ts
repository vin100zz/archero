import Phaser from 'phaser';
import { C, CSS, H, W } from '../config';
import { sfx } from '../audio/sfx';
import { TALENTS, type TalentDef } from '../data/talents';
import { persist, save } from '../state/save';
import { background, header, HEADER_H, navBar, NAV_H, scrollArea, type Header } from '../ui/meta';
import { button, drawPanel, fmt, txt } from '../ui/widgets';

/** Permanent upgrades bought with gold. */
export class TalentsScene extends Phaser.Scene {
  private head!: Header;
  private scroll!: ReturnType<typeof scrollArea>;

  constructor() {
    super('Talents');
  }

  create(): void {
    background(this);
    this.scroll = scrollArea(this, HEADER_H + 4, H - NAV_H - 4);
    this.head = header(this, 'Talents');
    navBar(this, 'Talents');
    this.refresh();
  }

  private refresh(): void {
    this.head.refresh();
    const c = this.scroll.content;
    c.removeAll(true);
    c.add(txt(this, W / 2, 46, 'Des bonus permanents pour chaque partie', 24, { font: 'body', color: CSS.dim }));
    const rowH = 124;
    TALENTS.forEach((t, i) => this.row(t, 90 + i * rowH, rowH - 14));
    this.scroll.setHeight(90 + TALENTS.length * rowH + 20);
  }

  private row(t: TalentDef, y: number, h: number): void {
    const c = this.scroll.content;
    const lvl = save.talents[t.id] ?? 0;
    const maxed = lvl >= t.max;
    const cost = maxed ? 0 : t.cost(lvl);
    const g = this.add.graphics();
    drawPanel(g, 30, y, W - 60, h, { radius: 20, edge: maxed ? C.flame : C.edge });
    c.add(g);
    c.add(this.add.image(92, y + h / 2, t.icon).setScale(0.95));
    c.add(txt(this, 150, y + 30, t.name, 30, { align: 'left' }));
    c.add(txt(this, 150, y + 70, t.desc(Math.max(1, lvl)), 21, { font: 'body', color: lvl ? CSS.text : CSS.dim, align: 'left', wrap: 290 }));
    // pips
    const pipW = Math.min(18, 200 / t.max);
    for (let i = 0; i < t.max; i++) {
      const pip = this.add.graphics();
      pip.fillStyle(i < lvl ? C.flame : 0x3a2d42, 1);
      pip.fillRoundedRect(150 + i * (pipW + 4), y + h - 22, pipW, 8, 3);
      c.add(pip);
    }
    const b = button(this, W - 130, y + h / 2, 170, 80, maxed ? 'Max.' : fmt(cost), () => {
      if (this.scroll.dragged()) return;
      if (save.gold < cost || maxed) {
        sfx.deny();
        return;
      }
      save.gold -= cost;
      save.talents[t.id] = lvl + 1;
      persist();
      sfx.upgrade();
      this.refresh();
    }, { color: maxed ? C.panelHi : C.coin, icon: maxed ? undefined : 'coin', iconScale: 0.65, size: 28, disabled: maxed || save.gold < cost });
    c.add(b);
  }
}
