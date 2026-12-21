import Phaser from 'phaser';
import { AX0, AX1, AY0, AY1, C, DEPTH, W, PAINTED } from '../config';
import type { EnemyDef } from '../data/enemies';
import { save } from '../state/save';
import { sfx } from '../audio/sfx';
import type { RunScene } from '../scenes/Run';
import type { HeroShot } from './bullets';

export interface SpawnOpts {
  scale?: number; // extra visual and body scale (Fondue halves)
  hp?: number; // override current HP (Fondue halves)
  quick?: boolean; // short spawn animation
  split?: boolean;
}

const TAU = Math.PI * 2;

export class Enemy {
  readonly def: EnemyDef;
  zone: Phaser.GameObjects.Zone;
  body: Phaser.Physics.Arcade.Body;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  private bar: Phaser.GameObjects.Graphics;
  private tele: Phaser.GameObjects.Graphics;
  r: number;
  hp: number;
  maxHp: number;
  dmg: number;
  speed: number;
  scale: number;
  alive = true;
  ready = false;
  /** Time since spawn. */
  t = 0;
  state = 'idle';
  timer = 0;
  heading = Math.PI / 2;
  phase = 1;
  private crown?: Phaser.GameObjects.Image;
  private signature?: { x: number; y: number; remaining: number };
  split = false;
  counter = 0;
  shieldHits = 0;
  private lockA = 0;
  private target = { x: 0, y: 0 };
  private knock = new Phaser.Math.Vector2();
  private slowT = 0;
  private venom = 0;
  private venomTick = 0;

  poison(): void {
    this.venom = 3;
  }

  private burnT = 0;
  private burnDps = 0;
  private burnTick = 0;
  private flashT = 0;
  private detourT = 0;
  private detourSign = 1;
  private lastPos = { x: 0, y: 0, t: 0 };
  private hover = 0; // flyers: height above their shadow
  private jumpZ = 0; // Fondue hop height
  private cycleStart = -1;

  constructor(private scene: RunScene, def: EnemyDef, x: number, y: number, o: SpawnOpts = {}) {
    this.def = def;
    const ch = scene.run.chapter;
    const roomMul = 1 + 0.03 * (scene.run.room - 1);
    this.scale = (def.scale ?? 1) * (o.scale ?? 1);
    this.r = def.r * (o.scale ?? 1);
    this.maxHp = Math.round(def.hp * ch.hpMul * (def.rank ? 1 : roomMul));
    this.hp = o.hp ?? this.maxHp;
    if (o.hp) this.maxHp = Math.max(this.maxHp / 2, o.hp);
    this.dmg = Math.round(def.dmg * ch.dmgMul * (scene.run.room <= 2 ? .85 : 1));
    this.speed = def.speed * (1 + 0.08 * (ch.id - 1));
    this.split = !!o.split;
    if (this.split) this.phase = 2;
    if (def.behavior === 'shield') this.shieldHits = 6;

    this.zone = scene.add.zone(x, y, this.r * 2, this.r * 2);
    scene.physics.add.existing(this.zone);
    this.body = this.zone.body as Phaser.Physics.Arcade.Body;
    this.body.setCircle(this.r);
    if (def.behavior === 'turret' || def.behavior === 'mb-turret') this.body.setImmovable(true);
    (def.fly ? scene.airGroup : scene.groundGroup).add(this.zone);

    this.shadow = scene.add
      .image(x, y, 'shadow')
      .setDepth(DEPTH.decal)
      .setScale((this.r * 2.4) / 64, (this.r * 2.4) / 64);
    this.sprite = scene.add.image(x, y, def.tex).setScale(0);
    if (PAINTED && (def.tex === 'mouchard' || def.tex === 'goutte')) {
      this.cycleStart = def.fly ? 0 : 4;
      this.sprite.setTexture('soot-cycle', this.cycleStart);
    }
    this.bar = scene.add.graphics().setDepth(DEPTH.text - 2);
    this.tele = scene.add.graphics().setDepth(DEPTH.decal + 1);
    if (def.fly) this.hover = def.rank ? 60 : 38;
    this.heading = Math.atan2(scene.hero.y - y, scene.hero.x - x);

    const spawnMs = o.quick ? 160 : def.rank === 'boss' ? 900 : 480;
    scene.fx.animateBurst('smoke', x, y - 14, Math.max(88, def.r * 3), spawnMs);
    scene.fx.puff(x, y - 10, o.quick ? 4 : 10);
    scene.tweens.add({
      targets: this.sprite,
      scale: this.scale,
      duration: spawnMs,
      ease: 'Back.Out',
      onComplete: () => {
        this.ready = true;
      },
    });
    this.timer = Phaser.Math.FloatBetween(0.6, 1.4);
    this.sync(0);
  }

  get x(): number {
    return this.zone.x;
  }

  get y(): number {
    return this.zone.y;
  }

  /** Visual center: where shots aim and hit. */
  get cy(): number {
    return this.y - this.sprite.height * this.scale * 0.18 - this.hover - this.jumpZ;
  }

  get isBoss(): boolean {
    return !!this.def.rank;
  }

  private get hero() {
    return this.scene.hero;
  }

  private angleToHero(): number {
    return Math.atan2(this.hero.y - this.y, this.hero.x - this.x);
  }

  private slowMul(): number {
    return this.slowT > 0 ? 0.6 : 1;
  }

