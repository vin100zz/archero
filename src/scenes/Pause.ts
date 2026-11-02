import Phaser from 'phaser';
import { C, CSS, H, W } from '../config';
import { applyVolumes } from '../audio/sfx';
import { SKILL_BY_ID } from '../data/skills';
import { session } from '../game/run';
import { persist, save } from '../state/save';
import { button, dim, drawPanel, txt } from '../ui/widgets';
import type { RunScene } from './Run';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const run = session.run!;
    dim(this, 0.82);
    txt(this, W / 2, 200, 'Pause', 88, { font: 'title' });
    txt(this, W / 2, 275, `${run.chapter.name} · Salle ${run.room}`, 28, { color: CSS.dim });

    // stats
    const g = this.add.graphics();
    drawPanel(g, 60, 330, W - 120, 200, { radius: 22 });
    const st = run.stats;
    const lines: [string, string][] = [
      ['Vie', `${Math.ceil(run.hp)} / ${Math.round(st.maxHp)}`],
      ['Attaque', `${Math.round(st.atk)}`],
      ['Cadence', `${st.fireRate.toFixed(2).replace('.', ',')} / s`],
      ['Critique', `${Math.round(st.crit * 100)} %`],
    ];
    lines.forEach(([k, v], i) => {
      const x = i % 2 === 0 ? 100 : W / 2 + 20;
      const y = 385 + Math.floor(i / 2) * 85;
      txt(this, x, y - 14, k, 22, { color: CSS.dim, align: 'left' });
      txt(this, x, y + 18, v, 34, { align: 'left' });
    });

    // skills
    txt(this, W / 2, 580, 'Dons', 30, { color: CSS.dim });
    const ids = Object.keys(run.skills).filter((id) => id !== 'bouillon');
    if (!ids.length) txt(this, W / 2, 640, 'Aucun pour l’instant', 24, { font: 'body', color: CSS.dim });
    const per = 6;
    ids.forEach((id, i) => {
      const x = W / 2 + ((i % per) - (Math.min(per, ids.length) - 1) / 2) * 96;
      const y = 650 + Math.floor(i / per) * 100;
      this.add.image(x, y, SKILL_BY_ID[id].icon).setScale(0.95);
      if (run.skills[id] > 1) txt(this, x + 30, y + 28, `×${run.skills[id]}`, 22, { color: CSS.flameHi });
    });

    const by = H - 420;
    const sound = button(this, W / 2 - 150, by, 270, 84, `Son : ${save.opts.sfx ? 'oui' : 'non'}`, () => {
      save.opts.sfx = !save.opts.sfx;
      sound.setLabel(`Son : ${save.opts.sfx ? 'oui' : 'non'}`);
      applyVolumes();
      persist();
    }, { color: C.panelHi, size: 28 });
    const music = button(this, W / 2 + 150, by, 270, 84, `Musique : ${save.opts.music ? 'oui' : 'non'}`, () => {
      save.opts.music = !save.opts.music;
      music.setLabel(`Musique : ${save.opts.music ? 'oui' : 'non'}`);
      applyVolumes();
      persist();
    }, { color: C.panelHi, size: 28 });

    button(this, W / 2, H - 290, 440, 104, 'Reprendre', () => this.resume());
    let confirm = false;
    const quit = button(this, W / 2, H - 160, 440, 84, 'Abandonner', () => {
      if (!confirm) {
        confirm = true;
        quit.setLabel('Sûr ? Touche encore');
        return;
      }
      run.outcome = 'lose';
      this.scene.stop();
      (this.scene.get('Run') as RunScene).endRun();
    }, { color: C.ember, size: 30 });

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
  }

  private resume(): void {
    this.scene.stop();
    this.scene.resume('Run');
  }
}
