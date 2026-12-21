import Phaser from 'phaser';
import { AX0, AX1, AY0, AY1, DEPTH, TILE, W } from '../config';
import type { Cell } from '../data/rooms';
import type { RunScene } from '../scenes/Run';
import { save } from '../state/save';
import { txt } from '../ui/widgets';

type Point = { x: number; y: number };
type Zone = Point & { water?: Phaser.GameObjects.Image; ripple?: Phaser.GameObjects.Image };

export class Terrain {
  private zones: Zone[] = [];
  private mushroom?: Phaser.GameObjects.Image;
  private effect: Phaser.GameObjects.Image;
  private strike?: Point;
  private nextStrike = 4;
  private g: Phaser.GameObjects.Graphics;
  private notice: Phaser.GameObjects.Text;
  speed = 1;
  wind = 0;
  damage = 1;

  constructor(private scene: RunScene, layout: Cell[][]) {
    this.g = scene.add.graphics().setDepth(DEPTH.decal);
    this.notice = txt(scene, W / 2, AY0 + 26, '', 26).setDepth(DEPTH.text);
    const { chapter, room } = scene.run;
    // Wave, sanctuary, gust, roots and lava share one reusable decal per room.
    const frame = [9, 7, 11, 8, 10][chapter.id - 1];
    this.effect = scene.add.image(0, 0, 'scenery', frame).setDepth(DEPTH.decal - .25).setVisible(false);
    if (chapter.id >= 3) return;
    // A clear 3×3 square keeps the entire circle off walls and pits.
    const free: Point[] = [];
    for (let r = 3; r <= 16; r++) for (let c = 1; c < layout[r].length - 1; c++) {
      if (layout.slice(r-1,r+2).every(row => row.slice(c-1,c+2).every(cell => cell === '.'))) {
        free.push({x: AX0 + (c + .5)*TILE, y: AY0 + (r + .5)*TILE});
      }
    }
    const side = room % 2 ? 1 : -1;
    const targets = chapter.id === 1 ? [[360 - side*145, 656], [360 + side*145, 936]] : [[360 + side*96, 880]];
    for (const [x,y] of targets) {
      const distance = (p: Point) => Math.hypot(p.x-x,p.y-y);
      const zone = free.sort((a,b) => distance(a)-distance(b))
        .find(p => this.zones.every(q => Math.hypot(q.x-p.x,q.y-p.y) > 160));
      if (zone) this.zones.push(zone);
    }
    if (chapter.id === 1 && this.zones.length) {
      this.zones.forEach((zone, i) => {
        zone.water = scene.add.image(zone.x, zone.y, 'water', i ? 'pebbles' : 'lily')
          .setDisplaySize(140, 140).setDepth(DEPTH.pit).setAlpha(.68);
        if (!save.opts.reduced) {
          zone.ripple = scene.add.image(zone.x, zone.y, 'water', i ? 'splash' : 'ripple')
            .setDepth(DEPTH.pit + .5).setAlpha(0);
        }
      });
      const {x,y} = this.zones[0];
      this.mushroom = scene.add.image(x,y,'spores').setDisplaySize(60,60).setDepth(DEPTH.decal+1);
    }
  }

  private hazards(t: number) {
    const {hero,run,fx} = this.scene;
    const chapter = run.chapter.id;
    const g = this.g;
    if (chapter === 1) {
      const water = AY1 - Math.min(300,Math.max(0,t-6)*20);
      if (water < AY1) {
        this.effect.setVisible(true).setPosition(W / 2, water + 12).setDisplaySize(AX1 - AX0, 46)
          .setAlpha(.76 * Math.min(1, (AY1 - water) / 32));
        g.fillStyle(0x108eaa,.38).fillRect(AX0,water,AX1-AX0,AY1-water);
        g.lineStyle(3,0x77faff,.75).lineBetween(AX0,water,AX1,water);
        if (hero.y>water) {
          this.speed = .6;
          this.notice.setVisible(true).setColor('#89fffb').setText('Crue  ·  Vitesse −40 %');
        }
      }
    }
    if (t >= this.nextStrike && !this.strike) {
      this.strike = chapter === 1 ? this.zones[0] : {x:hero.x,y:hero.y};
    }
    if (!this.strike) return;
    const {x,y} = this.strike;
    const color = [0xa6ff45,0xffcb55,0xd4acff][chapter-1];
    const radius = chapter === 1 ? 92 : 69;
    const beam = chapter === 2;
    const progress = (t-this.nextStrike)/1.45;
    g.fillStyle(color,.13+.20*progress).lineStyle(4,0xff6655,.9);
    if (beam) g.fillRect(x-44,AY0,88,AY1-AY0).strokeRect(x-44,AY0,88,AY1-AY0);
    else g.fillCircle(x,y,radius).strokeCircle(x,y,radius);
    g.lineStyle(3,color,1).strokeCircle(x,y,Math.max(1,1-progress)*(beam ? 42 : radius));
    if (progress < 1) return;
    this.strike = undefined;
    this.nextStrike = t + (chapter === 3 ? 3.2 : 5);
    if (chapter !== 1) {
      const bolt = this.scene.add.graphics().setDepth(DEPTH.fx).lineStyle(beam ? 36 : 8,color,1);
      if (beam) bolt.lineBetween(x,AY0,x,AY1);
      else {
        bolt.beginPath().moveTo(x,AY0);
        for (let i=1;i<9;i++) bolt.lineTo(x+Math.sin(i*4)*32,AY0+(y-AY0)*i/9);
        bolt.lineTo(x,y).strokePath();
      }
      this.scene.tweens.add({targets:bolt,alpha:0,duration:350,onComplete:()=>bolt.destroy()});
    }
    fx.ring(x,y,radius,color);
    fx.burst(x,y,16,color);
    const inside = (px:number,py:number) => beam ? Math.abs(px-x)<44 : Math.hypot(px-x,py-y)<radius;
    if (inside(hero.x,hero.y)) this.scene.damageHero(6*chapter);
    for (const e of [...this.scene.enemies]) if (e.alive && e.ready && inside(e.x,e.y)) e.hurt(run.stats.atk*1.5,{});
  }

