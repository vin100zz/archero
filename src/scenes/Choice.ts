import Phaser from 'phaser';
import { C, CSS, H, W } from '../config';
import { sfx } from '../audio/sfx';
import { rollSkills } from '../data/skills';
import { session } from '../game/run';
import { skillCard } from '../ui/cards';
import { button, dim, drawPanel, fmt, txt } from '../ui/widgets';
import type { RunScene } from './Run';

interface Offer {
  id: string;
  name: string;
  desc: string;
  icon: string;
  price: number;
  buy: () => void;
}

/** Altar (one offering) and merchant (spend run gold). */
export class ChoiceScene extends Phaser.Scene {
  private busy = false;

  constructor() {
    super('Choice');
  }

  create(data: { kind: 'altar' | 'merchant' }): void {
    this.busy = false;
    dim(this, 0.8);
    if (data.kind === 'altar') this.altar();
    else this.merchant();
  }

  private close(used: boolean): void {
    const rs = this.scene.get('Run') as RunScene;
    if (used) rs.propUsed();
    this.scene.stop();
    this.scene.resume('Run');
  }

  private altar(): void {
    const run = session.run!;
    const rs = this.scene.get('Run') as RunScene;
    txt(this, W / 2, 220, 'Autel de la flamme', 64, { font: 'title', color: CSS.flameHi });
    txt(this, W / 2, 290, 'Une seule offrande', 28, { color: CSS.dim });
    const cost = Math.ceil(run.stats.maxHp * .2);
    button(this, W / 2, 960, 588, 94, 'Pacte · +25 % attaque', () => {
      if (this.busy || run.hp <= cost) return;
      this.busy = true;
      run.hp -= cost;
      run.stats.atk *= 1.25;
      this.close(true);
    }, { disabled: run.hp <= cost, sub: 'Sacrifier ' + cost + ' PV · Vie actuelle ' + Math.ceil(run.hp) });
    const skills = rollSkills(run, 2);
    const heal = { icon: 'sk-bouillon', name: 'Ranimer la flamme', desc: `Rend 40 % de vie (${Math.round(run.stats.maxHp * 0.4)}).`, rarity: 0 };
    const cards = [...skills.map((s) => ({ ...s, kind: 'skill' as const })), { ...heal, id: 'heal', kind: 'heal' as const }];
    const cw = 214;
    cards.forEach((s, i) => {
      const x = W / 2 + (i - 1) * (cw + 14);
      const card = skillCard(this, x, 620, cw, 430, s, {
        owned: s.kind === 'skill' ? run.skills[s.id] : undefined,
        tag: s.kind === 'heal' ? 'Soin' : undefined,
        onPick: () => {
          if (this.busy) return;
          this.busy = true;
          if (s.kind === 'heal') {
            run.heal(0.4);
            sfx.heal();
          } else {
            rs.applySkill(s.id);
            sfx.pick();
          }
          this.tweens.add({ targets: card, scale: 1.12, yoyo: true, duration: 160 });
          this.time.delayedCall(380, () => this.close(true));
        },
      });
      card.setAlpha(0);
      this.tweens.add({ targets: card, alpha: 1, delay: i * 90, duration: 260 });
    });
  }

  private merchant(): void {
    const run = session.run!;
    const rs = this.scene.get('Run') as RunScene;
    txt(this, W / 2, 200, 'Le marchand', 64, { font: 'title', color: CSS.coin });
    txt(this, W / 2, 268, '« De la bonne cire, pas chère ! »', 26, { color: CSS.dim });
    const goldTxt = txt(this, W / 2, 330, '', 34, { color: CSS.coin });
    const refreshGold = () => goldTxt.setText(`Ton or : ${fmt(run.gold)}`);
    refreshGold();

    const mystery = () => {
      const pool = rollSkills(run, 1);
      if (pool[0]) {
        rs.applySkill(pool[0].id);
        this.toast(`${pool[0].name} !`);
      }
    };
    const offers: Offer[] = [
      { id: 'soup', name: 'Bouillon chaud', desc: 'Rend 35 % de vie.', icon: 'sk-bouillon', price: 35 * run.chapter.id, buy: () => { run.heal(0.35); sfx.heal(); } },
      { id: 'mystery', name: 'Don mystère', desc: 'Un don tiré au hasard.', icon: 'sk-gerbe', price: 70 * run.chapter.id, buy: mystery },
      {
        id: 'wick', name: 'Mèche neuve', desc: 'Vie max. +15 %.', icon: 'sk-meche', price: 55 * run.chapter.id,
        buy: () => {
          const add = Math.round(run.stats.maxHp * 0.15);
          run.stats.maxHp += add;
          run.hp += add;
          sfx.heal();
        },
      },
    ];
    offers.forEach((o, i) => {
      const y = 470 + i * 190;
      const g = this.add.graphics();
      drawPanel(g, 50, y - 80, W - 100, 160, { radius: 22 });
      this.add.image(130, y, o.icon).setScale(1.2);
      txt(this, 200, y - 28, o.name, 32, { align: 'left' });
      txt(this, 200, y + 18, o.desc, 22, { font: 'body', color: CSS.text, align: 'left' });
      const bought = run.bought.includes(o.id);
      const b = button(this, W - 150, y, 170, 84, bought ? 'Acheté' : fmt(o.price), () => {
        if (this.busy || run.bought.includes(o.id)) return;
        if (run.gold < o.price) {
          sfx.deny();
          this.toast('Pas assez d’or');
          return;
        }
        run.gold -= o.price;
        run.bought.push(o.id);
        o.buy();
        sfx.coin();
        b.setLabel('Acheté').setEnabled(false);
        refreshGold();
      }, { color: C.coin, icon: bought ? undefined : 'coin', iconScale: 0.7, size: 30, disabled: bought || run.gold < o.price });
    });
    button(this, W / 2, H - 200, 360, 96, 'Partir', () => this.close(false), { color: C.panelHi });
  }

  private toast(msg: string): void {
    const t = txt(this, W / 2, H - 330, msg, 32, { color: CSS.flameHi });
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, delay: 900, duration: 400, onComplete: () => t.destroy() });
  }
}
