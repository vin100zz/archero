import Phaser from 'phaser';
import { C, CSS, FONT, PAINTED } from '../config';
import { sfx, vibrate } from '../audio/sfx';

type Scene = Phaser.Scene;

export interface TextOpts {
  color?: string;
  font?: 'game' | 'title' | 'body';
  weight?: string;
  stroke?: number; // outline thickness, 0 for none
  align?: 'left' | 'center' | 'right';
  wrap?: number;
  origin?: [number, number];
  lineSpacing?: number;
}

/** Text in the game's style: rounded display font with a dark outline. */
export function txt(scene: Scene, x: number, y: number, str: string, size: number, o: TextOpts = {}): Phaser.GameObjects.Text {
  const font = o.font ?? 'game';
  const stroke = o.stroke ?? (font === 'body' ? 0 : Math.max(3, Math.round(size / 8)));
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT[font],
    fontSize: `${size}px`,
    fontStyle: o.weight ?? (font === 'title' ? '800' : font === 'body' ? '600' : 'normal'),
    color: o.color ?? CSS.wax,
    stroke: CSS.ink,
    strokeThickness: stroke,
    align: o.align ?? 'center',
    lineSpacing: o.lineSpacing ?? 0,
    wordWrap: o.wrap ? { width: o.wrap, useAdvancedWrap: true } : undefined,
  });
  const [ox, oy] = o.origin ?? [o.align === 'left' ? 0 : o.align === 'right' ? 1 : 0.5, 0.5];
  t.setOrigin(ox, oy);
  return t;
}

/** Rounded panel drawn into a Graphics. */
export function panel(
  scene: Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { fill?: number; edge?: number; alpha?: number; radius?: number; lineWidth?: number } = {},
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  drawPanel(g, x, y, w, h, o);
  return g;
}

export function drawPanel(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { fill?: number; edge?: number; alpha?: number; radius?: number; lineWidth?: number } = {},
): void {
  const r = o.radius ?? 18;
  g.fillStyle(0x0a060c, 0.45 * (o.alpha ?? 1));
  g.fillRoundedRect(x, y + 6, w, h, r);
  g.fillStyle(o.fill ?? C.panel, o.alpha ?? 1);
  g.fillRoundedRect(x, y, w, h, r);
  if ((o.lineWidth ?? 3) > 0) {
    g.lineStyle(o.lineWidth ?? 3, o.edge ?? (PAINTED ? 0xb47c50 : C.edge), 1);
    g.strokeRoundedRect(x, y, w, h, r);
    if (PAINTED) g.lineStyle(1, 0xffcf8a, 0.32).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, r - 5);
  }
}

export interface ButtonOpts {
  color?: number; // face color
  text?: string; // label color
  size?: number;
  icon?: string;
  iconScale?: number;
  sub?: string; // second line (price…)
  subIcon?: string;
  disabled?: boolean;
  radius?: number;
  sound?: boolean;
}

export type Button = Phaser.GameObjects.Container & {
  setEnabled: (on: boolean) => Button;
  setLabel: (s: string) => Button;
  label: Phaser.GameObjects.Text;
};

