import Phaser from 'phaser';
import { C, CSS, DEPTH, FONT, PAINTED } from '../config';
import { sfx } from '../audio/sfx';
import type { RunScene } from '../scenes/Run';
import type { Enemy } from './Enemy';
import { outfit } from '../art/outfit';
import { powerScore } from './stats';

const SCALE = 0.92;
const DISPLAY_SCALE = PAINTED ? 1.04 : SCALE;
const FOOT = (PAINTED ? 94 : 88) / 96; // sprite origin: between the boots
// Lantern glass relative to the feet, facing right (sprite space × SCALE).
const LANTERN = PAINTED ? { x: 39 * SCALE, y: -60 * SCALE } : { x: 36 * SCALE, y: -38 * SCALE };
const BULLET_SPEED = 900;

/** Mèche, the lamplighter. Moves with the stick, shoots only when standing still. */
export class Hero {
  readonly r = 17;
  zone: Phaser.GameObjects.Zone;
  body: Phaser.Physics.Arcade.Body;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  bubble: Phaser.GameObjects.Image;
  private crest?: Phaser.GameObjects.Image;
  private bar: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  facing = 1;
  moving = false;
  fireCd = 0;
  invuln = 0;
  slowT = 0;
  pullX = 0; // external push (boss inhale)
  pullY = 0;
  dead = false;
  shieldCd = 0;
  private walkT = 0;
  private stride = 0;
  private stepT = 0;
  private recoil = 0;
  private costume: string;
  private power: number;
  private hurtTime = 0;
  private celebrate = 0;
  private idle = 0;
  private motes: Phaser.GameObjects.Image[] = [];

  flinch(): void { this.hurtTime = .26; }
  private shownHp = -1;
  private shownMax = -1;

