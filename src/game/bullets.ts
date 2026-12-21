import Phaser from 'phaser';
import { AX0, AX1, AY0, AY1, DEPTH } from '../config';
import type { Enemy } from './Enemy';

// Bullets don't use Arcade bodies: they move and collide by hand, which keeps
// piercing, ricochets and wall bounces simple and cheap.

export interface Solid {
  hit?: () => void;
  x: number;
  y: number;
  w: number;
  h: number;
}

abstract class Shot {
  img: Phaser.GameObjects.Image;
  vx = 0;
  vy = 0;
  r = 8;
  life = 0;
  alive = false;

  constructor(scene: Phaser.Scene, frame: number) {
    this.img = scene.add.image(0, 0, 'combat', frame).setVisible(false).setActive(false);
  }

  get x(): number {
    return this.img.x;
  }

  get y(): number {
    return this.img.y;
  }

  kill(): void {
    this.alive = false;
    this.img.setVisible(false).setActive(false);
  }

  protected move(dt: number): void {
    this.img.x += this.vx * dt;
    this.img.y += this.vy * dt;
  }

  /** Returns the hit axis ('x' or 'y') if the shot is inside a solid or an outer wall. */
  protected hitWall(solids: Solid[], breakable = false): 'x' | 'y' | null {
    const { x, y } = this.img;
    const r = this.r * 0.6;
    if (x < AX0 + r || x > AX1 - r) return 'x';
    if (y < AY0 + r || y > AY1 - r) return 'y';
    for (const s of solids) {
      if (x > s.x - r && x < s.x + s.w + r && y > s.y - r && y < s.y + s.h + r) {
        if (breakable) s.hit?.();
        const px = x - this.vx / 60;
        const py = y - this.vy / 60;
        const wasInX = px > s.x - r && px < s.x + s.w + r;
        const wasInY = py > s.y - r && py < s.y + s.h + r;
        if (wasInX && !wasInY) return 'y';
        if (wasInY && !wasInX) return 'x';
        return Math.abs(this.vx) > Math.abs(this.vy) ? 'x' : 'y';
      }
    }
    return null;
  }
}

export class HeroShot extends Shot {
  dmg = 0;
  crit = false;
  pierce = 0;
  ricochet = 0;
  bounces = 0;
  burn = 0;
  frost = 0;
  hits = new Set<Enemy>();
  small = false;

  fire(x: number, y: number, angle: number, speed: number, o: Partial<HeroShot>, scale: number): void {
    this.alive = true;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.dmg = o.dmg ?? 1;
    this.crit = o.crit ?? false;
    this.pierce = o.pierce ?? 0;
    this.ricochet = o.ricochet ?? 0;
    this.bounces = o.bounces ?? 0;
    this.burn = o.burn ?? 0;
    this.frost = o.frost ?? 0;
    this.small = o.small ?? false;
    this.hits.clear();
    this.life = 1.25;
    this.r = 10 * scale;
    this.img.setTexture('combat', 0);
    this.img
      .setPosition(x, y)
      .setRotation(angle)
      .setOrigin(.76, .5) // Align the hot core with the collision point.
      .setDisplaySize(scale * (this.small ? 30 : 48), scale * (this.small ? 16 : 25))
      .setTint(this.frost ? 0xcfe7f2 : this.crit ? 0xfff2c4 : 0xffffff)
      .setDepth(DEPTH.bullets)
      .setVisible(true)
      .setActive(true);
  }

  aimAt(tx: number, ty: number): void {
    const a = Math.atan2(ty - this.img.y, tx - this.img.x);
    const sp = Math.hypot(this.vx, this.vy);
    this.vx = Math.cos(a) * sp;
    this.vy = Math.sin(a) * sp;
    this.img.setRotation(a);
    this.life = Math.max(this.life, 0.6);
  }

  /** Moves; returns false when the shot should disappear. */
  step(dt: number, solids: Solid[]): boolean {
    this.life -= dt;
    if (this.life <= 0) return false;
    this.move(dt);
    const axis = this.hitWall(solids, true);
    if (axis) {
      if (this.bounces <= 0) return false;
      this.bounces--;
      this.img.x -= this.vx * dt;
      this.img.y -= this.vy * dt;
      if (axis === 'x') this.vx = -this.vx;
      else this.vy = -this.vy;
      this.img.setRotation(Math.atan2(this.vy, this.vx));
      this.hits.clear();
      this.life = Math.max(this.life, 0.5);
    }
    return true;
  }
}

export interface EnemyShotOpts {
  dmg: number;
  speed: number;
  scale?: number;
  accel?: number; // px/s²
  turn?: number; // rad/s, for curving patterns
  life?: number;
  tint?: number;
}

export class EnemyShot extends Shot {
  dmg = 0;
  accel = 0;
  turn = 0;

  fire(x: number, y: number, angle: number, o: EnemyShotOpts): void {
    this.alive = true;
    this.vx = Math.cos(angle) * o.speed;
    this.vy = Math.sin(angle) * o.speed;
    this.dmg = o.dmg;
    this.accel = o.accel ?? 0;
    this.turn = o.turn ?? 0;
    this.life = o.life ?? 6;
    const s = o.scale ?? 1;
    this.r = 11 * s;
    // Curved blades, heavy slime and fast lightning keep their original hitboxes.
    const variant = o.turn ? 1 : s > 1.2 ? 2 : o.speed >= 320 ? 3 : 0;
    this.img.setTexture(variant ? 'relics' : 'combat', variant || 1).setRotation(0);
    this.img.scene.tweens.killTweensOf(this.img);
    this.img
      .setPosition(x, y)
      .setScale(.025)
      .setTint(o.tint ?? 0xffffff)
      .setDepth(DEPTH.bullets + 1)
      .setVisible(true)
      .setActive(true);
    this.img.scene.tweens.add({ targets: this.img, scale: (variant ? 34 : 28) * s / this.img.width, duration: 120 });
  }

  step(dt: number, solids: Solid[]): boolean {
    this.life -= dt;
    if (this.life <= 0) return false;
    if (this.turn) {
      this.img.rotation += Math.sign(this.turn) * dt * 6;
      const a = Math.atan2(this.vy, this.vx) + this.turn * dt;
      const sp = Math.hypot(this.vx, this.vy);
      this.vx = Math.cos(a) * sp;
      this.vy = Math.sin(a) * sp;
    }
    if (this.accel) {
      const sp = Math.hypot(this.vx, this.vy);
      const ns = Math.max(40, Math.min(700, sp + this.accel * dt));
      this.vx *= ns / sp;
      this.vy *= ns / sp;
    }
    this.move(dt);
    this.img.rotation += dt * 4;
    return !this.hitWall(solids);
  }
}

/** Fixed pool of reusable shots. */
export class Pool<T extends Shot> {
  readonly items: T[] = [];

  constructor(private make: () => T) {}

  get(): T {
    let s = this.items.find((i) => !i.alive);
    if (!s) {
      s = this.make();
      this.items.push(s);
    }
    return s;
  }

  clear(): void {
    for (const s of this.items) if (s.alive) s.kill();
  }

  get live(): T[] {
    return this.items.filter((i) => i.alive);
  }
}
