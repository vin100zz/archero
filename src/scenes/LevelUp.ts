import Phaser from 'phaser';
import { C, CSS, H, W, PAINTED } from '../config';
import { sfx } from '../audio/sfx';
import { completes, SKILL_BY_ID, type SkillDef } from '../data/skills';
import { session } from '../game/run';
import { skillRow } from '../ui/cards';
import { button, dim, txt } from '../ui/widgets';
import type { RunScene } from './Run';

/** Pick one of three skills. Chains while levels are pending. */
export class LevelUpScene extends Phaser.Scene {
  private layer!: Phaser.GameObjects.Container;
  private free = false; // "Bon départ": doesn't consume a level
  private busy = false;

  constructor() {
    super('LevelUp');
  }

  create(data: { title?: string }): void {
    this.free = !!data.title;
    dim(this, 0.92);
    const rays = this.add.image(W / 2, 330, 'glow').setTint(C.flame).setScale(5).setAlpha(0.25).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: rays, alpha: 0.4, scale: 5.6, yoyo: true, repeat: -1, duration: 1200 });
    this.layer = this.add.container(0, 0);
    sfx.level();
    this.show(data.title);
  }

  private show(title?: string): void {
    const run = session.run!;
    const rs = this.scene.get('Run') as RunScene;
    this.layer.removeAll(true);
    this.busy = false;
    const head = txt(this, W / 2, 114, title ?? `Niveau ${run.level - run.pendingLevels + 1} !`, 76, { font: 'title', color: CSS.flameHi });
    const sub = txt(this, W / 2, 202, 'Choisis un don', 30, { color: CSS.wax });
    if (PAINTED) this.layer.add(this.add.image(W / 2, 114, 'brass', 'meter').setDisplaySize(488, 112));
    this.layer.add([head, sub]);
    head.setScale(0.5).setAlpha(0);
    this.tweens.add({ targets: head, scale: 1, alpha: 1, duration: 320, ease: 'Back.Out' });

    const picks = rs.rollSkills(3);
    picks.forEach((s, i) => {
      const y = 346 + i * 198;
      const row = skillRow(this, W / 2, y, s, run.skills[s.id] ?? 0, () => this.pick(s, row));
      this.layer.add(row);
      const combo = completes(run,s.id);
      if (combo) row.add(txt(this,0,87,'✦ '+combo.name,23,{color:CSS.flameHi}));
      row.setAlpha(0).setY(y + 24);
      this.tweens.add({ targets: row, alpha: 1, y, delay: i * 60, duration: 200, ease: 'Cubic.Out' });
    });

    if (run.rerolls > 0) {
      const rb = button(this, W / 2, 960, 330, 86, `Relancer (${run.rerolls})`, () => {
        if (this.busy) return;
        run.rerolls--;
        this.show(title);
      }, { color: C.panelHi, icon: 'reroll', size: 32 });
      this.layer.add(rb);
    }

    // skills already owned, as a reminder
    const owned = run.order.filter((id, i, a) => a.indexOf(id) === i);
    if (owned.length) {
      const y = H - 170;
      this.layer.add(txt(this, W / 2, y - 50, 'Tes dons', 22, { color: CSS.dim }));
      const size = 56;
      const per = Math.min(owned.length, 10);
      owned.slice(0, 20).forEach((id, i) => {
        const row = Math.floor(i / per);
        const col = i % per;
        const x = W / 2 + (col - (per - 1) / 2) * (size + 6);
        const img = this.add.image(x, y + row * (size + 6), SKILL_BY_ID[id].icon).setScale(size / 72);
        this.layer.add(img);
      });
    }
  }

  private pick(s: SkillDef, card: Phaser.GameObjects.Container): void {
    if (this.busy) return;
    this.busy = true;
    const run = session.run!;
    const rs = this.scene.get('Run') as RunScene;
    rs.applySkill(s.id);
    if (!this.free) run.pendingLevels = Math.max(0, run.pendingLevels - 1);
    sfx.pick();
    this.tweens.add({ targets: card, scale: 1.04, duration: 160, yoyo: true });
    this.time.delayedCall(380, () => {
      if (!this.free && run.pendingLevels > 0) {
        sfx.level();
        this.show();
        return;
      }
      this.scene.stop();
      this.scene.resume('Run');
    });
  }
}
