import Phaser from 'phaser';
import { C, CSS, H, W } from '../config';
import { applyVolumes, sfx } from '../audio/sfx';
import { persist, resetSave, save, type Options } from '../state/save';
import { background, header, HEADER_H, navBar, NAV_H, scrollArea } from '../ui/meta';
import { button, drawPanel, txt } from '../ui/widgets';

const TOGGLES: { key: keyof Options; label: string; hint: string }[] = [
  { key: 'sfx', label: 'Effets sonores', hint: 'Tirs, impacts, ramassages' },
  { key: 'music', label: 'Musique', hint: 'Ambiance générée en direct' },
  { key: 'reduced', label: 'Mode allégé', hint: 'Moins d’effets · 30 images/s au prochain lancement' },
  { key: 'light', label: 'Lumière de la lanterne', hint: 'Obscurité autour du halo' },
  { key: 'shake', label: 'Tremblements', hint: 'Secousses de l’écran' },
  { key: 'vibrate', label: 'Vibrations', hint: 'Sur téléphone, boutons et impacts' },
  { key: 'numbers', label: 'Chiffres de dégâts', hint: 'Au-dessus des ennemis' },
  { key: 'debug', label: 'Touches de test', hint: 'I invincible · K tuer tout · N salle suivante · L niveau' },
];

export class OptionsScene extends Phaser.Scene {
  constructor() {
    super('Options');
  }

  create(): void {
    background(this);
    const scroll = scrollArea(this, HEADER_H + 4, H - NAV_H - 4);
    header(this, 'Options');
    navBar(this, 'Options');
    const c = scroll.content;
    const rowH = 112;
    TOGGLES.forEach((t, i) => {
      const y = 30 + i * rowH;
      const g = this.add.graphics();
      drawPanel(g, 30, y, W - 60, rowH - 14, { radius: 20 });
      c.add(g);
      c.add(txt(this, 60, y + 32, t.label, 28, { align: 'left' }));
      c.add(txt(this, 60, y + 68, t.hint, 19, { font: 'body', color: CSS.dim, align: 'left', wrap: 430 }));
      const sw = this.toggle(W - 110, y + (rowH - 14) / 2, save.opts[t.key], () => !scroll.dragged(), (on) => {
        save.opts[t.key] = on;
        persist();
        applyVolumes();
      });
      c.add(sw);
    });

    let y = 40 + TOGGLES.length * rowH;
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      const status = txt(this, W / 2, y + 22, 'Vérification du mode hors ligne…', 23, {color: CSS.dim});
      c.add(status);
      const refresh = button(this, W / 2, y + 98, 480, 78, 'Vérifier les mises à jour', async () => {
        if (scroll.dragged()) return;
        const sw = navigator.serviceWorker;
        const registration = await sw.getRegistration().catch(() => undefined);
        if (!status.active) return;
        if (!registration) {
          status.setText('Mode hors ligne indisponible');
          return;
        }
        if (registration.waiting) {
          refresh.setEnabled(false);
          sw.addEventListener('controllerchange', () => location.reload(), {once:true});
          registration.waiting.postMessage('activate-update');
          return;
        }
        refresh.setEnabled(false);
        try {
          await registration.update();
          if (status.active) status.setText(registration.installing ? 'Téléchargement en cours…' : 'Aucune mise à jour disponible');
        } catch {
          if (status.active) status.setText('Vérification impossible hors connexion');
        } finally {
          if (status.active) refresh.setEnabled(true);
        }
      }, {color:C.panelHi, size:26});
      c.add(refresh);
      const check = () => {
        if (!status.active) return;
        if (navigator.serviceWorker.controller) status.setText('Jeu disponible hors ligne');
        void navigator.serviceWorker.getRegistration().then(reg => {
          if (!status.active || !reg) return;
          if (reg.waiting) {
            status.setText('Nouvelle version prête');
            refresh.setLabel('Mettre à jour et relancer');
          } else if (reg.installing) {
            reg.installing.addEventListener('statechange', check, {once:true});
          } else if (reg.active) status.setText('Jeu disponible hors ligne');
        }).catch(() => { if (status.active) status.setText('Mode hors ligne indisponible'); });
      };
      void navigator.serviceWorker.ready.then(reg => {
        if (!status.active) return;
        check();
        reg.addEventListener('updatefound', check);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => reg.removeEventListener('updatefound', check));
      });
      y += 180;
    }
    let confirm = 0;
    const reset = button(this, W / 2, y + 50, 460, 90, 'Effacer la progression', () => {
      if (scroll.dragged()) return;
      confirm++;
      if (confirm === 1) {
        reset.setLabel('Vraiment ? Touche encore');
        return;
      }
      resetSave();
      applyVolumes();
      this.scene.start('Hub');
    }, { color: C.ember, size: 28 });
    c.add(reset);
    y += 140;
    const credits = [
      'Mèche — un roguelite de tir à l’arrêt.',
      'Code : Phaser 3 + TypeScript.',
      'Sons et musique générés par le navigateur.',
      'Cinq chapitres · Dix synergies',
    ];
    c.add(txt(this, W / 2, y, credits.join('\n'), 21, { font: 'body', color: CSS.dim, lineSpacing: 6, origin: [0.5, 0] }));
    c.add(txt(this, W / 2, y + 190, `Parties ${save.totals.runs} · victoires ${save.totals.wins} · ennemis ${save.totals.kills}`, 20, { font: 'body', color: CSS.dim }));
    scroll.setHeight(y + 240);
  }

  private toggle(x: number, y: number, on: boolean, canTap: () => boolean, onChange: (on: boolean) => void): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const knob = this.add.graphics();
    const w = 104;
    const h = 52;
    const draw = () => {
      g.clear();
      g.fillStyle(on ? C.flame : 0x3a2d42, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
      g.lineStyle(3, C.ink, 1);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
      knob.clear();
      knob.fillStyle(C.wax, 1);
      knob.fillCircle(0, 0, h / 2 - 6);
      knob.lineStyle(3, C.ink, 1);
      knob.strokeCircle(0, 0, h / 2 - 6);
      knob.x = on ? w / 2 - h / 2 : -w / 2 + h / 2;
    };
    draw();
    c.add([g, knob]);
    c.setSize(w + 20, h + 20);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerup', () => {
      if (!canTap()) return;
      on = !on;
      draw();
      sfx.click();
      onChange(on);
    });
    return c;
  }
}