/** Chunky pressable button. (x, y) is the center. */
export function button(scene: Scene, x: number, y: number, w: number, h: number, label: string, onClick: () => void, o: ButtonOpts = {}): Button {
  const c = scene.add.container(x, y) as Button;
  const color = o.color ?? C.flame;
  const primary = color === C.flame || color === C.coin;
  const compact = primary && w / h < 3;
  const art = PAINTED && (primary || color === C.panelHi)
    ? (compact ? scene.add.image(0, 0, 'gold-compact') : scene.add.image(0, 0, 'brass', primary ? 'gold' : 'plum')).setDisplaySize(w, h)
    : null;
  const face = art ?? scene.add.graphics();
  const r = o.radius ?? Math.min(26, h / 2);
  let enabled = !o.disabled;

  const draw = (pressed: boolean) => {
    const d = pressed ? 5 : 0; // the face sinks onto its base when pressed
    if (face instanceof Phaser.GameObjects.Image) {
      face.y = content.y = d;
      face.setTint(!enabled ? 0x827292 : pressed ? 0xe9c8a9 : 0xffffff);
      return;
    }
    face.clear();
    const col = enabled ? color : 0x4a3d52;
    const dark = Phaser.Display.Color.IntegerToColor(col).darken(30).color;
    face.fillStyle(0x0a060c, 0.5);
    face.fillRoundedRect(-w / 2, -h / 2 + 10, w, h, r);
    face.fillStyle(dark, 1);
    face.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, r);
    face.fillStyle(col, 1);
    face.fillRoundedRect(-w / 2, -h / 2 + d, w, h, r);
    face.fillStyle(0xffffff, enabled ? 0.2 : 0.06);
    face.fillRoundedRect(-w / 2 + 10, -h / 2 + d + 6, w - 20, Math.min(12, h / 5), 6);
    face.lineStyle(3, C.ink, 1);
    face.strokeRoundedRect(-w / 2, -h / 2 + d, w, h + 6 - d, r);
    content.y = d;
  };

  const content = scene.add.container(0, 0);
  const size = o.size ?? Math.min(40, Math.round(h * 0.42));
  const txtColor = o.text ?? (color === C.flame || color === C.coin || color === C.wax ? CSS.ink : CSS.wax);
  const lbl = txt(scene, 0, o.sub ? -size * 0.35 : 0, label, size, {
    color: txtColor,
    stroke: txtColor === CSS.ink ? 0 : undefined,
  });
  if (o.icon) {
    const ic = scene.add.image(0, 0, o.icon).setScale(o.iconScale ?? 1);
    if (label) {
      const total = ic.displayWidth + 10 + lbl.width;
      ic.x = -total / 2 + ic.displayWidth / 2;
      lbl.x = ic.x + ic.displayWidth / 2 + 10 + lbl.width / 2;
    }
    content.add(ic);
  }
  content.add(lbl);
  if (o.sub) {
    const sub = txt(scene, 0, size * 0.55, o.sub, Math.round(size * 0.62), { color: txtColor, stroke: txtColor === CSS.ink ? 0 : undefined });
    if (o.subIcon) {
      const si = scene.add.image(0, size * 0.55, o.subIcon).setScale(0.6);
      const total = si.displayWidth + 6 + sub.width;
      si.x = -total / 2 + si.displayWidth / 2;
      sub.x = si.x + si.displayWidth / 2 + 6 + sub.width / 2;
      content.add(si);
    }
    content.add(sub);
  }
  c.add([face, content]);
  const fit = () => {
    if (!art) return;
    content.setScale(1);
    const width = Math.max(...content.list.map(child => {
      const item = child as Phaser.GameObjects.Image | Phaser.GameObjects.Text;
      return Math.abs(item.x) * 2 + item.displayWidth;
    }));
    content.setScale(Math.min(1, w * (compact ? 0.62 : primary ? 0.83 : 0.88) / width));
  };
  fit();
  c.label = lbl;
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  draw(false);

  let down = false;
  c.on('pointerdown', () => {
    if (!enabled) return;
    down = true;
    draw(true);
  });
  c.on('pointerout', () => {
    if (down) draw(false);
    down = false;
  });
  c.on('pointerup', () => {
    if (!down) return;
    down = false;
    draw(false);
    if (!enabled) return;
    if (o.sound !== false) sfx.click();
    vibrate(9);
    onClick();
  });
  c.setEnabled = (on: boolean) => {
    enabled = on;
    draw(false);
    content.setAlpha(on ? 1 : 0.55);
    return c;
  };
  c.setLabel = (s: string) => {
    lbl.setText(s);
    fit();
    return c;
  };
  if (!enabled) c.setEnabled(false);
  return c;
}

