import Phaser from 'phaser';
import { C, CSS, H, RARITY, ROOMS_PER_CHAPTER, W } from '../config';
import { CHAPTERS } from '../data/chapters';
import { playMusic } from '../audio/music';
import { ITEMS } from '../data/items';
import { session } from '../game/run';
import { addItem, persist, profileLevel, save } from '../state/save';
import { button, drawPanel, fmt, itemFrame, txt } from '../ui/widgets';

/** End of a run: applies rewards to the save and shows them. */
export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(): void {
    const run = session.run!;
    const win = run.outcome === 'win';
    const ch = run.chapter;
    this.scene.stop('Run');
    playMusic('hub');

    // ---- rewards ----
    const roomsDone = win ? ROOMS_PER_CHAPTER : run.room - 1;
    const exp = Math.round(roomsDone * 10 * ch.id + run.kills * 1.5 + (win ? 150 * ch.id : 0));
    const levelBefore = profileLevel().level;
    const record = run.room > (save.best[ch.id] ?? 0);
    save.gold += run.gold;
    save.shards += run.shards;
    save.exp += exp;
    save.best[ch.id] = Math.max(save.best[ch.id] ?? 0, win ? ROOMS_PER_CHAPTER : run.room);
    for (const f of run.found) addItem(f.base, f.rarity);
    save.totals.runs++;
    save.totals.kills += run.kills;
    let unlocked = false;
    if (win) {
      save.totals.wins++;
      save.cleared[ch.id] = true;
      if (ch.id < CHAPTERS.length && save.unlocked <= ch.id) {
        save.unlocked = ch.id + 1;
        save.chapter = ch.id + 1;
        unlocked = true;
      }
    }
    persist();
    const levelAfter = profileLevel().level;

    // ---- screen ----
    this.add.image(W / 2, H / 2, 'bg').setDisplaySize(W, H);
    const glow = this.add.image(W / 2, 300, 'glow').setTint(win ? C.flame : C.soot).setScale(6).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.5, yoyo: true, repeat: -1, duration: 1400 });
    this.add.image(W / 2, 330, win ? 'hero-big' : 'hero-out-big').setScale(0.9);
    txt(this, W / 2, 110, win ? 'Victoire !' : 'La flamme s’éteint…', win ? 92 : 70, { font: 'title', color: win ? CSS.flameHi : CSS.wax });
    txt(this, W / 2, 190, `${ch.name} · ${win ? 'chapitre terminé' : `salle ${run.room} / ${ROOMS_PER_CHAPTER}`}`, 28, { color: CSS.dim });
    if (record && !win) txt(this, W / 2, 470, 'Nouveau record !', 34, { color: CSS.flameHi });

    const g = this.add.graphics();
    drawPanel(g, 60, 510, W - 120, 330, { radius: 24 });
    const mins = Math.floor(run.elapsed / 60);
    const secs = Math.floor(run.elapsed % 60);
    const rows: [string, string, string?][] = [
      ['Ennemis vaincus', fmt(run.kills)],
      ['Niveau atteint', String(run.level)],
      ['Temps', `${mins} min ${String(secs).padStart(2, '0')}`],
      ['Or', `+${fmt(run.gold)}`, 'coin'],
      ['Éclats', `+${fmt(run.shards)}`, 'shard'],
      ['Expérience', `+${fmt(exp)}`],
    ];
    rows.forEach(([k, v, icon], i) => {
      const y = 552 + i * 48;
      txt(this, 100, y, k, 26, { font: 'body', color: CSS.text, align: 'left' });
      const t = txt(this, W - 100, y, v, 30, { align: 'right' });
      if (icon) this.add.image(W - 112 - t.width - 18, y, icon).setScale(0.7);
      t.setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, delay: 200 + i * 110, duration: 200 });
    });

    let y = 900;
    if (run.found.length) {
      txt(this, W / 2, y, 'Objets trouvés', 28, { color: CSS.dim });
      run.found.slice(0, 6).forEach((f, i) => {
        const n = Math.min(6, run.found.length);
        const x = W / 2 + (i - (n - 1) / 2) * 110;
        const fr = itemFrame(this, x, y + 75, 96, ITEMS[f.base].icon, f.rarity);
        fr.setScale(0);
        this.tweens.add({ targets: fr, scale: 1, delay: 700 + i * 140, duration: 300, ease: 'Back.Out' });
        txt(this, x, y + 136, RARITY[f.rarity].name, 17, { color: RARITY[f.rarity].css });
      });
      y += 175;
    }
    const notes: string[] = [];
    if (levelAfter > levelBefore) notes.push(`Niveau de compte ${levelAfter} !`);
    if (unlocked) notes.push(`Chapitre ${ch.id + 1} débloqué !`);
    if (notes.length) txt(this, W / 2, y + 10, notes.join('   ·   '), 28, { color: CSS.flameHi });

    button(this, W / 2 - 160, H - 110, 290, 100, 'Accueil', () => this.scene.start('Hub'), { color: C.panelHi });
    button(this, W / 2 + 160, H - 110, 290, 100, win && unlocked ? 'Suivant' : 'Rejouer', () => this.scene.start('Run', { chapter: unlocked ? ch.id + 1 : ch.id }));
  }
}
