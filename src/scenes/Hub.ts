import Phaser from 'phaser';
import { C, CSS, H, ROOMS_PER_CHAPTER, W, PAINTED } from '../config';
import { playMusic } from '../audio/music';
import { sfx } from '../audio/sfx';
import { CHAPTERS } from '../data/chapters';
import { ENEMIES } from '../data/enemies';
import { RunState, session } from '../game/run';
import { computeStats, powerScore } from '../game/stats';
import { persist, save } from '../state/save';
import { background, header, navBar, NAV_H } from '../ui/meta';
import { button, fmt, txt } from '../ui/widgets';

/** Home: chapter select and the big Play button. */
export class HubScene extends Phaser.Scene {
  private card!: Phaser.GameObjects.Container;
  private play!: ReturnType<typeof button>;

  constructor() {
    super('Hub');
  }

  create(): void {
    const pending = RunState.restore(save.checkpoint);
    if (pending) {
      const { run, secret } = pending;
      if (run.outcome) {
        session.run = run;
        this.scene.start('Results');
        return;
      }
      background(this);
      this.add.image(360, 312, 'relics', 10).setDisplaySize(226, 226);
      txt(this, 360, 494, 'Partie en cours', 68, { font: 'title', color: CSS.flameHi });
      const room = secret ? 'Crypte secrète' : 'Salle ' + run.room;
      txt(this, 360, 577, run.chapter.name + (run.hard ? ' · Défi' : '') + ' · ' + room, 33);
      txt(this, 360, 638, 'Niveau ' + run.level + ' · ' + Math.ceil(run.hp) + ' PV · ' + run.gold + ' or', 26);
      button(this, 360, 790, 558, 120, 'Reprendre', () => this.scene.start('Run', { resume: true }),
        { sub: 'Depuis le début de la salle' });
      let confirm = false;
      const quit = button(this, 360, 948, 490, 90, 'Abandonner', () => {
        if (!confirm) {
          confirm = true;
          quit.setLabel('Confirmer l’abandon');
          return;
        }
        run.outcome = 'lose';
        session.run = run;
        this.scene.start('Results');
      }, { color: C.panelHi, size: 30 });
      return;
    }
    playMusic('hub');
    background(this);
    header(this);
    navBar(this, 'Hub');

    // embers drifting up behind everything
    if (!save.opts.reduced) this.add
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
      .setDepth(PAINTED ? 1 : -1);

    this.card = this.add.container(W / 2, 560);
    this.drawCard();

    const power = powerScore(computeStats());
    button(this, 200, 930, 270, 72, 'Carte', () => this.scene.start('Journey'), { color: C.panelHi, size: 28 });
    txt(this, 520, 930, `Puissance ${fmt(power)}`, 28, { color: CSS.dim });

    this.play = button(this, W / 2, 1040, 590, 128, 'Jouer', () => this.start(), { size: 46 });
    this.tweens.add({ targets: this.play, scale: 1.03, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
    this.refreshPlay();

    this.input.keyboard?.on('keydown-ENTER', () => this.start());
    this.input.keyboard?.on('keydown-SPACE', () => this.start());
    this.input.keyboard?.on('keydown-LEFT', () => this.shift(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.shift(1));
  }

  private start(hard = false): void {
    if (save.chapter > save.unlocked) {
      sfx.deny();
      return;
    }
    this.cameras.main.fadeOut(250, 18, 12, 21);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Run', { chapter: save.chapter, hard }));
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
    const name = CHAPTERS[save.chapter - 1].name;
    this.play.setLabel(locked ? 'Verrouillé' : 'Entrer dans ' + name[0].toLowerCase() + name.slice(1));
  }

  private drawCard(): void {
    const c = this.card;
    c.removeAll(true);
    const ch = CHAPTERS[save.chapter - 1];
    const locked = ch.id > save.unlocked;
    const g = this.add.graphics();
    c.add(g);
    if (PAINTED) {
      c.addAt(this.add.image(0, -90, 'cover-' + ch.id).setAlpha(locked ? 0.48 : 1), 0);
    } else {
      this.drawArch(g, ch, locked);
    }
    c.add(txt(this, 0, -382, 'CHAPITRE ' + ch.id, 24, { color: CSS.flameHi }).setLetterSpacing(5));
    c.add(txt(this, 0, PAINTED ? -310 : -249, ch.name, 88, { font: 'title' }));
    this.drawControls(g, ch, locked);
  }

  private drawArch(g: Phaser.GameObjects.Graphics, ch: typeof CHAPTERS[number], locked: boolean): void {
    const c = this.card;
    const stone = Phaser.Display.Color.HexStringToColor(ch.palette.wallTop).color;
    // Concentric arches form the trim, masonry and recessed opening.
    for (const [r, color] of [[288, 0x76513e], [285, 0x1c1422], [276, stone], [233, 0x19121f]]) {
      g.fillStyle(color).beginPath().arc(0, -29, r, Math.PI, 2 * Math.PI).closePath().fillPath();
      g.fillRect(-r, -30, 2 * r, 260);
    }
    g.lineStyle(5, 0x211827);
    for (let i = 0; i <= 16; i++) {
      const a = i * Math.PI / 16;
      g.lineBetween(233 * Math.cos(a), -29 - 233 * Math.sin(a), 277 * Math.cos(a), -29 - 277 * Math.sin(a));
    }
    for (const d of [-1, 1]) {
      for (let y = 32; y < 220; y += 62) g.lineBetween(d * 233, y, d * 278, y);
      g.fillStyle(0x926142).fillRoundedRect(d * 255 - 32, -42, 64, 18, 5);
    }
    g.fillStyle(stone).fillRoundedRect(-285, 132, 570, 98, 10);
    g.lineStyle(3, 0x261d2d).lineBetween(-285, 178, 285, 178);
    for (let i = -3; i <= 3; i++) g.lineBetween(i * 65, 132, i * 93, 230);
    g.fillStyle(C.ink, 0.65).fillEllipse(-117, 177, 170, 28).fillEllipse(119, 134, 148, 21);

    const boss = this.add.image(115, 9, ENEMIES[ch.boss].tex);
    boss.setScale(252 / Math.max(boss.width, boss.height));
    const hero = this.add.image(-110, 38, locked ? 'hero-out-big' : 'hero-big').setScale(1.34);
    const glow = this.add.image(-15, 69, 'glow').setTint(C.flame).setDisplaySize(490, 490)
      .setAlpha(locked ? 0.08 : 0.68).setBlendMode(Phaser.BlendModes.ADD);
    c.add([boss, glow, hero]);
    if (locked) {
      boss.setTint(0x000000);
      hero.setAlpha(0.6);
      c.add(this.add.image(115, 9, 'lock').setScale(1.6));
    }
  }

  private drawControls(g: Phaser.GameObjects.Graphics, ch: typeof CHAPTERS[number], locked: boolean): void {
    const c = this.card;
    const cleared = save.cleared[ch.id];
    if (cleared && !locked) {
      c.add(button(this, 0, -194, 464, 98, 'Défi · Or +50 %', () => this.start(true), {
        color: C.panelHi, icon: 'hard-mode', iconScale: .82, size: 31,
        sub: 'Ennemis · PV +50 % · Dégâts +25 %',
      }));
    }
    const best = cleared ? ROOMS_PER_CHAPTER : save.best[ch.id] ?? 0;
    let status = PAINTED ? [
      'Sous les tonneaux, la Suie remonte avec l’eau.',
      'Sous la rosace, le Lustre veille.',
      'Au-dessus des toits, les cloches défient le vent.',
    ][ch.id - 1] ?? ch.intro : ch.intro;
    if (locked) status = 'Termine le chapitre précédent';
    else if (cleared) status = 'Terminé  ·  Rejouable';
    else if (best) status = `Record  ·  Salle ${best} / ${ROOMS_PER_CHAPTER}`;
    c.add(txt(this, 0, 281, status, 27, { wrap: 610, color: cleared ? CSS.heal : CSS.wax }));
    if (best && !locked) {
      for (let i = 0; i < ROOMS_PER_CHAPTER; i++) {
        const x = (i - (ROOMS_PER_CHAPTER - 1) / 2) * 34;
        g.fillStyle(i < best ? C.flame : C.edge).fillRoundedRect(x - 14, 313, 28, 12, 5);
      }
    }
    for (const d of [-1, 1]) {
      if (!CHAPTERS[ch.id - 1 + d]) continue;
      const x = d * (PAINTED ? 308 : 282);
      g.fillStyle(C.panelHi, PAINTED ? 0.8 : 1).fillCircle(x, 0, 45).lineStyle(3, 0xb68b60).strokeCircle(x, 0, 45);
      c.add(txt(this, x, -4, d < 0 ? '‹' : '›', 66));
      c.add(this.add.zone(x, 0, 96, 96).setInteractive({ useHandCursor: true }).on('pointerup', () => this.shift(d)));
    }
  }
}
