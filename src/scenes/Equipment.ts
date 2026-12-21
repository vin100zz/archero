import Phaser from 'phaser';
import { C, CSS, H, RARITY, W } from '../config';
import { sfx } from '../audio/sfx';
import { ITEMS, LEGEND, MAX_LEVEL, SLOT_NAME, SLOTS, itemLines, type ItemInstance, type Slot } from '../data/items';
import { computeStats, equipmentSets, powerScore } from '../game/stats';
import { canUnequip, equip, fuse, fusionPartners, sell, sellValue, slotOf, sortedItems, unequip, upgrade, upgradeState } from '../state/inventory';
import { isEquipped, itemByUid, save } from '../state/save';
import { background, header, navBar, NAV_H, scrollArea, type Header } from '../ui/meta';
import { button, dim, drawPanel, fmt, itemFrame, txt } from '../ui/widgets';

const SLOT_POS: Record<Slot, { x: number; y: number }> = {
  weapon: { x: 116, y: 250 },
  armor: { x: 116, y: 450 },
  ring: { x: W - 116, y: 250 },
  pet: { x: W - 116, y: 450 },
};

const GRID_Y0 = 700;

export class EquipmentScene extends Phaser.Scene {
  private head!: Header;
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private scroll!: ReturnType<typeof scrollArea>;
  private modal: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Equipment');
  }

  create(): void {
    this.modal = null;
    this.dynamic = [];
    background(this);
    const glow = this.add.image(W / 2, 360, 'glow').setTint(C.flame).setScale(3.5).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.5, yoyo: true, repeat: -1, duration: 900 });
    this.add.image(W / 2, 360, 'hero-big').setScale(1.05);
    this.scroll = scrollArea(this, GRID_Y0, H - NAV_H - 6);
    this.head = header(this, 'Équipement');
    navBar(this, 'Equipment');
    this.refresh();
  }

  private refresh(): void {
    for (const o of this.dynamic) o.destroy();
    this.dynamic = [];
    this.scroll.content.removeAll(true);
    this.head.refresh();

    for (const slot of SLOTS) {
      const p = SLOT_POS[slot];
      const it = itemByUid(save.equipped[slot]);
      const f = itemFrame(this, p.x, p.y, 130, it ? ITEMS[it.base].icon : null, it?.rarity ?? 0, { level: it?.level });
      if (!it) f.add(txt(this, 0, 0, '+', 54, { color: '#4E3E58', stroke: 0 }));
      const label = txt(this, p.x, p.y + 88, SLOT_NAME[slot], 22, { color: CSS.dim });
      this.dynamic.push(f, label);
      if (it) {
        f.setInteractive({ useHandCursor: true }).on('pointerup', () => this.openDetail(it));
      }
    }

    const st = computeStats();
    const line = `Attaque ${Math.round(st.atk)}   ·   Vie ${Math.round(st.maxHp)}   ·   Puissance ${fmt(powerScore(st))}`;
    this.dynamic.push(txt(this, W / 2, 590, line, 25, { color: CSS.wax }));

    const active = equipmentSets().find(set => set.count >= 2);
    if (active) this.dynamic.push(txt(this, W / 2, 524,
      `${active.name} · ${active.count}/${active.pieces.length}`, 23, {color: CSS.flameHi}));

    const items = sortedItems();
    this.dynamic.push(txt(this, 40, 650, `Sac (${items.length})`, 30, { align: 'left' }));
    const fusable = items.filter((i) => fusionPartners(i).length).length;
    if (fusable) this.dynamic.push(txt(this, W - 40, 650, 'Fusion possible !', 22, { color: CSS.flameHi, align: 'right' }));

    const size = 116;
    const gap = 18;
    const cols = 5;
    const x0 = (W - (cols * size + (cols - 1) * gap)) / 2 + size / 2;
    items.forEach((it, i) => {
      const x = x0 + (i % cols) * (size + gap);
      const y = 16 + size / 2 + Math.floor(i / cols) * (size + gap + 8);
      const f = itemFrame(this, x, y, size, ITEMS[it.base].icon, it.rarity, { level: it.level, equipped: isEquipped(it.uid) });
      if (fusionPartners(it).length) {
        const dot = this.add.graphics();
        dot.fillStyle(C.flameHi, 1);
        dot.fillCircle(size / 2 - 10, -size / 2 + 10, 9);
        dot.lineStyle(3, C.ink, 1);
        dot.strokeCircle(size / 2 - 10, -size / 2 + 10, 9);
        f.add(dot);
      }
      f.setInteractive({ useHandCursor: true });
      f.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (this.scroll.dragged() || p.y < GRID_Y0 || this.modal) return;
        this.openDetail(it);
      });
      this.scroll.content.add(f);
    });
    if (!items.length) this.scroll.content.add(txt(this, W / 2, 80, 'Ton sac est vide.', 26, { font: 'body', color: CSS.dim }));
    this.scroll.setHeight(Math.ceil(items.length / cols) * (size + gap + 8) + 40);
  }

  private openDetail(it: ItemInstance): void {
    this.closeDetail();
    sfx.click();
    const base = ITEMS[it.base];
    const rc = RARITY[it.rarity];
    const m = this.add.container(0, 0).setDepth(100);
    this.modal = m;
    const shade = dim(this, 0.75);
    shade.on('pointerup', () => this.closeDetail());
    m.add(shade);

    const pw = 620;
    const ph = 960;
    const px = (W - pw) / 2;
    const py = (H - NAV_H - ph) / 2 + 20;
    const g = this.add.graphics();
    drawPanel(g, px, py, pw, ph, { edge: rc.color, lineWidth: 5, radius: 28 });
    g.setInteractive(new Phaser.Geom.Rectangle(px, py, pw, ph), Phaser.Geom.Rectangle.Contains);
    m.add(g);
    m.add(txt(this, W / 2, py + ph + 40, 'Touche en dehors pour fermer', 20, { font: 'body', color: CSS.dim }));

    m.add(itemFrame(this, W / 2, py + 120, 160, base.icon, it.rarity));
    m.add(txt(this, W / 2, py + 240, base.name, 40, { color: rc.css }));
    m.add(txt(this, W / 2, py + 284, `${SLOT_NAME[slotOf(it)]} · ${rc.name} · Niveau ${it.level} / ${MAX_LEVEL[it.rarity]}`, 23, { color: CSS.dim }));

    const lines = itemLines(it);
    const next = it.level < MAX_LEVEL[it.rarity] ? itemLines({ ...it, level: it.level + 1 }) : null;
    lines.forEach((l, i) => {
      const y = py + 340 + i * 40;
      m.add(txt(this, W / 2 - (next ? 70 : 0), y, l, 28, { color: CSS.wax }));
      if (next && next[i] !== l) m.add(txt(this, W / 2 + 150, y, `→ ${next[i].replace(/^[^\d+−-]+/, '')}`, 24, { color: '#7FA36A' }));
    });
    m.add(txt(this, W / 2, py + 360 + lines.length * 40, base.desc, 22, { font: 'body', color: CSS.text, wrap: pw - 80, origin: [0.5, 0] }));

    if (it.rarity === 3) m.add(txt(this,W/2,py+494,LEGEND[base.slot],21,{color:CSS.flameHi,wrap:550}));
    const set = equipmentSets().find(s => s.pieces.includes(it.base));
    if (set) {
      m.add(txt(this,W/2,py+546,`${set.name} · ${set.count}/${set.pieces.length} équipés`,26,{color:CSS.flameHi}));
      m.add(txt(this,W/2,py+581,set.pieces.map(id=>ITEMS[id].name).join(' · '),19,{color:CSS.text,wrap:580}));
      m.add(txt(this,W/2,py+623,`2 pièces · ${set.pair}     ${set.pieces.length} pièces · ${set.full}`,21,{color:CSS.heal,wrap:570}));
    }
    const equipped = isEquipped(it.uid);
    const bw = 270;
    const by1 = py + ph - 250;
    const by2 = py + ph - 120;
    if (equipped) {
      m.add(
        button(this, W / 2 - 145, by1, bw, 96, 'Retirer', () => {
          unequip(it);
          this.after();
        }, { color: C.panelHi, disabled: !canUnequip(it) }),
      );
    } else {
      m.add(
        button(this, W / 2 - 145, by1, bw, 96, 'Équiper', () => {
          equip(it);
          sfx.upgrade();
          this.after();
        }, { color: C.moss }),
      );
    }
    const up = upgradeState(it);
    m.add(
      button(this, W / 2 + 145, by1, bw, 96, it.level >= MAX_LEVEL[it.rarity] ? 'Niveau max.' : 'Améliorer', () => {
        if (!upgrade(it)) {
          sfx.deny();
          return;
        }
        sfx.upgrade();
        this.after(it);
      }, { sub: it.level >= MAX_LEVEL[it.rarity] ? undefined : `${fmt(up.gold)}  ·  ${up.shards} éclat${up.shards > 1 ? 's' : ''}`, subIcon: 'coin', disabled: !up.ok, size: 30 }),
    );
    const partners = fusionPartners(it);
    if (partners.length) {
      m.add(
        button(this, W / 2 - 145, by2, bw, 96, 'Fusionner', () => {
          if (fuse(it)) {
            sfx.level();
            this.after(it);
          }
        }, { color: C.soot, sub: `3 → ${RARITY[it.rarity + 1].name}`, size: 30 }),
      );
    } else {
      m.add(txt(this, W / 2 - 145, by2, it.rarity < 3 ? '3 identiques\n= fusion' : 'Rareté max.', 20, { font: 'body', color: CSS.dim }));
    }
    let confirm = false;
    const sb = button(this, W / 2 + 145, by2, bw, 96, 'Vendre', () => {
      if (!confirm) {
        confirm = true;
        sb.setLabel('Confirmer');
        return;
      }
      const v = sell(it);
      if (v) {
        sfx.coin();
        this.after();
      }
    }, { color: C.ember, sub: `+${fmt(sellValue(it))}`, subIcon: 'coin', disabled: equipped, size: 30 });
    m.add(sb);

    m.setAlpha(0);
    this.tweens.add({ targets: m, alpha: 1, duration: 140 });
  }

  /** Rebuilds after an action; reopens the detail of `keep` if given. */
  private after(keep?: ItemInstance): void {
    this.closeDetail();
    this.refresh();
    if (keep && save.items.includes(keep)) this.openDetail(keep);
  }

  private closeDetail(): void {
    this.modal?.destroy();
    this.modal = null;
  }
}