  constructor(private scene: RunScene, x: number, y: number) {
    this.zone = scene.add.zone(x, y, this.r * 2, this.r * 2);
    scene.physics.add.existing(this.zone);
    this.body = this.zone.body as Phaser.Physics.Arcade.Body;
    this.body.setCircle(this.r);
    this.body.setCollideWorldBounds(false);

    this.shadow = scene.add.image(x, y, 'shadow').setScale(0.9, 0.9).setDepth(DEPTH.decal);
    this.sprite = scene.add.image(x, y, 'hero').setOrigin(0.5, FOOT).setScale(DISPLAY_SCALE);
    const gear = PAINTED ? outfit(scene) : { key: 'hero', color: C.flame };
    this.costume = gear.key;
    this.power = powerScore(scene.run.stats);
    for (let i=0; i<3; i++) this.motes.push(scene.add.image(x,y,'spark').setTint(gear.color)
      .setScale(.32).setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD));
    this.glow = scene.add
      .image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(gear.color)
      .setAlpha(0.55)
      .setDepth(DEPTH.glow);
    this.bubble = scene.add
      .image(x, y, 'combat', 2)
      .setAlpha(0)
      .setDepth(DEPTH.glow)
      .setScale(0.9);
    this.bar = scene.add.graphics().setDepth(DEPTH.text - 1);
    this.hpText = scene.add
      .text(x, y, '', { fontFamily: FONT.game, fontSize: '22px', color: CSS.wax, stroke: CSS.ink, strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(DEPTH.text - 1);
  }

  get x(): number {
    return this.zone.x;
  }

  get y(): number {
    return this.zone.y;
  }

  /** Where shots and light come from. */
  get lantern(): { x: number; y: number } {
    return { x: this.x + LANTERN.x * this.facing, y: this.y + LANTERN.y + this.bob() };
  }

  private bob(): number {
    return this.moving ? -Math.abs(Math.sin(this.walkT * 11)) * 5 : 0;
  }

  placeAt(x: number, y: number): void {
    this.body.reset(x, y);
    this.pullX = this.pullY = 0;
    this.sync();
  }

  update(dt: number, vec: Phaser.Math.Vector2, canShoot: boolean, terrainSpeed = 1, wind = 0): void {
    const run = this.scene.run;
    const st = run.stats;
    if (this.dead) {
      this.body.setVelocity(0, 0);
      this.sync();
      return;
    }

    this.hurtTime = Math.max(0, this.hurtTime - dt);
    if (run.outcome === 'win') this.celebrate += dt;
    this.idle = vec.lengthSq() > .01 || this.recoil > 0 ? 0 : this.idle + dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.recoil = Math.max(0, this.recoil - dt * 6);

    // Glass bell (shield) recharge
    if (st.shield && !run.shieldReady) {
      this.shieldCd -= dt;
      if (this.shieldCd <= 0) {
        run.shieldReady = true;
        sfx.shield();
        this.scene.fx.ring(this.x, this.y - 40, 70, 0xcfe7f2, 300, 4);
      }
    }

    // Movement
    const speed = st.speed * (this.slowT > 0 ? 0.55 : terrainSpeed);
    this.moving = vec.lengthSq() > 0.01;
    this.body.setVelocity(vec.x * speed + this.pullX + wind, vec.y * speed + this.pullY);
    if (this.moving) {
      if (Math.abs(vec.x) > 0.15) this.facing = vec.x > 0 ? 1 : -1;
      this.walkT += dt;
      this.stride = (this.stride + dt * speed * vec.length() / 116) % 1;
      this.stepT -= dt;
      if (this.stepT <= 0) {
        this.stepT = 0.18;
        this.scene.fx.step(this.x + Phaser.Math.Between(-8, 8), this.y);
      }
    } else {
      this.walkT = 0;
      this.stride = 0;
    }

    // Shooting: only when standing still
    if (!this.moving && canShoot) {
      const target = this.scene.pickTarget();
      if (target) {
        this.facing = target.x >= this.x ? 1 : -1;
        if (this.fireCd <= 0) {
          this.fireCd = 1 / st.fireRate;
          this.volley(target);
          for (let i = 1; i <= st.salvo; i++) {
            this.scene.time.delayedCall(95 * i, () => {
              if (!this.dead && !this.moving) {
                const t2 = this.scene.pickTarget();
                if (t2) this.volley(t2);
              }
            });
          }
        }
      }
    }

    this.sync();
  }

  /** One full pattern of shots toward a target. */
  private volley(target: Enemy): void {
    this.scene.run.report.volleys++;
    const st = this.scene.run.stats;
    const from = this.lantern;
    const base = Math.atan2(target.cy - from.y, target.x - from.x);
    const shots: { a: number; off: number }[] = [];
    // Front: parallel shots
    const n = st.front;
    for (let i = 0; i < n; i++) shots.push({ a: base, off: (i - (n - 1) / 2) * 22 });
    for (let k = 1; k <= st.diag; k++) {
      shots.push({ a: base - 0.42 * k, off: 0 }, { a: base + 0.42 * k, off: 0 });
    }
    if (st.side) shots.push({ a: base - Math.PI / 2, off: 0 }, { a: base + Math.PI / 2, off: 0 });
    for (let k = 0; k < st.back; k++) shots.push({ a: base + Math.PI, off: (k - (st.back - 1) / 2) * 22 });

    for (const s of shots) {
      const crit = Math.random() < st.crit;
      const dmg = st.atk * (crit ? st.critMult : 1) * Phaser.Math.FloatBetween(0.92, 1.08);
      const px = from.x + Math.cos(s.a + Math.PI / 2) * s.off;
      const py = from.y + Math.sin(s.a + Math.PI / 2) * s.off;
      this.scene.heroShots.get().fire(
        px,
        py,
        s.a,
        BULLET_SPEED,
        { dmg, crit, pierce: st.pierce, ricochet: st.ricochet, bounces: st.wallBounce, burn: st.burn, frost: st.frost },
        st.bulletScale,
      );
    }
    const run = this.scene.run;
    if (run.skills.phenix && run.report.volleys % 4 === 0) {
      const bird = this.scene.heroShots.get();
      bird.fire(from.x, from.y, base, 760, { dmg: st.atk * 3, pierce: 20 }, 1.6);
      bird.img.setTexture('relics', 8).setOrigin(.5).setDisplaySize(78, 70).setRotation(base + Math.PI / 2);
    }
    if (run.combos.has('sun')) {
      const lance = this.scene.heroShots.get();
      lance.fire(from.x,from.y,base,1150,{dmg:st.atk*.8,pierce:20},1.25);
      lance.img.setDisplaySize(116, 28).setTint(0xffdf62);
    }
    this.recoil = 1;
    this.scene.fx.burst(from.x, from.y, 3, C.flameHi, 0.5);
    sfx.shoot();
  }

  /** Puts visuals on the physics body. */
  sync(): void {
    const { x, y } = this;
    const jump = this.celebrate ? Math.abs(Math.sin(Math.min(1,this.celebrate/1.6)*Math.PI*3))*27 : 0;
    const bob = this.bob() - jump;
    this.sprite.setPosition(x, y + bob).setDepth(DEPTH.world + y);
    this.sprite.setFlipX(this.facing < 0);
    if (PAINTED && !this.dead) {
      const frame = this.moving ? Math.floor(this.stride * 8) : 8;
      if (this.sprite.texture.key !== this.costume) this.sprite.setTexture(this.costume, frame);
      else if (Number(this.sprite.frame.name) !== frame) this.sprite.setFrame(frame);
    }
    const sway = this.moving && !PAINTED ? Math.sin(this.walkT * 11) * 0.05 : 0;
    const breathe = this.moving ? 0 : Math.sin(this.scene.time.now / 380) * 0.015;
    const squash = this.recoil * 0.10;
    const lean = this.hurtTime ? -Math.sin(this.hurtTime/.26*Math.PI)*.24
      : jump ? jump*.006 : this.idle > 1 && !this.dead ? Math.sin(this.idle*3)*.035 : 0;
    this.sprite.setRotation(sway + (lean - this.recoil * .12) * this.facing);
    this.sprite.setScale(DISPLAY_SCALE * (1 + squash), DISPLAY_SCALE * (1 + breathe - squash));
    this.shadow.setPosition(x, y + 2).setScale(0.9 + (this.moving ? Math.abs(bob) * -0.01 : 0), 0.9);
    if (this.invuln > 0 && !this.dead) this.sprite.setAlpha(Math.floor(this.scene.time.now / 70) % 2 ? 0.35 : 1);
    else this.sprite.setAlpha(1);

    const lan = this.lantern;
    const hpk = this.scene.run.hpRatio();
    const flicker = 1 + Math.sin(this.scene.time.now / 70) * 0.04 + Math.sin(this.scene.time.now / 23) * 0.03;
    const pulse = PAINTED ? 1 + this.recoil * 0.65 : 1;
    const tier = Math.min(3, Math.floor((this.power + (this.scene.run.level-1)*60)/300));
    const ly = lan.y - jump;
    this.glow.setPosition(lan.x, ly).setScale((0.55 + hpk * 0.45 + tier*.12) * flicker * pulse * (this.dead ? 0 : 1));
    this.motes.forEach((star,i) => {
      const a = this.scene.time.now*.004 + i*2.094;
      star.setVisible(!this.dead && this.sprite.visible && i<tier)
        .setPosition(lan.x+Math.cos(a)*18, ly+Math.sin(a)*20);
    });

    const run = this.scene.run;
    if (run.skills.aurore || run.skills.phenix || run.combos.size) {
      this.crest ??= this.scene.add.image(0, 0, 'relics', 0).setDepth(DEPTH.glow);
      const size = 27 + Math.min(run.combos.size, 4) * 3;
      this.crest.setFrame(run.skills.aurore ? 9 : run.skills.phenix ? 8 : 0).setDisplaySize(size, size)
        .setPosition(lan.x, ly).setVisible(!this.dead && this.sprite.visible);
    }
    const showBubble = run.stats.shield > 0 && run.shieldReady && !this.dead;
    this.bubble.setPosition(x, y - 40).setAlpha(showBubble ? 0.72 + Math.sin(this.scene.time.now / 200) * 0.1 : 0);

    this.drawBar();
  }

  private drawBar(): void {
    const run = this.scene.run;
    const hp = Math.ceil(run.hp);
    const max = Math.round(run.stats.maxHp);
    const x = this.x;
    const y = this.y - (PAINTED ? 111 : 100);
    this.hpText.setPosition(x, y - 16);
    this.bar.setPosition(x, y);
    if (hp === this.shownHp && max === this.shownMax) return;
    this.shownHp = hp;
    this.shownMax = max;
    this.hpText.setText(String(Math.max(0, hp)));
    const w = 84;
    const g = this.bar;
    g.clear();
    g.fillStyle(C.ink, 1);
    g.fillRoundedRect(-w / 2 - 3, -3, w + 6, 14, 6);
    if (PAINTED) g.lineStyle(1.5, 0xf3bd71).strokeRoundedRect(-w / 2 - 3, -3, w + 6, 14, 6);
    g.fillStyle(0x3a2d42, 1);
    g.fillRoundedRect(-w / 2, 0, w, 8, 4);
    const k = Math.max(0, hp / max);
    if (k > 0) {
      g.fillStyle(k > 0.3 ? C.moss : C.ember, 1);
      const fill = PAINTED ? w * k : Math.max(8, w * k);
      g.fillRoundedRect(-w / 2, 0, fill, 8, Math.min(4, fill / 2));
      if (PAINTED && fill > 4) g.fillStyle(0xfff0ba, 0.55).fillRect(-w / 2 + 2, 1, fill - 4, 2);
    }
    // ticks every 100 HP, like the genre staple
    g.lineStyle(2, C.ink, 0.6);
    for (let v = 100; v < max; v += 100) {
      const tx = -w / 2 + (w * v) / max;
      g.lineBetween(tx, 0, tx, 8);
    }
  }

  setVisible(on: boolean): void {
    for (const o of [this.sprite, this.shadow, this.glow, this.bar, this.hpText]) o.setVisible(on);
    if (!on) this.crest?.setVisible(false);
    if (!on) this.bubble.setAlpha(0);
  }

  /** Lantern goes out. */
  setOut(out: boolean): void {
    this.sprite.setTexture(out ? 'hero-out' : 'hero');
  }

  destroy(): void {
    this.crest?.destroy();
    for (const o of [this.zone, this.sprite, this.shadow, this.glow, this.bubble, this.bar, this.hpText, ...this.motes]) o.destroy();
  }
}
