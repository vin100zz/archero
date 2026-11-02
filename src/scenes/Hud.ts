import Phaser from 'phaser';
import { C, CSS, ROOMS_PER_CHAPTER, TOP, W } from '../config';
import { session } from '../game/run';
import { bar, fmt, iconButton, pill, txt, type Bar } from '../ui/widgets';
import type { RunScene } from './Run';

/** Overlay above the Run scene: level, XP, room, gold, pause, boss bar. */
export class HudScene extends Phaser.Scene {
  private xp!: Bar;
  private level!: Phaser.GameObjects.Text;
  private room!: Phaser.GameObjects.Text;
  private gold!: { c: Phaser.GameObjects.Container; set: (v: string) => void };
  private boss!: Phaser.GameObjects.Container;
  private bossBar!: Bar;
  private bossName!: Phaser.GameObjects.Text;
  private last = { level: -1, xp: -1, room: -1, gold: -1, boss: -1 };

  constructor() {
    super('Hud');
  }

  create(): void {
    this.last = { level: -1, xp: -1, room: -1, gold: -1, boss: -1 };
    const g = this.add.graphics().setDepth(-2);
    g.fillGradientStyle(0x0d080f, 0x0d080f, 0x120c15, 0x120c15, 1);
    g.fillRect(0, 0, W, TOP);

    // level badge + XP
    const badge = this.add.graphics();
    badge.fillStyle(C.ink, 1);
    badge.fillCircle(64, 66, 38);
    badge.fillStyle(C.flame, 1);
    badge.fillCircle(64, 62, 34);
    badge.fillStyle(0xffffff, 0.2);
    badge.fillEllipse(64, 46, 40, 14);
    this.xp = bar(this, 112, 50, W - 112 - 128, 26, C.flameHi, { trail: C.flame });
    this.xp.g.setDepth(-1);
    badge.setDepth(1);
    this.level = txt(this, 64, 62, '1', 34, { color: CSS.ink, stroke: 0 }).setDepth(2);

    iconButton(this, W - 62, 64, 'pause', () => this.openPause(), 74);

    this.room = txt(this, 40, 128, '', 30, { align: 'left' });
    this.gold = pill(this, W - 112, 128, 'coin', '0', 168);

    // boss bar sits on the top wall
    this.boss = this.add.container(0, 0).setVisible(false);
    const bg = this.add.graphics();
    bg.fillStyle(0x0a060c, 0.75);
    bg.fillRoundedRect(84, TOP + 2, W - 168, 46, 12);
    this.bossName = txt(this, W / 2, TOP + 13, '', 20, { color: CSS.wax });
    this.bossBar = bar(this, 104, TOP + 26, W - 208, 14, C.ember, { trail: 0xffffff });
    this.boss.add([bg, this.bossBar.g, this.bossName]);

    this.input.keyboard?.on('keydown-ESC', () => this.openPause());
    this.input.keyboard?.on('keydown-P', () => this.openPause());
  }

  private openPause(): void {
    const run = this.scene.get('Run') as RunScene;
    if (!this.scene.isActive('Run') || this.scene.isActive('Pause') || run.hero.dead) return;
    this.scene.pause('Run');
    this.scene.launch('Pause');
  }

  update(): void {
    const run = session.run;
    if (!run) return;
    const rs = this.scene.get('Run') as RunScene;
    if (run.level !== this.last.level) {
      this.last.level = run.level;
      this.level.setText(String(run.level));
      if (this.last.xp >= 0) this.tweens.add({ targets: this.level, scale: 1.4, yoyo: true, duration: 140 });
    }
    const xpK = run.xp / run.xpNeed();
    if (Math.abs(xpK - this.last.xp) > 0.001) {
      this.xp.set(xpK, xpK < this.last.xp);
      this.last.xp = xpK;
    }
    if (run.room !== this.last.room) {
      this.last.room = run.room;
      this.room.setText(`Salle ${run.room} / ${ROOMS_PER_CHAPTER}`);
    }
    if (run.gold !== this.last.gold) {
      this.last.gold = run.gold;
      this.gold.set(fmt(run.gold));
    }
    const showBoss = rs.bossTotal > 0 && !rs.cleared;
    this.boss.setVisible(showBoss);
    if (showBoss) {
      const hp = rs.bossHp();
      if (hp !== this.last.boss) {
        this.last.boss = hp;
        this.bossName.setText(rs.bossName);
        this.bossBar.set(hp / rs.bossTotal);
      }
    } else this.last.boss = -1;
  }
}
