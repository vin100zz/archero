import Phaser from 'phaser';
import { DEPTH, TOP } from '../config';

/**
 * Floating joystick: touch anywhere below the HUD, drag to move, release to stop.
 * Arrow keys / WASD work too on desktop.
 */
export class Joystick {
  /** Direction with magnitude 0..1. */
  readonly vec = new Phaser.Math.Vector2();
  private cancel = () => this.release();
  private pointerId: number | null = null;
  private base = new Phaser.Math.Vector2();
  private pad: Phaser.GameObjects.Image;
  private knob: Phaser.GameObjects.Image;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private readonly radius = 90;
  enabled = true;

  constructor(private scene: Phaser.Scene) {
    const part = (frame: number, size: number) => scene.add.image(0, 0, 'frames', frame)
      .setDisplaySize(size, size).setDepth(DEPTH.ui).setScrollFactor(0).setVisible(false);
    this.pad = part(5, this.radius * 2).setAlpha(.53);
    this.knob = part(6, 74).setAlpha(.85);
    const input = scene.input;
    window.addEventListener('blur', this.cancel);
    scene.game.canvas.addEventListener('touchcancel', this.cancel);
    input.on('pointerdown', this.onDown, this);
    input.on('pointermove', this.onMove, this);
    input.on('pointerup', this.onUp, this);
    input.on('pointerupoutside', this.onUp, this);
    if (input.keyboard) {
      const k = input.keyboard;
      this.keys = k.addKeys('W,A,S,D,Z,Q,UP,DOWN,LEFT,RIGHT', false) as Record<string, Phaser.Input.Keyboard.Key>;
    }
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  get active(): boolean {
    return this.vec.lengthSq() > 0.0001;
  }

  private onDown(p: Phaser.Input.Pointer) {
    if (!this.enabled || this.pointerId !== null || p.y < TOP) return;
    this.pointerId = p.id;
    this.base.set(p.x, p.y);
    this.vec.set(0, 0);
    this.draw(p.x, p.y);
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (p.id !== this.pointerId) return;
    const dx = p.x - this.base.x;
    const dy = p.y - this.base.y;
    const len = Math.hypot(dx, dy);
    // Let the base follow a finger that drags far, like most mobile sticks.
    if (len > this.radius * 1.4) {
      const k = (len - this.radius * 1.4) / len;
      this.base.x += dx * k;
      this.base.y += dy * k;
    }
    const ddx = p.x - this.base.x;
    const ddy = p.y - this.base.y;
    const l = Math.hypot(ddx, ddy);
    const dead = 10;
    if (l < dead) this.vec.set(0, 0);
    else {
      const m = Math.min(1, (l - dead) / (this.radius * 0.55));
      this.vec.set((ddx / l) * m, (ddy / l) * m);
    }
    const kx = this.base.x + (l > this.radius ? (ddx / l) * this.radius : ddx);
    const ky = this.base.y + (l > this.radius ? (ddy / l) * this.radius : ddy);
    this.draw(kx, ky);
  }

  private onUp(p: Phaser.Input.Pointer) {
    if (p.id !== this.pointerId) return;
    this.release();
  }

  release(): void {
    this.pointerId = null;
    this.vec.set(0, 0);
    this.pad.setVisible(false);
    this.knob.setVisible(false);
  }

  /** Call every frame: merges keyboard input when no finger is down. */
  update(): void {
    if (!this.enabled) {
      if (this.pointerId !== null || this.active) this.release();
      return;
    }
    if (this.pointerId !== null) return;
    const k = this.keys;
    if (!k.W) return;
    const x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.Q.isDown || k.LEFT.isDown ? 1 : 0);
    const y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.Z.isDown || k.UP.isDown ? 1 : 0);
    this.vec.set(x, y);
    if (x && y) this.vec.normalize();
  }

  private draw(kx: number, ky: number) {
    this.pad.setPosition(this.base.x, this.base.y).setVisible(true);
    this.knob.setPosition(kx, ky).setVisible(true);
  }

  destroy(): void {
    const input = this.scene.input;
    window.removeEventListener('blur', this.cancel);
    this.scene.game.canvas.removeEventListener('touchcancel', this.cancel);
    input.off('pointerdown', this.onDown, this);
    input.off('pointermove', this.onMove, this);
    input.off('pointerup', this.onUp, this);
    input.off('pointerupoutside', this.onUp, this);
    this.pad.destroy();
    this.knob.destroy();
  }
}
