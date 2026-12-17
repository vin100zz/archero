import Phaser from 'phaser';
import { C, CSS, H, W, PAINTED } from '../config';
import { sfx } from '../audio/sfx';
import { CHAPTERS } from '../data/chapters';
import { ENEMIES, type EnemyDef } from '../data/enemies';
import { save } from '../state/save';
import { background, header, HEADER_H, navBar, NAV_H, scrollArea } from '../ui/meta';
import { dim, drawPanel, txt } from '../ui/widgets';

const RANK_LABEL = { mini: 'Mini-boss', boss: 'Boss' } as const;

/** Every creature met so far. */
export class BestiaryScene extends Phaser.Scene {
  private scroll!: ReturnType<typeof scrollArea>;
  private modal: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Bestiary');
  }

  create(): void {
    this.modal = null;
    background(this);
    this.scroll = scrollArea(this, HEADER_H + 4, H - NAV_H - 4);
    header(this, 'Bestiaire');
    navBar(this, 'Bestiary');

    const list = Object.values(ENEMIES).filter((e) => !e.hidden);
    const seen = list.filter((e) => save.seen[e.id]).length;
    const c = this.scroll.content;
    const heading = PAINTED ? `Créatures de la Suie  ·  ${seen} / ${list.length}` : `${seen} / ${list.length} créatures rencontrées`;
    c.add(txt(this, W / 2, 40, heading, PAINTED ? 40 : 26, { font: PAINTED ? 'title' : 'body', color: PAINTED ? CSS.flameHi : CSS.dim }));
    const cols = 3;
    const cw = 204;
    const chh = PAINTED ? 218 : 250;
    const gap = 16;
    const x0 = (W - (cols * cw + (cols - 1) * gap)) / 2;
    list.forEach((e, i) => {
      const x = x0 + (i % cols) * (cw + gap);
      const y = 84 + Math.floor(i / cols) * (chh + gap);
      const known = !!save.seen[e.id];
      const card = this.add.container(x + cw / 2, y + chh / 2);
      const g = this.add.graphics();
      drawPanel(g, -cw / 2, -chh / 2, cw, chh, { radius: 20, edge: e.rank === 'boss' ? C.ember : e.rank === 'mini' ? C.soot : C.edge });
      const img = this.add.image(0, -24, PAINTED ? 'portrait-' + e.tex : e.tex);
      img.setScale((PAINTED ? 136 : 150) / Math.max(img.width, img.height) * (e.scale ?? 1));
      if (!known) img.setTintFill(0x0d080f).setAlpha(0.8);
      const name = txt(this, 0, chh / 2 - (PAINTED && !e.rank ? 34 : 52), known ? e.name : '???', PAINTED ? 21 : 24, { color: known ? CSS.wax : CSS.dim, wrap: cw - 12 });
      const rank = e.rank ? txt(this, 0, chh / 2 - 22, RANK_LABEL[e.rank], 18, { color: e.rank === 'boss' ? CSS.ember : CSS.soot }) : null;
      card.add(g);
      if (PAINTED) {
        const tint = e.rank === 'boss' ? C.ember : e.rank ? C.soot : C.flame;
        card.add(this.add.image(0, -24, 'glow').setTint(tint).setScale(1.6).setAlpha(0.26));
      }
      card.add([img, name]);
      if (rank) card.add(rank);
      card.setSize(cw, chh);
      if (known) {
        card.setInteractive({ useHandCursor: true });
        card.on('pointerup', (p: Phaser.Input.Pointer) => {
          if (this.scroll.dragged() || p.y < HEADER_H || this.modal) return;
          this.detail(e);
        });
      }
      c.add(card);
    });
    this.scroll.setHeight(84 + Math.ceil(list.length / cols) * (chh + gap) + 20);
  }

  private detail(e: EnemyDef): void {
    sfx.click();
    const m = this.add.container(0, 0).setDepth(100);
    this.modal = m;
    const shade = dim(this, 0.78);
    shade.on('pointerup', () => {
      m.destroy();
      this.modal = null;
    });
    m.add(shade);
    const pw = 600;
    const ph = 640;
    const py = (H - ph) / 2 - 40;
    const g = this.add.graphics();
    drawPanel(g, (W - pw) / 2, py, pw, ph, { radius: 28 });
    m.add(g);
    const img = this.add.image(W / 2, py + 170, PAINTED ? 'portrait-' + e.tex : e.tex);
    img.setScale(Math.min(230 / img.width, 230 / img.height) * (e.scale ?? 1));
    m.add(img);
    m.add(txt(this, W / 2, py + 330, e.name, 44, { font: e.rank ? 'title' : 'game' }));
    const where = CHAPTERS.filter((ch) => ch.enemies.includes(e.id) || ch.mini === e.id || ch.boss === e.id).map((ch) => ch.name);
    m.add(txt(this, W / 2, py + 380, where.length ? where.join(' · ') : '', 22, { color: CSS.dim }));
    m.add(txt(this, W / 2, py + 420, e.desc, 25, { font: 'body', color: CSS.text, wrap: pw - 80, origin: [0.5, 0] }));
    m.add(txt(this, W / 2, py + ph - 50, `Vie de base ${e.hp}  ·  Dégâts ${e.dmg}`, 22, { color: CSS.dim }));
    m.add(txt(this, W / 2, py + ph + 40, 'Touche pour fermer', 20, { font: 'body', color: CSS.dim }));
    m.setAlpha(0);
    this.tweens.add({ targets: m, alpha: 1, duration: 140 });
  }
}