  update(dt: number): void {
    if (!this.alive) return;
    this.t += dt;
    this.slowT = Math.max(0, this.slowT - dt);
    this.flashT = Math.max(0, this.flashT - dt);
    this.tele.clear();

    if (this.venom > 0) {
      this.venom -= dt;
      this.venomTick -= dt;
      if (this.venomTick <= 0) {
        this.venomTick = .75;
        this.hurt(this.scene.run.stats.atk * .22, { silent: true, color: '#bfff60' });
        if (!this.alive) return;
      }
    }
    // Burning
    if (this.burnT > 0) {
      this.burnT -= dt;
      this.burnTick -= dt;
      if (Math.random() < dt * 10) this.scene.fx.ember(this.x + Phaser.Math.Between(-12, 12), this.cy);
      if (this.burnTick <= 0) {
        this.burnTick = 0.5;
        this.hurt(this.burnDps * 0.5, { silent: true, color: '#F2A93B' });
        if (!this.alive) return;
      }
    }

    if (!this.ready) {
      this.body.setVelocity(0, 0);
      this.sync(dt);
      return;
    }

    const v = new Phaser.Math.Vector2(0, 0);
    const oldPhase = this.phase;
    this.behave(dt, v);
    if (oldPhase !== this.phase) {
      this.scene.fx.ring(this.x,this.cy,this.r*3,0xff653c);
      this.scene.fx.burst(this.x,this.cy,24,0xffc15e);
      if (this.def.rank === 'boss') {
        this.signature = { x: this.hero.x, y: this.hero.y, remaining: 1.65 };
        const attack = ['Marée noire', 'Nef ardente', 'Double spirale', 'Épines', 'Coulée'][this.scene.run.chapter.id - 1];
        this.scene.bossName = this.def.name + ' · Furie';
        this.scene.fx.number(this.x, this.cy - 90, attack, { color: '#ffad75' });
      } else this.scene.fx.number(this.x,this.cy-90,'Furie !',{color:'#ffad75'});
    }

    if (this.signature) this.castSignature(dt);

    // knockback decays
    this.knock.scale(Math.pow(0.0005, dt));
    this.body.setVelocity(v.x + this.knock.x, v.y + this.knock.y);
    this.sync(dt);
  }

  /** One cast on the phase transition. The warning and hit test share the same bounds. */
  private castSignature(dt: number) {
    const target = this.signature!;
    const id = this.scene.run.chapter.id;
    const { x, y } = target;
    target.remaining -= dt;
    const fire = target.remaining <= 0;
    const g = this.tele.lineStyle(4, 0xff795a).fillStyle(0xff5634, .13);
    let hit = false;
    if (id === 3) {
      g.strokeCircle(this.x, this.cy, this.r + 10 + 35 * target.remaining);
      if (fire) {
        this.ring(8, { speed: 184, turn: .55 }, 0);
        this.ring(8, { speed: 215, turn: -.55 }, TAU / 16);
      }
    } else for (const offset of [-1, 0, 1]) {
      const px = x + offset * 196;
      const py = y + offset * 202;
      if (id === 2 || id === 5) {
        const vertical = id === 2;
        const left = vertical ? px - 38 : AX0, top = vertical ? AY0 : py - 38;
        const width = vertical ? 76 : AX1 - AX0, height = vertical ? AY1 - AY0 : 76;
        if (left + width < AX0 || left > AX1 || top + height < AY0 || top > AY1) continue;
        g.fillRect(left, top, width, height).strokeRect(left, top, width, height);
        if (fire) {
          this.scene.fx.burst(left + width / 2, top + height / 2, 14, C.flameHi);
          hit ||= Math.abs(vertical ? this.hero.x - px : this.hero.y - py) <= 38;
        }
      } else {
        const cy = id === 4 ? y + offset * 100 : y;
        if (px < AX0 || px > AX1 || cy < AY0 || cy > AY1) continue;
        g.fillCircle(px, cy, 80).strokeCircle(px, cy, 80);
        if (fire) {
          if (id === 1) this.scene.addPuddle(px, cy, 80);
          this.scene.fx.ring(px, cy, 80, id === 1 ? C.soot : C.moss);
          hit ||= Math.hypot(this.hero.x - px, this.hero.y - cy) <= 80;
        }
      }
    }
    if (fire) this.signature = undefined;
    if (hit) this.scene.damageHero(this.dmg);
  }

  private behave(dt: number, v: Phaser.Math.Vector2): void {
    const b = this.def.behavior;
    const sp = this.speed * this.slowMul() * (this.def.id === 'rat' ? 1 + .65*Math.sin(this.t*9) : 1);
    switch (b) {
      case 'chaser':
      case 'splitter':
        this.chase(dt, v, sp);
        break;
      case 'shield': {
        const want = this.angleToHero();
        this.heading = rotateTowards(this.heading, want, 1.3 * dt);
        this.chase(dt, v, sp, this.heading);
        this.timer -= dt;
        if (this.timer <= 0) {
          this.timer = 3;
          this.shoot(this.angleToHero(), { speed: 280 });
        }
        break;
      }
      case 'turret':
        this.turret(dt);
        break;
      case 'flyer':
        this.flyer(dt, v, sp);
        break;
      case 'charger':
        this.charger(dt, v, sp, false);
        break;
      case 'mb-charger':
        this.charger(dt, v, sp, true);
        break;
      case 'mb-turret':
        this.motherTurret(dt);
        break;
      case 'mb-flyer':
        this.bigFlyer(dt, v, sp);
        break;
      case 'boss-roots':
      case 'boss-forge':
        this.guardian(dt, v, sp, b === 'boss-forge');
        break;
      case 'boss-fondue':
        this.fondue(dt, v);
        break;
      case 'boss-lustre':
        this.lustre(dt, v, sp);
        break;
      case 'boss-eteignoir':
        this.eteignoir(dt, v, sp);
        break;
    }
  }

