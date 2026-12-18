import Phaser from 'phaser';
import { C, CSS, ROOMS_PER_CHAPTER, TOP, W, PAINTED } from '../config';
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
    const chapter = session.run!.chapter.id - 1;
    const accent = PAINTED ? [0x62e7ce, 0xffc7ea, 0xffb35d, 0x97e595, 0xff825d][chapter] : 0xb78a58;
    g.fillGradientStyle(0x0d080f, 0x0d080f, 0x120c15, 0x120c15, 1);
    g.fillRect(0, 0, W, PAINTED ? 104 : TOP);
    if (PAINTED) g.fillStyle([0x102737, 0x302441, 0x361f2c, 0x16362d, 0x391b22][chapter]).fillRect(0, 0, W, 104);

    // level badge + XP
    const badge = this.add.graphics();
    badge.fillStyle(C.ink, 1);
    badge.fillCircle(64, 66, 38);
    badge.fillStyle(C.flame, 1);
    badge.fillCircle(64, 62, 34);
    badge.fillStyle(0xffffff, 0.2);
    badge.fillEllipse(64, 46, 40, 14);
    if (PAINTED) badge.lineStyle(3, C.flameHi).strokeCircle(64, 62, 34).lineStyle(2, 0x99512c).strokeCircle(64, 62, 30);
    this.xp = bar(this, 112, PAINTED ? 16 : 50, W - 112 - 128, PAINTED ? 17 : 26, C.flameHi, { trail: C.flame });
    this.xp.g.setDepth(-1);
    badge.setDepth(1);
    this.level = txt(this, 64, 62, '1', 34, { color: CSS.ink, stroke: 0 }).setDepth(2);

    iconButton(this, W - 62, PAINTED ? 49 : 64, 'pause', () => this.openPause(), 74);

    const y = PAINTED ? 66 : 137;
    if (PAINTED) {
      badge.y = -12;
      this.level.y = 50;
    } else g.fillStyle(0x261a2c).fillRect(0, 98, W, TOP - 98);
    g.fillStyle(accent).fillRect(0, PAINTED ? 101 : TOP - 3, W, 3);
    this.room = txt(this, PAINTED ? 112 : 30, y, '', PAINTED ? 25 : 30, { align: 'left', color: CSS.flameHi });
    txt(this, PAINTED ? 343 : W / 2, y, session.run!.chapter.name, PAINTED ? 33 : 39, { font: 'title' });
    this.gold = pill(this, PAINTED ? 521 : W - 112, y, 'coin', '0', PAINTED ? 136 : 168);
    const events = this.scene.get('Run').events;
    let active = 0;
    const fly = (x:number,py:number) => {
      if (active >= 5) return;
      active++;
      const coin = this.add.image(x,py,'coin').setScale(.58).setDepth(10);
      const end = this.gold.c;
      this.tweens.addCounter({
        from:0,to:1,duration:390, ease:'Quad.In',
        onUpdate:tw=>{
          const k=tw.getValue() ?? 1;
          coin.setPosition(x+(end.x-42-x)*k+Math.sin(k*Math.PI)*60,py+(end.y-py)*k)
            .setScale(.58+.23*Math.sin(k*Math.PI)).setAngle(360*k);
        },
        onComplete:()=>{coin.destroy();active--;},
      });
    };
    events.on('gold-pickup',fly);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>events.off('gold-pickup',fly));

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
