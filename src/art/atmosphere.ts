import Phaser from 'phaser';
import { AY0, DEPTH, W } from '../config';

// Keep moving scenery behind characters, shots and warning lanes.
const depth = DEPTH.floor + 0.5;

function glow(scene: Phaser.Scene, x: number, y: number, color: number, size: number, duration: number) {
  const lamp = scene.add.image(x, y, 'glow').setDepth(depth).setTint(color)
    .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.42).setScale(size);
  scene.tweens.add({ targets: lamp, alpha: 0.18, scale: size * 0.8, duration, yoyo: true, repeat: -1 });
}

function cellar(scene: Phaser.Scene) {
  for (const [x, y] of [[22, 216], [25, 545], [689, 556], [65, 1170], [668, 1180]]) {
    glow(scene, x, y, 0x31ffda, 1.65, 1300 + x);
    scene.add.particles(x, y, 'glow', {
      lifespan: 2700, frequency: 680, speedX: { min: -18, max: 18 }, speedY: { min: -38, max: -15 },
      scale: { start: 0.09, end: 0 }, alpha: { start: 0.85, end: 0 }, tint: 0x79ffec,
      blendMode: Phaser.BlendModes.ADD,
    }).setDepth(depth);
  }
  // The drop and concentric ripples share the same impact point.
  for (const [x, y] of [[146, 335], [554, 1072], [113, 903], [505, 282]]) {
    const drop = scene.add.ellipse(x, y - 72, 4, 12, 0x9feae2, 0.7).setDepth(depth);
    const ring = scene.add.image(x, y, 'ring').setTint(0x9feae2).setDepth(depth).setAlpha(0);
    const drip = () => {
      drop.setY(y - 72).setVisible(true);
      scene.tweens.add({ targets: drop, y, duration: 315, ease: 'Quad.In', onComplete: () => {
        drop.setVisible(false);
        ring.setScale(0.05, 0.02).setAlpha(0.68);
        scene.tweens.add({ targets: ring, scaleX: 0.74, scaleY: 0.22, alpha: 0, duration: 1200, ease: 'Sine.Out' });
      } });
    };
    drop.setVisible(false);
    scene.time.addEvent({ delay: 2100 + x, startAt: 3 * x, loop: true, callback: drip });
  }
}

function chapel(scene: Phaser.Scene) {
  for (const x of [142, 578]) glow(scene, x, 159, 0xffc460, 1.55, 950);
  for (const [x, y, tint] of [[220, 369, 0x8bcaff], [484, 362, 0xff78b1], [355, 675, 0xffbe6a]]) {
    const beam = scene.add.image(x, y, 'glow').setDepth(depth).setTint(tint)
      .setScale(0.9, 5).setRotation(0.55).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.12);
    scene.tweens.add({ targets: beam, x: x + 36, alpha: 0.32, duration: 4000 + x, yoyo: true, repeat: -1 });
  }
  if (!scene.textures.exists('rose-petal')) {
    const t = scene.textures.createCanvas('rose-petal', 16, 12)!;
    const g = t.context;
    g.fillStyle = '#fff4f1';
    g.beginPath();
    g.moveTo(1, 10);
    g.bezierCurveTo(1, 2, 10, -2, 15, 3);
    g.bezierCurveTo(12, 9, 7, 11, 1, 10);
    g.fill();
    t.refresh();
  }
  scene.add.particles(0, AY0, 'rose-petal', {
    x: { min: 130, max: W }, speedX: { min: -38, max: -10 }, speedY: { min: 68, max: 105 },
    lifespan: 9200, frequency: 520, rotate: { start: 10, end: 580 }, scale: { min: 0.35, max: 0.9 },
    alpha: { start: 0.82, end: 0 }, advance: 5000,
  }).setDepth(depth);
}

function tower(scene: Phaser.Scene) {
  // Pivot on the painted clock face. Both hands point away from the player layer.
  const cx = 352, cy = 685;
  for (const [length, angle, duration] of [[247, 56, 60000], [158, -65, 720000]]) {
    const hand = scene.add.graphics().setPosition(cx, cy).setDepth(depth).setAngle(angle);
    hand.lineStyle(12, 0x321920, 0.5).lineBetween(0, 25, 0, -length);
    hand.lineStyle(5, 0xe9a854, 0.6).lineBetween(0, 25, 0, -length);
    hand.fillStyle(0xd9984f, 0.75).fillTriangle(-11, -length + 10, 11, -length + 10, 0, -length - 12);
    scene.tweens.add({ targets: hand, rotation: hand.rotation + 2 * Math.PI, duration, repeat: -1 });
  }
  scene.add.circle(cx, cy, 15, 0x603329).setStrokeStyle(4, 0xd1924e).setDepth(depth);
  glow(scene, 380, 156, 0xff982a, 2.2, 2500);
  scene.add.particles(W, 0, 'glow', {
    y: { min: 260, max: 1190 }, speedX: { min: -340, max: -245 }, speedY: { min: 28, max: 58 },
    lifespan: 3100, frequency: 250, scaleX: { min: 0.2, max: 0.65 }, scaleY: 0.022,
    angle: 172, rotate: -9, tint: 0xffdaac, alpha: { start: 0.55, end: 0 }, advance: 2100,
  }).setDepth(depth);
}

export function atmosphere(scene: Phaser.Scene, chapter: number) {
  if (chapter === 1) cellar(scene);
  else if (chapter === 2) chapel(scene);
  else tower(scene);
}