  private guardian(dt: number, v: Phaser.Math.Vector2, speed: number, forge: boolean): void {
    this.timer -= dt;
    if (this.hp < this.maxHp / 2) this.phase = 2;
    if (this.state === 'idle') {
      if (forge) this.chase(dt, v, speed);
      if (this.timer > 0) return;
      this.state = 'aim';
      this.timer = 1.1;
      this.target = { x: this.hero.x, y: this.hero.y };
      this.lockA = this.angleToHero();
      sfx.telegraph();
    }
    const radius = forge ? 100 : 80;
    const offsets = forge ? [0] : [-165, 0, 165];
    for (const dx of offsets) {
      const x = this.target.x + dx;
      if (x < AX0 || x > AX1) continue;
      this.marker(x, this.target.y, radius, 1 - Math.max(0, this.timer) / 1.1);
      if (this.timer > 0) continue;
      this.scene.fx.ring(x, this.target.y, radius, forge ? C.ember : C.moss);
      if (Math.hypot(this.hero.x - x, this.hero.y - this.target.y) < radius) this.scene.damageHero(this.dmg);
    }
    if (this.timer > 0) return;
    if (forge) {
      if (++this.counter % 2) this.fan(5 + this.phase * 2, 1.6, {speed: 345}, this.lockA);
      else this.ring(10 + this.phase * 2, {speed: 225, turn: .35}, this.lockA);
    } else {
      this.ring(10, {speed: 185, turn: this.counter++ % 2 ? .5 : -.5});
      if (this.phase === 2 && this.scene.countAlive('sphinx') < 2)
        this.scene.spawnEnemy('sphinx', this.x, this.y + 110);
    }
    this.state = 'idle';
    this.timer = this.phase === 2 ? 1.15 : 1.75;
  }

  /* ---------------- shared helpers ---------------- */

  private chase(dt: number, v: Phaser.Math.Vector2, sp: number, angle = this.angleToHero()): void {
    // Detour when stuck against an obstacle.
    if (this.t - this.lastPos.t > 0.35) {
      const moved = Math.hypot(this.x - this.lastPos.x, this.y - this.lastPos.y);
      if (moved < sp * 0.35 * 0.3 && this.detourT <= 0) {
        this.detourT = 0.6;
        this.detourSign = Math.random() < 0.5 ? -1 : 1;
      }
      this.lastPos = { x: this.x, y: this.y, t: this.t };
    }
    let a = angle;
    if (this.detourT > 0) {
      this.detourT -= dt;
      a += (this.detourSign * Math.PI) / 2;
    }
    v.set(Math.cos(a) * sp, Math.sin(a) * sp);
  }

  shoot(angle: number, o: { speed?: number; scale?: number; turn?: number; accel?: number; dmg?: number } = {}): void {
    this.scene.enemyShoot(this.x, this.cy, angle, {
      dmg: o.dmg ?? this.dmg,
      speed: o.speed ?? 300,
      scale: o.scale,
      turn: o.turn,
      accel: o.accel,
    });
  }