  update(t: number) {
    const {hero, run} = this.scene;
    const g = this.g.clear();
    this.effect.setVisible(false);
    this.notice.setVisible(false);
    this.speed = this.damage = 1;
    this.wind = 0;
    if (run.chapter.id >= 4) {
      // Lock a target, then let the player lure enemies into the strike.
      const forge = run.chapter.id === 5;
      if (t < this.nextStrike) return;
      const {x,y} = this.strike ??= {x:hero.x,y:hero.y};
      const k = Math.min(1, (t-this.nextStrike)/1.4);
      const color = forge ? 0xff6941 : 0xb1e55a;
      this.effect.setVisible(true).setPosition(forge ? W / 2 : x, y)
        .setDisplaySize(forge ? AX1 - AX0 : 212, forge ? 104 : 212).setAlpha(.48 + .48*k);
      g.fillStyle(color,.10+.23*k).lineStyle(4,color);
      if (forge) {
        g.fillRect(AX0,y-54,AX1-AX0,108).strokeRect(AX0,y-54,AX1-AX0,108);
        g.fillRect(AX0,y-54*k,AX1-AX0,108*k);
      } else {
        g.fillCircle(x,y,108).strokeCircle(x,y,108).strokeCircle(x,y,108*k);
      }
      if (k < 1) return;
      const hit = (px:number,py:number) => forge ? Math.abs(py-y)<54 : Math.hypot(px-x,py-y)<108;
      if (hit(hero.x,hero.y)) this.scene.damageHero(forge ? 23 : 19);
      for (const e of [...this.scene.enemies]) if (e.ready && e.alive && hit(e.x,e.y))
        e.hurt(run.stats.atk*2, {color:forge ? '#ffa54e' : '#acfa6a'});
      this.scene.fx.burst(x,y,9,color);
      this.strike = undefined;
      this.nextStrike = t+4;
      return;
    }
    if (run.chapter.id === 3) {
      this.hazards(t);
      const phase = t % 6;
      if (phase < 3) return;
      const dir = Math.floor(t/6) % 2 ? -1 : 1;
      const active = phase >= 4.5;
      const offset = save.opts.reduced ? 0 : (phase - 4.5) * 145;
      this.effect.setVisible(true).setFlipX(dir < 0).setPosition(W / 2 + dir * offset, 430)
        .setDisplaySize(182, 72).setAlpha(active ? .87 : .48);
      this.wind = active ? dir * 95 * Math.sin((phase-4.5)*Math.PI/1.5) : 0;
      const label = active ? 'Rafale' : 'Vent imminent';
      this.notice.setVisible(true).setColor('#c9f5ff').setText(dir > 0 ? label+'  »»' : '««  '+label);
      g.lineStyle(3, 0xcbf6ff, active ? .8 : .48);
      for (let i=0;i<14;i++) {
        const d = 72 + (i*203 + (phase-3)*90 + Math.max(0,phase-4.5)*400)%562;
        const x = dir > 0 ? d : W-d, y = 316 + i*66;
        g.lineBetween(x-dir*(active ? 76 : 28),y,x,y);
        g.lineBetween(x-dir*10,y-7,x,y).lineBetween(x-dir*10,y+7,x,y);
      }
      return;
    }
    const holy = run.chapter.id === 2;
    const color = holy ? 0xffe189 : 0x60ece6;
    for (const {x,y,water,ripple} of this.zones) {
      const inside = Math.hypot(hero.x-x,hero.y-y) <= 70;
      if (holy) {
        g.fillStyle(0xffbd36, inside ? .46 : .23).fillCircle(x,y,70);
        g.lineStyle(inside ? 5 : 3,color,.88).strokeCircle(x,y,70);
        this.effect.setVisible(true).setPosition(x, y).setDisplaySize(138, 138).setAlpha(inside ? 1 : .82);
      } else {
        water?.setAlpha(inside ? .88 : .68);
        if (ripple) {
          const k = (t * .65 + x / 300) % 1;
          ripple.setPosition(inside ? hero.x : x - 10, inside ? hero.y : y + 22)
            .setScale(.14 + k * .38).setAlpha(Math.sin(k * Math.PI) * .85);
        }
      }
      if (inside) {
        if (holy) this.damage = .5;
        else this.speed = .6;
        this.notice.setVisible(true).setColor(holy ? '#ffe189' : '#89fffb')
          .setText(holy ? 'Sanctuaire  ·  Dégâts −50 %' : 'Eau lourde  ·  Vitesse −40 %');
      }
    }
    this.hazards(t);
  }

  destroy() {
    for (const zone of this.zones) {
      zone.water?.destroy();
      zone.ripple?.destroy();
    }
    this.mushroom?.destroy();
    this.effect.destroy();
    this.g.destroy();
    this.notice.destroy();
  }
}
