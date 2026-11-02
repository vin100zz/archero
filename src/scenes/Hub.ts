import Phaser from 'phaser';
import { C, CSS, H, ROOMS_PER_CHAPTER, W } from '../config';
import { playMusic } from '../audio/music';
import { sfx } from '../audio/sfx';
import { CHAPTERS } from '../data/chapters';
import { ENEMIES } from '../data/enemies';
import { computeStats, powerScore } from '../game/stats';
import { persist, save } from '../state/save';
import { background, header, navBar, NAV_H } from '../ui/meta';
import { button, drawPanel, fmt, txt } from '../ui/widgets';

/** Home: chapter select and the big Play button. */
export class HubScene extends Phaser.Scene {
  private card!: Phaser.GameObjects.Container;
  private play!: ReturnType<typeof button>;

  constructor() {
    super('Hub');
  }

  create(): void {
    playMusic('hub');
    background(this);
    header(this);
    navBar(this, 'Hub');

    // embers drifting up behind everything
    this.add
      .particles(0, 0, 'spark', {
        x: { min: 0, max: W },
        y: H - NAV_H,
        lifespan: 6000,
        speedY: { min: -60, max: -25 },
        speedX: { min: -10, max: 10 },
        scale: { start: 0.35, end: 0 },
        alpha: { start: 0.7, end: 0 },
        frequency: 260,
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(-1);

    this.card = this.add.container(W / 2, 560);
    this.drawCard();

    const power = powerScore(computeStats());
    txt(this, W / 2, 940, `Puissance ${fmt(power)}`, 30, { color: CSS.dim });

    this.play = button(this, W / 2, 1040, 460, 128, 'Jouer', () => this.start(), { size: 56 });
    this.tweens.add({ targets: this.play, scale: 1.03, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
    this.refreshPlay();

    this.input.keyboard?.on('keydown-ENTER', () => this.start());
    this.input.keyboard?.on('keydown-SPACE', () => this.start());
    this.input.keyboard?.on('keydown-LEFT', () => this.shift(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.shift(1));
  }

  private start(): void {
    if (save.chapter > save.unlocked) {
      sfx.deny();
      return;
    }
    this.cameras.main.fadeOut(250, 18, 12, 21);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Run', { chapter: save.chapter }));
  }

  private shift(d: number): void {
    const next = Phaser.Math.Clamp(save.chapter + d, 1, CHAPTERS.length);
    if (next === save.chapter) return;
    save.chapter = next;
    persist();
    sfx.click();
    this.tweens.add({
      targets: this.card,
      x: W / 2 - d * 80,
      alpha: 0,
      duration: 120,
      onComplete: () => {
        this.drawCard();
        this.card.x = W / 2 + d * 80;
        this.tweens.add({ targets: this.card, x: W / 2, alpha: 1, duration: 160, ease: 'Cubic.Out' });
      },
    });
    this.refreshPlay();
  }

  private refreshPlay(): void {
    const locked = save.chapter > save.unlocked;
    this.play.setEnabled(!locked);
    this.play.setLabel(locked ? 'Verrouillé' : 'Jouer');
  }

  private drawCard(): void {
    const c = this.card;
    c.removeAll(true);
    const ch = CHAPTERS[save.chapter - 1];
    const locked = ch.id > save.unlocked;
    const w = 560;
    const h = 600;

    const g = this.add.graphics();
    drawPanel(g, -w / 2, -h / 2, w, h, { fill: Phaser.Display.Color.HexStringToColor(ch.palette.wall).color, edge: C.edge, radius: 32, lineWidth: 4 });
    // floor strip from the chapter palette
    g.fillStyle(Phaser.Display.Color.HexStringToColor(ch.palette.slabs[0]).color, 1);
    g.fillRoundedRect(-w / 2 + 14, 20, w - 28, h / 2 - 34, 22);
    g.fillStyle(0x000000, 0.25);
    for (let i = 0; i < 6; i++) g.fillRect(-w / 2 + 14 + i * ((w - 28) / 6), 20, 2, h / 2 - 34);
    c.add(g);

    const glow = this.add.image(46, 40, 'glow').setTint(C.flame).setScale(3.4).setAlpha(locked ? 0.1 : 0.45).setBlendMode(Phaser.BlendModes.ADD);
    c.add(glow);
    this.tweens.add({ targets: glow, alpha: locked ? 0.12 : 0.6, scale: 3.6, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
    const boss = this.add.image(150, -40, ENEMIES[ch.boss].tex).setScale(0.75).setAlpha(locked ? 0.25 : 0.9);
    if (locked) boss.setTint(0x000000);
    const hero = this.add.image(-90, 110, locked ? 'hero-out-big' : 'hero-big').setScale(0.95);
    if (locked) hero.setAlpha(0.6);
    c.add([boss, hero]);

    c.add(txt(this, 0, -h / 2 + 50, `Chapitre ${ch.id}`, 28, { color: CSS.dim }));
    c.add(txt(this, 0, -h / 2 + 110, ch.name, 72, { font: 'title', color: locked ? CSS.dim : CSS.wax }));

    let status: string;
    if (locked) status = 'Termine le chapitre précédent';
    else if (save.cleared[ch.id]) status = 'Terminé  ·  rejouable';
    else if (save.best[ch.id]) status = `Record : salle ${save.best[ch.id]} / ${ROOMS_PER_CHAPTER}`;
    else status = ch.intro;
    c.add(txt(this, 0, h / 2 - 50, status, 24, { font: 'body', color: locked ? CSS.dim : CSS.text, wrap: w - 60 }));
    if (locked) c.add(this.add.image(0, -20, 'lock').setScale(1.6));
    if (save.cleared[ch.id]) c.add(txt(this, w / 2 - 40, -h / 2 + 40, '✓', 44, { color: '#7FA36A' }));

    // arrows
    const arrow = (dx: number, label: string) => {
      const enabled = (dx < 0 && ch.id > 1) || (dx > 0 && ch.id < CHAPTERS.length);
      const a = txt(this, dx * (w / 2 + 2), 0, label, 64, { color: enabled ? CSS.wax : '#4E3E58' });
      if (enabled) {
        a.setInteractive({ useHandCursor: true }).on('pointerup', () => this.shift(dx));
      }
      c.add(a);
    };
    arrow(-1, '‹');
    arrow(1, '›');
  }
}