  private fan(n: number, spread: number, o: { speed?: number; scale?: number } = {}, center = this.angleToHero()): void {
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? center : center - spread / 2 + (spread * i) / (n - 1);
      this.shoot(a, o);
    }
    sfx.enemyShot();
  }

  private ring(n: number, o: { speed?: number; scale?: number; turn?: number } = {}, offset = Math.random() * TAU): void {
    for (let i = 0; i < n; i++) this.shoot(offset + (TAU * i) / n, o);
    sfx.enemyShot();
  }

  private pulse(k: number): void {
    // telegraph: swell and glow
    const s = this.scale * (1 + 0.12 * Math.sin(k * Math.PI * 6) * k);
    this.sprite.setScale(s);
    if (Math.floor(k * 10) % 2 === 0) this.sprite.setTint(0xffd9a8);
    else this.sprite.clearTint();
  }

  private chargeLane(angle: number, length: number, progress: number): void {
    // Draw in local coordinates so the warning rotates with the locked aim.
    const g = this.tele;
    const r = this.r;
    g.save().translateCanvas(this.x, this.y).rotateCanvas(angle);
    g.fillStyle(0xf43243, 0.22 + 0.22 * progress).fillRect(0, -r, length, 2 * r);
    g.lineStyle(3, 0xff796b, 0.9);
    for (let x = 0; x < length - 12; x += 25) {
      g.lineBetween(x, -r, x + 12, -r);
      g.lineBetween(x, r, x + 12, r);
    }
    g.lineStyle(6, 0xffcf98, 0.7 + 0.3 * progress);
    for (let x = 50; x < length - 12; x += 58) {
      g.beginPath().moveTo(x, -r * 0.55).lineTo(x + 12, 0).lineTo(x, r * 0.55).strokePath();
    }
    g.restore();
  }

  private marker(x: number, y: number, radius: number, k: number): void {
    const g = this.tele;
    g.fillStyle(C.ember, 0.12 + 0.18 * k);
    g.fillCircle(x, y, radius);
    g.lineStyle(3, C.ember, 0.5 + 0.4 * k);
    g.strokeCircle(x, y, radius * k);
    g.strokeCircle(x, y, radius);
  }

  /* ---------------- regular enemies ---------------- */

  private turret(dt: number): void {
    this.timer -= dt * this.slowMul();
    if (this.state === 'idle' && this.timer <= 0) {
      this.state = 'aim';
      this.timer = 0.5;
      sfx.telegraph();
    } else if (this.state === 'aim') {
      this.pulse(1 - this.timer / 0.5);
      if (this.timer <= 0) {
        this.sprite.clearTint().setScale(this.scale);
        this.fan(3, 0.56, { speed: 300 });
        this.state = 'idle';
        this.timer = Phaser.Math.FloatBetween(1.6, 2.4);
      }
    }
  }

  private flyer(dt: number, v: Phaser.Math.Vector2, sp: number): void {
    this.timer -= dt;
    const a = this.angleToHero();
    if (this.state === 'dash') {
      v.set(Math.cos(this.lockA) * sp * 2.6, Math.sin(this.lockA) * sp * 2.6);
      if (this.timer <= 0) {
        this.state = 'idle';
        this.timer = Phaser.Math.FloatBetween(2.2, 3.4);
      }
      return;
    }
    const wig = Math.sin(this.t * 3.2 + this.zone.x * 0.01) * 1.1;
    v.set(Math.cos(a + wig) * sp, Math.sin(a + wig) * sp);
    if (this.timer <= 0) {
      this.state = 'dash';
      this.lockA = a;
      this.timer = 0.42;
    }
  }

  private charger(dt: number, v: Phaser.Math.Vector2, sp: number, mini: boolean): void {
    this.timer -= dt;
    const aimTime = mini ? 0.85 : 0.65;
    switch (this.state) {
      case 'idle':
      case 'walk':
        this.chase(dt, v, sp * 0.8);
        if (this.timer <= 0) {
          this.state = 'aim';
          this.timer = aimTime;
          sfx.telegraph();
        }
        break;
      case 'aim': {
        const k = 1 - this.timer / aimTime;
        if (k < 0.75) this.lockA = this.angleToHero();
        this.chargeLane(this.lockA, mini ? 520 : 380, k);
        this.pulse(k);
        if (this.timer <= 0) {
          this.sprite.clearTint().setScale(this.scale);
          this.state = 'charge';
          this.timer = mini ? 1.1 : 0.85;
          sfx.charge();
        }
        break;
      }
      case 'charge': {
        const cs = mini ? 660 : 560;
        v.set(Math.cos(this.lockA) * cs, Math.sin(this.lockA) * cs);
        if (Math.random() < 0.5) this.scene.fx.step(this.x, this.y + this.r * 0.5);
        const b = this.body.blocked;
        if (this.timer <= 0 || (this.t > 0.1 && (b.left || b.right || b.up || b.down))) {
          this.state = 'stun';
          this.timer = mini ? 0.9 : 0.7;
          if (b.left || b.right || b.up || b.down) {
            sfx.thud();
            this.scene.fx.shake(mini ? 0.01 : 0.004, 140);
          }
          if (mini) {
            this.ring(this.phase > 1 ? 16 : 12, { speed: 260 });
            this.scene.fx.ring(this.x, this.y, 140, C.ember);
          }
        }
        break;
      }
      case 'stun':
        this.sprite.setRotation(Math.sin(this.t * 30) * 0.06 * (this.timer > 0 ? 1 : 0));
        if (this.timer <= 0) {
          this.sprite.setRotation(0);
          this.state = 'walk';
          this.timer = Phaser.Math.FloatBetween(1.2, 2);
        }
        break;
    }
    if (mini && this.phase === 1 && this.hp < this.maxHp / 2) this.phase = 2;
  }

  /* ---------------- mini-bosses ---------------- */

  private motherTurret(dt: number): void {
    this.timer -= dt * this.slowMul();
    if (this.phase === 1 && this.hp < this.maxHp / 2) {
      this.phase = 2;
      this.scene.fx.ring(this.x, this.cy, 160, C.soot);
    }
    switch (this.state) {
      case 'idle':
        if (this.timer <= 0) {
          this.state = 'spiral';
          this.timer = 2.6;
          this.counter = 0;
        }
        break;
      case 'spiral':
        this.counter -= dt;
        if (this.counter <= 0) {
          this.counter = 0.13;
          const arms = this.phase > 1 ? 4 : 3;
          const base = this.t * 2.1;
          for (let i = 0; i < arms; i++) this.shoot(base + (TAU * i) / arms, { speed: 230 });
          sfx.enemyShot();
        }
        if (this.timer <= 0) {
          this.state = 'fan';
          this.timer = 1.2;
          this.counter = 3;
        }
        break;
      case 'fan':
        if (this.timer <= 0) {
          this.fan(5, 0.9, { speed: 320 });
          this.counter--;
          this.timer = 0.4;
          if (this.counter <= 0) {
            this.state = 'summon';
            this.timer = 0.8;
          }
        }
        break;
      case 'summon':
        if (this.timer <= 0) {
          const minion = this.def.id === 'mortier' ? 'diablotin' : 'goutte';
          if (this.scene.countAlive(minion) < 4) {
            for (const dx of [-90, 90]) this.scene.spawnEnemy(minion, this.x + dx, this.y + 60, { quick: true });
            sfx.spawn();
          }
          this.state = 'idle';
          this.timer = this.phase > 1 ? 0.6 : 1.2;
        }
        break;
    }
  }

  private bigFlyer(dt: number, v: Phaser.Math.Vector2, sp: number): void {
    this.timer -= dt;
    if (this.phase === 1 && this.hp < this.maxHp / 2) this.phase = 2;
    const homeY = AY0 + 200;
    switch (this.state) {
      case 'idle': {
        const tx = Phaser.Math.Clamp(this.hero.x + Math.sin(this.t) * 160, AX0 + 80, AX1 - 80);
        v.set((tx - this.x) * 1.6, (homeY - this.y) * 1.6);
        v.limit(sp * 1.4);
        if (this.timer <= 0) {
          this.state = 'aim';
          this.timer = 0.7;
          this.target = { x: this.hero.x, y: this.hero.y };
          sfx.telegraph();
        }
        break;
      }
      case 'aim':
        this.marker(this.target.x, this.target.y, 70, 1 - this.timer / 0.7);
        if (this.timer <= 0) {
          this.state = 'dive';
          this.timer = 1;
          sfx.charge();
        }
        break;
      case 'dive': {
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const d = Math.hypot(dx, dy);
        if (d < 24 || this.timer <= 0) {
          this.ring(this.phase > 1 ? 14 : 10, { speed: 250 });
          this.scene.fx.ring(this.x, this.y, 120, C.soot);
          this.scene.fx.shake(0.006, 120);
          this.state = 'rise';
          this.timer = 1.1;
          this.counter = 0;
        } else v.set((dx / d) * 720, (dy / d) * 720);
        break;
      }
      case 'rise':
        v.set(0, (homeY - this.y) * 2.2);
        this.counter -= dt;
        if (this.counter <= 0) {
          this.counter = 0.45;
          this.fan(this.phase > 1 ? 5 : 3, 0.6, { speed: 330 });
        }
        if (this.timer <= 0) {
          this.state = 'idle';
          this.timer = this.phase > 1 ? 1.6 : 2.4;
        }
        break;
    }
  }

  /* ---------------- bosses ---------------- */

  private fondue(dt: number, v: Phaser.Math.Vector2): void {
    this.timer -= dt * this.slowMul();
    if (!this.split && this.hp < this.maxHp / 2) {
      this.splitInTwo();
      return;
    }
    const hopTime = 0.75;
    switch (this.state) {
      case 'idle':
        this.chase(dt, v, this.speed * 0.5 * this.slowMul());
        if (this.timer <= 0) {
          this.counter++;
          if (this.counter % 4 === 0) {
            this.state = 'spit';
            this.timer = 0.6;
            sfx.telegraph();
          } else {
            this.state = 'crouch';
            this.timer = 0.4;
          }
        }
        break;
      case 'crouch': {
        const k = 1 - this.timer / 0.4;
        this.sprite.setScale(this.scale * (1 + 0.15 * k), this.scale * (1 - 0.18 * k));
        if (this.timer <= 0) {
          this.state = 'hop';
          this.timer = hopTime;
          const tx = Phaser.Math.Clamp(this.hero.x + Phaser.Math.Between(-40, 40), AX0 + this.r, AX1 - this.r);
          const ty = Phaser.Math.Clamp(this.hero.y + Phaser.Math.Between(-40, 40), AY0 + this.r, AY1 - this.r);
          this.target = { x: tx, y: ty };
          this.lockA = Math.hypot(tx - this.x, ty - this.y) / hopTime;
          this.body.checkCollision.none = true;
        }
        break;
      }
      case 'hop': {
        const k = 1 - this.timer / hopTime;
        this.jumpZ = Math.sin(Math.min(1, k) * Math.PI) * 150;
        this.marker(this.target.x, this.target.y, this.r * 1.1, k);
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const d = Math.hypot(dx, dy);
        if (d > 4) v.set((dx / d) * this.lockA, (dy / d) * this.lockA);
        if (this.timer <= 0) {
          this.jumpZ = 0;
          this.body.checkCollision.none = false;
          this.scene.fx.shake(0.012, 180);
          this.scene.fx.puff(this.x, this.y, 16);
          sfx.thud();
          this.ring(this.phase > 1 || this.split ? 14 : 10, { speed: 240 });
          this.scene.addPuddle(this.x, this.y, this.r * 1.2);
          this.state = 'idle';
          this.timer = this.split ? 0.7 : 1;
        }
        break;
      }
      case 'spit': {
        const k = 1 - this.timer / 0.6;
        this.pulse(k);
        if (this.timer <= 0) {
          this.sprite.clearTint().setScale(this.scale);
          this.fan(7, 1.2, { speed: 300 });
          this.state = 'idle';
          this.timer = 0.9;
        }
        break;
      }
    }
  }

  private splitInTwo(): void {
    this.split = true;
    this.phase = 2;
    const half = this.hp / 2;
    this.hp = half;
    this.maxHp = this.maxHp / 2;
    this.scale *= 0.72;
    this.r *= 0.72;
    this.body.setCircle(this.r);
    this.zone.setSize(this.r * 2, this.r * 2);
    this.sprite.setScale(this.scale);
    this.scene.fx.puff(this.x, this.y, 24);
    this.scene.fx.shake(0.01, 200);
    sfx.boom();
    this.scene.spawnEnemy('fondue', Math.min(AX1 - 80, this.x + 90), this.y, { scale: 0.72, hp: half, split: true, quick: true });
    this.knock.set(-300, 0);
    this.state = 'idle';
    this.timer = 0.8;
  }

  private lustre(dt: number, v: Phaser.Math.Vector2, sp: number): void {
    this.timer -= dt * this.slowMul();
    if (this.phase === 1 && this.hp < this.maxHp / 2) {
      this.phase = 2;
      this.scene.fx.ring(this.x, this.cy, 200, C.soot);
      sfx.boss();
    }
    // drift along the top of the room
    const tx = W / 2 + Math.sin(this.t * 0.6) * 200;
    const ty = AY0 + 270 + Math.sin(this.t * 1.3) * 40;
    v.set((tx - this.x) * 1.5, (ty - this.y) * 1.5);
    v.limit(sp * 1.4);
    switch (this.state) {
      case 'idle':
        if (this.timer <= 0) {
          const pick = this.counter++ % 3;
          if (pick === 1) {
            this.state = 'ring';
            this.timer = 0.6;
            sfx.telegraph();
          } else {
            this.state = 'drop';
            this.timer = 0.95;
            this.dropTargets();
            sfx.telegraph();
          }
        }
        break;
      case 'drop': {
        const k = 1 - this.timer / 0.95;
        for (const p of this.drops) this.marker(p.x, p.y, 58, k);
        if (this.timer <= 0) {
          for (const p of this.drops) this.scene.candleImpact(p.x, p.y, 58, this.dmg);
          this.drops = [];
          this.state = 'idle';
          this.timer = this.phase > 1 ? 0.9 : 1.4;
        }
        break;
      }
      case 'ring': {
        this.pulse(1 - this.timer / 0.6);
        if (this.timer <= 0) {
          this.sprite.clearTint().setScale(this.scale);
          this.ring(16, { speed: 220, turn: this.phase > 1 ? 0.6 : 0.35 });
          if (this.phase > 1) this.scene.time.delayedCall(350, () => this.alive && this.ring(16, { speed: 220, turn: -0.6 }));
          this.state = 'idle';
          this.timer = 1.2;
        }
        break;
      }
    }
  }

  private drops: { x: number; y: number }[] = [];

  private dropTargets(): void {
    const n = this.phase > 1 ? 5 : 3;
    this.drops = [{ x: this.hero.x, y: this.hero.y }];
    for (let i = 1; i < n; i++) {
      this.drops.push({
        x: Phaser.Math.Clamp(this.hero.x + Phaser.Math.Between(-220, 220), AX0 + 40, AX1 - 40),
        y: Phaser.Math.Clamp(this.hero.y + Phaser.Math.Between(-220, 160), AY0 + 40, AY1 - 40),
      });
    }
  }

  private eteignoir(dt: number, v: Phaser.Math.Vector2, sp: number): void {
    this.timer -= dt * this.slowMul();
    if (this.phase === 1 && this.hp < this.maxHp / 2) {
      this.phase = 2;
      this.scene.fx.ring(this.x, this.cy, 220, C.soot);
      sfx.boss();
    }
    // The light shrinks as the fight goes on.
    this.scene.lightMul = Math.max(0.55, this.scene.lightMul - dt * 0.006);
    const keep = Math.max(AY0 + 160, this.hero.y - 330);
    const tx = Phaser.Math.Clamp(this.hero.x + Math.sin(this.t * 0.7) * 120, AX0 + 90, AX1 - 90);
    if (this.state !== 'inhale') {
      v.set((tx - this.x) * 1.2, (keep - this.y) * 1.2);
      v.limit(sp);
    }
    switch (this.state) {
      case 'idle':
        if (this.timer <= 0) {
          const pick = this.counter++ % 4;
          if (pick === 0 || pick === 2) {
            this.state = 'inhale';
            this.timer = 1.7;
            sfx.charge();
          } else if (pick === 1) {
            this.state = 'snuff';
            this.timer = 0.55;
            sfx.telegraph();
          } else {
            this.state = 'summon';
            this.timer = 0.5;
          }
        }
        break;
      case 'inhale': {
        const a = Math.atan2(this.cy - this.hero.y, this.x - this.hero.x);
        const pull = this.phase > 1 ? 170 : 130;
        this.hero.pullX = Math.cos(a) * pull;
        this.hero.pullY = Math.sin(a) * pull;
        if (Math.random() < 0.6) {
          const ang = Math.random() * TAU;
          this.scene.fx.ember(this.x + Math.cos(ang) * 200, this.cy + Math.sin(ang) * 200);
        }
        this.sprite.setScale(this.scale * (1 + 0.05 * Math.sin(this.t * 20)));
        if (this.timer <= 0) {
          this.hero.pullX = this.hero.pullY = 0;
          this.sprite.setScale(this.scale);
          this.state = 'exhale';
          this.timer = 0;
          this.counter2 = 3;
        }
        break;
      }
      case 'exhale':
        if (this.timer <= 0) {
          this.ring(12, { speed: 250, turn: this.phase > 1 ? 0.5 : 0 }, this.counter2 * 0.26);
          this.counter2--;
          this.timer = 0.32;
          if (this.counter2 <= 0) {
            this.state = 'idle';
            this.timer = this.phase > 1 ? 0.8 : 1.3;
          }
        }
        break;
      case 'snuff':
        this.pulse(1 - this.timer / 0.55);
        if (this.timer <= 0) {
          this.sprite.clearTint().setScale(this.scale);
          this.fan(3, 0.5, { speed: 380, scale: 1.7 });
          this.state = 'idle';
          this.timer = 1;
        }
        break;
      case 'summon':
        if (this.timer <= 0) {
          if (this.scene.countAlive('mouchard') < 4) {
            for (const dx of [-110, 110]) this.scene.spawnEnemy('mouchard', this.x + dx, this.y, { quick: true });
            sfx.spawn();
          }
          this.state = 'idle';
          this.timer = 1;
        }
        break;
    }
  }

  private counter2 = 0;

  /* ---------------- damage ---------------- */

  /** Glass bell blocks shots coming from the front. */
  blocks(shot: HeroShot): boolean {
    if (this.def.behavior !== 'shield' || this.shieldHits <= 0) return false;
    const incoming = Math.atan2(-shot.vy, -shot.vx);
    if (Math.abs(Phaser.Math.Angle.Wrap(incoming - this.heading)) > 1.15) return false;
    this.shieldHits--;
    sfx.tink();
    this.scene.fx.burst(shot.x, shot.y, 5, 0xcfe7f2, 0.6);
    if (this.shieldHits <= 0) {
      this.scene.fx.number(this.x, this.cy - 50, 'Brisée !', { color: '#CFE7F2', size: 26 });
      this.scene.fx.burst(this.x, this.cy, 14, 0xcfe7f2, 1);
      this.sprite.setTint(0xb8aab8);
    }
    return true;
  }

  hurt(amount: number, o: { crit?: boolean; burn?: number; frost?: number; from?: number; silent?: boolean; color?: string } = {}): boolean {
    if (!this.alive) return false;
    this.scene.run.report.damage += Math.min(amount,this.hp);
    if (o.crit) this.scene.run.report.crits++;
    this.hp -= amount;
    this.scene.fx.number(this.x, this.cy - this.sprite.displayHeight * 0.35, amount, { crit: o.crit, color: o.color });
    if (!o.silent) {
      this.flashT = o.crit ? .075 : .035;
      if (o.crit) sfx.crit();
      else sfx.hit();
      if (!this.isBoss && this.def.behavior !== 'turret' && o.from !== undefined && this.state !== 'charge') {
        this.knock.set(Math.cos(o.from) * 150, Math.sin(o.from) * 150);
      }
    }
    if (o.burn) {
      this.burnT = 3;
      this.burnDps = Math.max(this.burnDps, this.scene.run.stats.atk * 0.35 * o.burn);
    }
    if (o.frost) {
      if (this.slowT <= 0) this.scene.fx.burst(this.x,this.cy,10,0x8beaff);
      this.slowT = 2;
    }
    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die(): void {
    if (!this.alive) return;
    this.alive = false;
    this.crown?.setVisible(false);
    this.hp = 0;
    this.scene.fx.shatter(this.x, this.cy, this.sprite, this.isBoss, this.scene.run.chapter.id);
    this.scene.fx.puff(this.x, this.cy, this.isBoss ? 24 : 6);
    this.scene.fx.burst(this.x, this.cy, this.isBoss ? 18 : 4, C.soot, this.isBoss ? 1.6 : 0.8);
    if (this.def.behavior === 'splitter') {
      for (const dx of [-22, 22]) this.scene.spawnEnemy('goutte-petite', this.x + dx, this.y, { quick: true });
    }
    this.scene.onEnemyKilled(this);
    this.body.enable = false;
    this.tele.clear();
    this.bar.clear();
    this.sprite.clearTint();
    const melts = ['goutte', 'scindeur', 'fondue'].includes(this.def.tex);
    const crumble = this.def.behavior === 'turret' || this.def.behavior === 'shield';
    const spin = this.def.fly ? 255 : melts ? 0 : crumble ? 12 : 50;
    const lift = this.def.fly ? -82 : melts ? 16 : crumble ? 25 : -22;
    if (!save.opts.reduced && (melts || this.def.fly || crumble)) {
      const color = melts ? 0xaf71ff : crumble ? 0xffb349 : 0x98e7ff;
      this.scene.fx.burst(this.x, this.cy, 8, color);
      if (melts) this.scene.fx.ring(this.x, this.y, 52, color, 240, 4);
      if (this.def.fly) this.scene.fx.animateBurst('smoke', this.x, this.cy - 30, 94, 300);
    }
    this.scene.tweens.add({
      targets: this.sprite,
      y: this.sprite.y + (save.opts.reduced ? 0 : lift),
      angle: save.opts.reduced ? 0 : spin * (this.sprite.flipX ? -1 : 1),
      duration: this.isBoss ? 560 : 190,
      ease: 'Quad.Out',
    });
    this.scene.tweens.add({
      targets: [this.sprite, this.shadow],
      scaleX: melts ? this.scale * 1.45 : crumble ? this.scale * .85 : 0,
      scaleY: 0,
      alpha: 0,
      duration: this.isBoss ? 700 : 220,
      ease: 'Back.In',
      onComplete: () => this.destroy(),
    });
  }

  /* ---------------- rendering ---------------- */

  private actionPose(): boolean {
    switch (this.def.behavior) {
      case 'turret': return this.state === 'aim';
      case 'mb-turret': return this.state === 'spiral' || this.state === 'fan';
      case 'charger':
      case 'mb-charger': return this.state === 'charge' || (this.state === 'aim' && this.timer < .3);
      case 'splitter': return this.t % 1.4 > 1;
      case 'shield': return this.t % .8 < .32;
      case 'mb-flyer': return this.state === 'dive' || this.t % .36 < .16;
      case 'boss-fondue': return this.state === 'hop' || this.state === 'spit';
      case 'boss-lustre': return this.state === 'ring' || this.state === 'drop';
      case 'boss-eteignoir': return this.state === 'inhale' || this.state === 'snuff' || this.state === 'summon';
      default: return false;
    }
  }

  sync(dt: number): void {
    const { x, y } = this;
    const h = this.sprite.height * this.scale;
    let bob = 0;
    if (this.def.fly) bob = Math.sin(this.t * 6 + x * 0.01) * 6;
    if (this.cycleStart >= 0) {
      const frame = this.cycleStart + Math.floor(this.t * (this.def.fly ? 14 : 8)) % 4;
      if (Number(this.sprite.frame.name) !== frame) this.sprite.setFrame(frame);
    } else if (PAINTED && this.ready && this.scene.textures.exists('action-' + this.def.tex)) {
      const key = this.actionPose() ? 'action-' + this.def.tex : this.def.tex;
      if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
      if (this.def.behavior === 'boss-lustre') this.sprite.rotation = .12 * Math.sin(this.t * 3);
      if (this.def.behavior === 'shield') this.sprite.rotation = .08 * Math.sin(this.t * 7.85);
      if (this.def.behavior === 'mb-charger') this.sprite.setFlipX(Math.cos(this.lockA) < 0);
    }
    const lift = h * 0.18 + this.hover + this.jumpZ;
    this.sprite.setPosition(x, y - lift + bob).setDepth(DEPTH.world + y + (this.def.fly ? 400 : 0));
    this.shadow.setPosition(x, y + this.r * 0.55);
    const shadowK = this.jumpZ > 0 ? 1 - this.jumpZ / 300 : 1;
    this.shadow.setScale(((this.r * 2.4) / 64) * shadowK, ((this.r * 2.4) / 64) * shadowK);

    if (this.ready && this.alive && this.state !== 'aim' && this.state !== 'crouch' && this.state !== 'spit' && this.state !== 'ring' && this.state !== 'snuff' && this.state !== 'inhale') {
      // idle life: chasers squash, flyers flap
      const b = this.def.behavior;
      if (this.cycleStart >= 0) {
        this.sprite.setScale(this.scale);
      } else if (b === 'chaser' || b === 'splitter' || b === 'shield' || b === 'boss-fondue') {
        const k = Math.sin(this.t * (b === 'boss-fondue' ? 5 : 11));
        this.sprite.setScale(this.scale * (1 + k * 0.05), this.scale * (1 - k * 0.06));
      } else if (this.def.fly) {
        this.sprite.setScale(this.scale * (1 + Math.sin(this.t * 18) * 0.05), this.scale);
      }
      if (b !== 'charger' && b !== 'mb-charger') this.sprite.setFlipX(this.def.id === 'rat' ? this.hero.x > x : this.hero.x < x);
    }

    // A closing arc signals release, even when the target is off screen.
    if (this.isBoss && ['aim', 'ring', 'spit', 'drop', 'snuff', 'crouch', 'inhale'].includes(this.state)) {
      const remaining = Phaser.Math.Clamp(this.timer / .6, 0, 1);
      const radius = this.r + 10;
      this.tele.lineStyle(6, 0x321427).strokeCircle(x, this.cy, radius);
      this.tele.lineStyle(4, remaining < .25 ? 0xff7554 : C.flameHi)
        .beginPath().arc(x, this.cy, radius, -Math.PI / 2, Math.PI * (1.5 - 2 * remaining)).strokePath();
    }
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    else if (this.slowT > 0) this.sprite.setTint(0x9fd3ff);
    else if (this.shieldHits <= 0 && this.def.behavior === 'shield') this.sprite.setTint(0xb8aab8);
    else if (this.sprite.tintFill || !['aim','spit','ring','snuff'].includes(this.state)) this.sprite.clearTint();

    if (this.phase > 1 && this.def.rank === 'boss') {
      this.crown ??= this.scene.add.image(x, y, 'relics', 4).setDisplaySize(this.r, this.r * .8);
      this.crown.setPosition(x, this.sprite.y - this.sprite.displayHeight * .48).setDepth(this.sprite.depth + 1);
    }
    if (this.phase > 1) {
      if (this.flashT <= 0 && this.slowT <= 0 && this.state === 'idle') this.sprite.setTint(0xff9776);
      const aura = this.tele.lineStyle(4,0xff7029,.85);
      for (let i=0;i<6;i++) {
        const a = i*TAU/6 + this.t*1.7;
        aura.beginPath().arc(x,this.cy,this.r*1.27,a,a+.62).strokePath();
        aura.fillStyle(0xffd871).fillCircle(x+Math.cos(a)*this.r*1.27,this.cy+Math.sin(a)*this.r*1.27,5);
      }
    }
    if (this.slowT > 0) this.tele.lineStyle(3,0x97eaff,.85).strokeCircle(x,this.cy,this.r+6);
    if (this.burnT > 0) {
      for (let i=-1;i<=1;i++) {
        const px=x+i*this.r*.55;
        this.tele.fillStyle(0xff8222,.9).fillTriangle(px-6,y+6,px+6,y+6,px,y-12-9*Math.sin(this.t*16+i));
      }
    }
    if (this.def.behavior === 'shield' && this.shieldHits > 0 && this.ready) {
      const g = this.tele;
      g.lineStyle(6, 0xcfe7f2, 0.7);
      g.beginPath();
      g.arc(x, y - h * 0.18, this.r + 18, this.heading - 1.0, this.heading + 1.0);
      g.strokePath();
    }

    // small HP bar for regular enemies once hurt
    if (!this.isBoss && this.hp < this.maxHp && this.alive) {
      const g = this.bar;
      g.clear();
      const w = Math.max(44, this.r * 2.2);
      const by = y - lift - h * 0.5 - 12;
      g.fillStyle(C.ink, 0.9);
      g.fillRect(x - w / 2 - 2, by - 2, w + 4, 9);
      g.fillStyle(C.ember, 1);
      g.fillRect(x - w / 2, by, w * Math.max(0, this.hp / this.maxHp), 5);
    }
    void dt;
  }

  destroy(): void {
    this.crown?.destroy();
    this.sprite.destroy();
    this.shadow.destroy();
    this.bar.destroy();
    this.tele.destroy();
    this.zone.destroy();
  }
}

function rotateTowards(a: number, target: number, maxStep: number): number {
  const d = Phaser.Math.Angle.Wrap(target - a);
  return a + Phaser.Math.Clamp(d, -maxStep, maxStep);
}
