import Phaser from 'phaser';
import { C, CSS, DEPTH, FONT } from '../config';
import { save } from '../state/save';

/** Juice: particles, floating numbers, shake, hit-stop. One instance per Run scene. */
export class Fx {
  private trails: Phaser.GameObjects.Graphics;
  private sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private soot: Phaser.GameObjects.Particles.ParticleEmitter;
  private dust: Phaser.GameObjects.Particles.ParticleEmitter;
  private embers: Phaser.GameObjects.Particles.ParticleEmitter;
  private texts: Phaser.GameObjects.Text[] = [];
  private stopUntil = 0;

  constructor(private scene: Phaser.Scene) {
    this.trails = scene.add.graphics().setDepth(DEPTH.bullets-1).setBlendMode(Phaser.BlendModes.ADD);
    this.sparks = scene.add
      .particles(0, 0, 'spark', {
        emitting: false,
        speed: { min: 120, max: 420 },
        lifespan: { min: 220, max: 480 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 1, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(DEPTH.fx);
    this.soot = scene.add
      .particles(0, 0, 'dot', {
        emitting: false,
        speed: { min: 60, max: 260 },
        lifespan: { min: 300, max: 700 },
        scale: { start: 1.6, end: 0 },
        alpha: { start: 0.9, end: 0 },
        tint: [0x2a1030, 0x3a2346, 0x5a3a6e],
        gravityY: -60,
      })
      .setDepth(DEPTH.fx - 1);
    this.dust = scene.add
      .particles(0, 0, 'dot', {
        emitting: false,
        speed: { min: 10, max: 40 },
        lifespan: 380,
        scale: { start: 0.9, end: 0 },
        alpha: { start: 0.35, end: 0 },
        tint: 0x8d8193,
        gravityY: -30,
      })
      .setDepth(DEPTH.decal + 1);
    this.embers = scene.add
      .particles(0, 0, 'spark', {
        emitting: false,
        speedY: { min: -70, max: -25 },
        speedX: { min: -18, max: 18 },
        lifespan: { min: 1400, max: 2600 },
        scale: { start: 0.28, end: 0 },
        alpha: { start: 0.9, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(DEPTH.glow);
  }

  get frozen(): boolean {
    return this.scene.time.now < this.stopUntil;
  }

  beginFrame() { this.trails.clear(); }

  trail(x:number,y:number,vx:number,vy:number,color:number) {
    for (let i=1;i<=(save.opts.reduced ? 1 : 3);i++) {
      this.trails.lineStyle(9-i*2,color,.56-i*.12).lineBetween(x,y,x-vx*.023*i,y-vy*.023*i);
    }
  }

  arc(x:number,y:number,tx:number,ty:number) {
    const length = Math.hypot(tx - x, ty - y);
    const bolt = this.scene.add.image((x + tx) / 2, (y + ty) / 2, 'combat', 5)
      .setDisplaySize(length, Math.min(68, length * .38))
      .setRotation(Math.atan2(ty - y, tx - x)).setDepth(DEPTH.fx);
    this.scene.tweens.add({targets:bolt,alpha:0,duration:210,onComplete:()=>bolt.destroy()});
  }

  burst(x: number, y: number, n = 8, tint: number = C.flameHi, speed = 1): void {
    this.sparks.setParticleTint(tint);
    this.sparks.setParticleSpeed(120 * speed, 420 * speed);
    this.sparks.explode(save.opts.reduced ? Math.ceil(n / 3) : n, x, y);
  }

  puff(x: number, y: number, n = 10): void {
    this.soot.explode(save.opts.reduced ? Math.ceil(n / 3) : n, x, y);
  }

  critical(x: number, y: number) {
    if (save.opts.reduced) return;
    const star = this.scene.add.image(x, y, 'relics', 0).setDepth(DEPTH.fx).setScale(.25);
    this.scene.tweens.add({ targets: star, scale: .68, angle: 28, alpha: 0,
      duration: 210, ease: 'Quad.Out', onComplete: () => star.destroy() });
  }

  animateBurst(kind: 'smoke' | 'fire', x: number, y: number, size: number, duration: number) {
    if (save.opts.reduced) return;
    const start = kind === 'fire' ? 0 : 4;
    const sprite = this.scene.add.image(x, y, 'bursts', start).setDepth(DEPTH.fx - 1);
    sprite.setDisplaySize(size * .45, size * .45);
    this.scene.tweens.add({
      targets: sprite, duration, scale: size / 192, alpha: .25,
      onUpdate: tween => sprite.setFrame(start + Math.min(3, Math.floor(tween.progress * 4))),
      onComplete: () => sprite.destroy(),
    });
  }

  shatter(x: number, y: number, sprite: Phaser.GameObjects.Image, boss: boolean, chapter: number): void {
    this.animateBurst('fire', x, y, boss ? 246 : 94, boss ? 490 : 250);
    const color = [0x74ffeb, 0xffce68, 0xbbdfff, 0x91ea74, 0xff734c][chapter - 1];
    this.ring(x, y, boss ? 164 : 52, color, boss ? 540 : 260, boss ? 9 : 3);
    if (boss) this.scene.time.delayedCall(230, () => {
      this.ring(x, y, 115, C.flameHi);
      this.burst(x, y, 24, color, 1.4);
    });
    if (save.opts.reduced) return;
    // Reuse tiny crops of the actual frame as tumbling debris.
    const count = boss ? 14 : 5;
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count;
      const size = Math.round(sprite.width * .16);
      const piece = this.scene.add.image(x, y, sprite.texture.key, sprite.frame.name)
        .setCrop(sprite.width * .42 + Math.cos(a)*size, sprite.height * .42 + Math.sin(a)*size, size, size)
        .setScale(sprite.scaleX).setDepth(DEPTH.fx);
      const reach = (boss ? 110 : 48) * (.8 + .4 * Math.random());
      const duration = (boss ? 740 : 420) * (.85 + .3 * Math.random());
      this.scene.tweens.addCounter({
        from: 0, to: 1, duration,
        onUpdate: tween => {
          const t = tween.getValue() ?? 0;
          piece.setPosition(x + Math.cos(a)*reach*t, y + Math.sin(a)*reach*t + reach*t*(2*t-1.6))
            .setRotation(t*5).setAlpha(1-t*t);
        },
        onComplete: () => piece.destroy(),
      });
    }
  }

  step(x: number, y: number): void {
    if (!save.opts.reduced) this.dust.explode(2, x, y);
  }

  ember(x: number, y: number): void {
    if (!save.opts.reduced) this.embers.explode(1, x, y);
  }

  /** Expanding ring, for shockwaves and pickups. */
  ring(x: number, y: number, radius: number, color: number = C.flameHi, duration = 380, width = 6): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.fx).setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration,
      ease: 'Cubic.Out',
      onUpdate: (tw) => {
        const v = tw.getValue() ?? 0;
        g.clear();
        g.lineStyle(width * (1 - v) + 1, color, 1 - v);
        g.strokeCircle(x, y, radius * v);
      },
      onComplete: () => g.destroy(),
    });
  }

  number(x: number, y: number, value: number | string, o: { crit?: boolean; color?: string; size?: number } = {}): void {
    if (!save.opts.numbers && typeof value === 'number') return;
    let t = this.texts.find((tt) => !tt.active);
    if (!t) {
      t = this.scene.add.text(0, 0, '', { fontFamily: FONT.game, stroke: CSS.ink, align: 'center' }).setOrigin(0.5);
      this.texts.push(t);
    }
    const size = o.size ?? (o.crit ? 40 : 28);
    t.setActive(true)
      .setVisible(true)
      .setText(typeof value === 'number' ? String(Math.max(1, Math.round(value))) : value)
      .setFontSize(size)
      .setStroke(CSS.ink, Math.max(4, size / 6))
      .setColor(o.color ?? (o.crit ? CSS.flameHi : CSS.wax))
      .setPosition(x + Phaser.Math.Between(-12, 12), y)
      .setDepth(DEPTH.text)
      .setScale(o.crit ? 1.5 : 1.15)
      .setAlpha(1);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 120, ease: 'Back.Out' });
    this.scene.tweens.add({
      targets: t,
      y: y - 56,
      alpha: 0,
      duration: 650,
      delay: 160,
      ease: 'Cubic.In',
      onComplete: () => t!.setActive(false).setVisible(false),
    });
  }

  shake(intensity = 0.006, duration = 120): void {
    if (!save.opts.shake) return;
    this.scene.cameras.main.shake(duration, intensity, true);
  }

  /** Freezes physics and tweens for a few frames to sell an impact. */
  hitStop(ms = 50): void {
    this.stopUntil = Math.max(this.stopUntil, this.scene.time.now + ms);
  }

  /** White flash on a sprite, then restores its tint. */
  flash(sprite: Phaser.GameObjects.Image, restore: () => void, ms = 70): void {
    sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(ms, restore);
  }
}