/** Round icon button (pause, close…). */
export function iconButton(scene: Scene, x: number, y: number, icon: string, onClick: () => void, size = 72): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x0a060c, 0.5);
  g.fillCircle(0, 5, size / 2);
  g.fillStyle(C.panelHi, 1);
  g.fillCircle(0, 0, size / 2);
  g.lineStyle(3, PAINTED ? 0xe5ae69 : C.edge, 1);
  g.strokeCircle(0, 0, size / 2);
  const ic = scene.add.image(0, 0, icon);
  ic.setScale((size * 0.5) / Math.max(ic.width, ic.height));
  c.add([g, ic]);
  c.setSize(size, size);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => c.setScale(0.92));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => {
    c.setScale(1);
    sfx.click();
    vibrate(9);
    onClick();
  });
  return c;
}

export interface Bar {
  g: Phaser.GameObjects.Graphics;
  set: (ratio: number, instant?: boolean) => void;
  setColor: (c: number) => void;
  destroy: () => void;
}

/** Horizontal gauge with a trailing "damage" segment. */
export function bar(scene: Scene, x: number, y: number, w: number, h: number, color: number, o: { back?: number; trail?: number; radius?: number } = {}): Bar {
  const g = scene.add.graphics();
  let ratio = 1;
  let trail = 1;
  let col = color;
  const r = o.radius ?? h / 2;
  const draw = () => {
    g.clear();
    if (PAINTED) {
      const r0 = Math.min(5, h / 2);
      g.fillStyle(C.ink).fillRoundedRect(x - 5, y - 5, w + 10, h + 10, r0 + 4);
      g.lineStyle(2, 0xe4aa5d).strokeRoundedRect(x - 4, y - 4, w + 8, h + 8, r0 + 3);
      g.fillStyle(o.back ?? 0x392239).fillRoundedRect(x, y, w, h, r0);
      const fill = (v: number, tint: number) => {
        const width = w * v;
        if (width <= 0) return;
        g.fillStyle(tint).fillRoundedRect(x, y, width, h, Math.min(r0, width / 2));
        if (width > 5) g.fillStyle(0xfff1bc, 0.48).fillRect(x + 2, y + 2, width - 4, 3);
      };
      if (trail > ratio) fill(trail, o.trail ?? 0xffcc98);
      fill(ratio, col === C.flameHi ? 0xffac32 : col);
      if (w >= 400) {
        for (let i = 1; i < 10; i++) g.fillStyle(C.ink, 0.4).fillRect(x + w * i / 10 - 1, y, 2, h);
      }
      return;
    }
    g.fillStyle(C.ink, 1);
    g.fillRoundedRect(x - 3, y - 3, w + 6, h + 6, r + 3);
    g.fillStyle(o.back ?? 0x3a2d42, 1);
    g.fillRoundedRect(x, y, w, h, r);
    if (trail > ratio) {
      g.fillStyle(o.trail ?? 0xffffff, 0.75);
      g.fillRoundedRect(x, y, Math.max(h, w * trail), h, r);
    }
    if (ratio > 0) {
      g.fillStyle(col, 1);
      g.fillRoundedRect(x, y, Math.max(h, w * ratio), h, r);
      g.fillStyle(0xffffff, 0.22);
      g.fillRoundedRect(x + 3, y + 2, Math.max(0, w * ratio - 6), Math.max(2, h * 0.3), Math.min(r, 3));
    }
  };
  draw();
  let tween: Phaser.Tweens.Tween | null = null;
  return {
    g,
    set(v: number, instant = false) {
      v = Phaser.Math.Clamp(v, 0, 1);
      ratio = v;
      if (instant || v > trail) {
        trail = v;
        tween?.stop();
      } else {
        tween?.stop();
        tween = scene.tweens.addCounter({
          from: trail,
          to: v,
          delay: 250,
          duration: 350,
          onUpdate: (tw) => {
            trail = tw.getValue() ?? v;
            draw();
          },
        });
      }
      draw();
    },
    setColor(c: number) {
      col = c;
      draw();
    },
    destroy() {
      tween?.stop();
      g.destroy();
    },
  };
}

