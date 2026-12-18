import Phaser from 'phaser';
import { AX0, AX1, AY0, AY1, DEPTH } from '../config';

export type PickupKind = 'wax' | 'coin' | 'heart' | 'shard' | 'item';

const TEX: Record<Exclude<PickupKind, 'item'>, { tex: string; scale: number }> = {
  wax: { tex: 'wax', scale: 0.9 },
  coin: { tex: 'coin', scale: 0.62 },
  heart: { tex: 'heart', scale: 0.8 },
  shard: { tex: 'shard', scale: 0.75 },
};

/** A drop on the floor: pops out of an enemy, then flies to the hero when magnetized. */
export class Pickup {
  img: Phaser.GameObjects.Image;
  private shadow: Phaser.GameObjects.Image;
  alive = true;
  magnet = false;
  private vx: number;
  private vy: number;
  private z = 0;
  private vz: number;
  private speed = 0;
  private age = 0;
  x: number;
  y: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly kind: PickupKind,
    readonly value: number,
    readonly payload?: { base: string; rarity: number; icon: string },
  ) {
    this.x = x;
    this.y = y;
    const a = Math.random() * Math.PI * 2;
    const sp = Phaser.Math.Between(50, 170) * (kind === 'item' ? 0.3 : 1);
    this.vx = Math.cos(a) * sp;
    this.vy = Math.sin(a) * sp * 0.7;
    this.vz = Phaser.Math.Between(220, 340);
    this.shadow = scene.add.image(x, y, 'shadow').setScale(0.35, 0.35).setDepth(DEPTH.decal).setAlpha(0.7);
    if (kind === 'item') {
      this.img = scene.add.image(x, y, payload!.icon).setScale(0.55);
    } else {
      const t = TEX[kind];
      this.img = scene.add.image(x, y, t.tex).setScale(t.scale);
    }
  }

  /** Returns true once it reaches the hero. */
  update(dt: number, hx: number, hy: number, magnetRadius: number): boolean {
    this.age += dt;
    // pop arc
    if (this.vz !== 0 || this.z > 0) {
      this.vz -= 1100 * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = Math.abs(this.vz) > 160 ? -this.vz * 0.35 : 0;
        this.vx *= 0.5;
        this.vy *= 0.5;
      }
      this.x = Phaser.Math.Clamp(this.x + this.vx * dt, AX0 + 14, AX1 - 14);
      this.y = Phaser.Math.Clamp(this.y + this.vy * dt, AY0 + 14, AY1 - 14);
    }
    const ty = hy - 30;
    const dx = hx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (this.age > 0.32 && (this.magnet || d < magnetRadius)) {
      this.magnet = true;
      this.speed = Math.min(1300, this.speed + 3200 * dt);
      const step = Math.min(d, this.speed * dt);
      this.x += (dx / (d || 1)) * step;
      this.y += (dy / (d || 1)) * step;
      this.z = Math.max(0, this.z - 400 * dt);
    }
    const idle = this.z === 0 && !this.magnet ? Math.sin(this.age * 5 + this.x) * 3 : 0;
    this.img.setPosition(this.x, this.y - this.z - 8 + idle).setDepth(DEPTH.world + this.y);
    this.shadow.setPosition(this.x, this.y + 4).setVisible(!this.magnet);
    if (this.kind === 'coin') this.img.scaleX = 0.62 * (.25 + .75 * Math.abs(Math.cos(this.age * 6)));
    return this.magnet && d < 24;
  }

  destroy(): void {
    this.alive = false;
    this.img.destroy();
    this.shadow.destroy();
  }
}
