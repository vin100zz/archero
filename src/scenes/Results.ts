import Phaser from 'phaser';
import { C, CSS, H, RARITY, ROOMS_PER_CHAPTER, W } from '../config';
import { CHAPTERS } from '../data/chapters';
import { playMusic } from '../audio/music';
import { ITEMS } from '../data/items';
import { session } from '../game/run';
import { daily } from '../state/quests';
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
    const today = daily();
    today.kills += run.kills;
    today.rooms += roomsDone;
    today.combos += run.combos.size;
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
    const art = this.textures.get('endings');
    if (this.textures.exists('endings')) {
      const frame = win ? 'dawn' : 'rain';
      if (!art.has(frame)) art.add(frame, 0, 0, win ? 0 : 535, W, 534);
      this.add.image(W / 2, 267, 'endings', frame);
      const veil = this.add.graphics();
      veil.fillGradientStyle(C.bg, C.bg, C.bg, C.bg, 0, 0, 1, 1);
      veil.fillRect(0, 333, W, 202);
      const glow = this.add.image(win ? 550 : 525, win ? 126 : 379, 'glow')
        .setTint(C.flame).setScale(win ? 2 : .6).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, alpha: .2, duration: win ? 1150 : 600, yoyo: true, repeat: -1 });
    } else {
      this.add.image(W / 2, 230, win ? 'hero-big' : 'hero-out-big');
    }
    const accent = win ? CSS.flameHi : '#bfdeff';
    txt(this, W / 2, 477, win ? 'Victoire !' : 'Flamme éteinte', win ? 86 : 70, { font: 'title', color: accent });
    txt(this, W / 2, 548, `${ch.name}  ·  ${win ? 'Chapitre terminé' : 'Salle '+run.room+' / '+ROOMS_PER_CHAPTER}`, 30);
    const g = this.add.graphics();
    drawPanel(g, 42, 600, W - 84, 252, { radius: 24, edge: win ? C.coin : 0x65819a });
    g.lineStyle(2, win ? C.coin : 0x65819a, .55).lineBetween(68, 719, W - 68, 719);
    const mins = Math.floor(run.elapsed / 60);
    const secs = Math.floor(run.elapsed % 60);
    const stats = [
      ['Vaincus', fmt(run.kills)], ['Niveau', String(run.level)], ['Temps', mins + ' min ' + String(secs).padStart(2, '0')],
      ['Or', '+' + fmt(run.gold), 'coin'], ['Éclats', '+' + fmt(run.shards), 'shard'], ['Expérience', '+' + fmt(exp)],
    ];
    stats.forEach(([label, value, icon], i) => {
      const x = 153 + (i % 3) * 207;
      const y = i < 3 ? 638 : 760;
      txt(this, x, y, label, 24, { color: CSS.text });
      const t = txt(this, x, y + 46, value, 34, { color: i < 3 ? CSS.wax : accent });
      if (icon) {
        t.x += 20;
        this.add.image(x - t.width / 2 - 5, y + 46, icon).setDisplaySize(39, 39);
      }
      this.tweens.add({ targets: t.setAlpha(0), alpha: 1, delay: i * 75, duration: 200 });
    });

    let y = 891;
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
    if (record && !win) notes.push('Nouveau record !');
    if (levelAfter > levelBefore) notes.push(`Niveau de compte ${levelAfter} !`);
    if (unlocked) notes.push(`Chapitre ${ch.id + 1} débloqué !`);
    if (notes.length) txt(this, W / 2, y + 10, notes.join('   ·   '), 25, { color: CSS.flameHi });

    button(this, W / 2 - 160, H - 110, 290, 100, 'Accueil', () => this.scene.start('Hub'), { color: C.panelHi });
    button(this, W / 2 + 160, H - 110, 290, 100, win && unlocked ? 'Suivant' : 'Rejouer', () => this.scene.start('Run', { chapter: unlocked ? ch.id + 1 : ch.id }));
  }
}