/** Currency pill: icon + number on a dark rounded background. */
export function pill(scene: Scene, x: number, y: number, icon: string, value: string, w = 150): { c: Phaser.GameObjects.Container; set: (v: string) => void } {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x0a060c, 0.6);
  g.fillRoundedRect(-w / 2, -24, w, 48, 24);
  g.lineStyle(2, C.edge, 1);
  g.strokeRoundedRect(-w / 2, -24, w, 48, 24);
  const ic = scene.add.image(-w / 2 + 26, 0, icon).setScale(0.85);
  const t = txt(scene, -w / 2 + 52, 1, value, 28, { align: 'left' });
  if (PAINTED) {
    g.destroy();
    c.add([scene.add.image(0, 0, 'brass', 'plum').setDisplaySize(w, 54), ic, t]);
  } else c.add([g, ic, t]);
  let count: Phaser.Tweens.Tween | undefined;
  const display = (v:string) => {
    t.setText(v).setScale(Math.min(1,(w-66)/Math.max(1,t.width)));
  };
  return { c, set: (v: string) => {
    const from = Number(t.text.replace(/\s/g,''));
    const to = Number(v.replace(/\s/g,''));
    count?.stop();
    if (!t.text || !Number.isFinite(from+to) || from===to) { display(v); return; }
    count = scene.tweens.addCounter({
      from,to,duration:280,ease:'Cubic.Out',
      onUpdate:tw=>display(fmt(Math.round(tw.getValue() ?? to))),
      onComplete:()=>{display(v);count=undefined;},
    });
    scene.tweens.killTweensOf(ic);
    scene.tweens.add({targets:ic,scale:{from:1.16,to:.85},duration:245,ease:'Back.Out'});
  }};
}

/** Small rarity-colored frame with an item or skill icon. */
export function itemFrame(scene: Scene, x: number, y: number, size: number, icon: string | null, rarity: number, o: { level?: number; equipped?: boolean; dim?: boolean } = {}): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const rc = [0xb9aeb9, 0x6fc1ae, 0xc27fe3, 0xf2a93b][rarity] ?? 0xb9aeb9;
  g.fillStyle(0x0a060c, 0.5);
  g.fillRoundedRect(-size / 2, -size / 2 + 5, size, size, 16);
  g.fillStyle(icon ? Phaser.Display.Color.IntegerToColor(rc).darken(55).color : C.panel, 1);
  g.fillRoundedRect(-size / 2, -size / 2, size, size, 16);
  g.lineStyle(4, icon ? rc : C.edge, 1);
  g.strokeRoundedRect(-size / 2, -size / 2, size, size, 16);
  c.add(g);
  if (icon) {
    const im = scene.add.image(0, -2, icon);
    im.setScale((size * 0.78) / Math.max(im.width, im.height));
    if (o.dim) im.setAlpha(0.4);
    c.add(im);
  }
  if (o.level) {
    c.add(txt(scene, size / 2 - 8, size / 2 - 14, `Nv ${o.level}`, 18, { origin: [1, 0.5] }));
  }
  if (o.equipped) {
    const b = scene.add.graphics();
    b.fillStyle(C.moss, 1);
    b.fillCircle(-size / 2 + 12, -size / 2 + 12, 10);
    b.lineStyle(3, C.ink, 1);
    b.strokeCircle(-size / 2 + 12, -size / 2 + 12, 10);
    c.add(b);
  }
  c.setSize(size, size);
  return c;
}

/** Full-screen dim layer that swallows input. */
export function dim(scene: Scene, alpha = 0.7): Phaser.GameObjects.Rectangle {
  const { width, height } = scene.scale;
  return scene.add.rectangle(width / 2, height / 2, width, height, 0x0a060c, alpha).setInteractive();
}

export function fmt(n: number): string {
  return Math.floor(n).toLocaleString('fr-FR').replace(/ | /g, ' ');
}

/** Pops a container in with a little overshoot. */
export function popIn(scene: Scene, target: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, delay = 0): void {
  const t = target as unknown as { scale: number; alpha: number };
  t.scale = 0.6;
  t.alpha = 0;
  scene.tweens.add({ targets: target, scale: 1, alpha: 1, duration: 260, delay, ease: 'Back.Out' });
}
