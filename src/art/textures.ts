import Phaser from 'phaser';
import { AX0, AX1, AY0, AY1, H, PAINTED, TILE, TOP, W } from '../config';
import type { ChapterDef } from '../data/chapters';
import { SPRITES } from './svg';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image ' + src.slice(0, 40)));
    img.src = src;
  });
}

/** Keys that have a PNG override in public/assets/sprites (written by tools/sprites.mjs). */
async function spriteOverrides(): Promise<string[]> {
  try {
    const res = await fetch('./assets/sprites/manifest.json', { cache: 'no-cache' });
    if (!res.ok) return [];
    const json = (await res.json()) as { sprites?: string[] };
    return json.sprites ?? [];
  } catch {
    return [];
  }
}

/** Rasterizes every sprite (PNG override first, SVG placeholder otherwise) into a canvas texture. */
export async function loadSprites(scene: Phaser.Scene): Promise<void> {
  const overrides = await spriteOverrides();
  await Promise.all(
    Object.entries(SPRITES).map(async ([key, def]) => {
      // Painted atlases fill these canvases at boot. Avoid decoding and uploading
      // dozens of SVG placeholders only to immediately overwrite them.
      if (PAINTED && !['pause', 'lock', 'reroll', 'crate', 'pillar'].includes(key)) {
        scene.textures.createCanvas(key, def.w, def.h);
        return;
      }
      let img: HTMLImageElement | null = null;
      let fromPng = false;
      // A "-big" menu variant uses the PNG of its base sprite when there is one.
      const pngKey = overrides.includes(key) ? key : key.endsWith('-big') && overrides.includes(key.slice(0, -4)) ? key.slice(0, -4) : null;
      if (pngKey) {
        try {
          img = await loadImage(`./assets/sprites/${pngKey}.png`);
          fromPng = true;
        } catch {
          img = null;
        }
      }
      if (!img) img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(def.svg));
      const c = document.createElement('canvas');
      c.width = def.w;
      c.height = def.h;
      const g = c.getContext('2d')!;
      if (fromPng) {
        // contain, bottom-aligned so feet stay on the ground line
        const k = Math.min(def.w / img.width, def.h / img.height);
        const w = img.width * k;
        const h = img.height * k;
        g.drawImage(img, (def.w - w) / 2, def.h - h, w, h);
      } else {
        g.drawImage(img, 0, 0, def.w, def.h);
      }
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addCanvas(key, c);
    }),
  );
}

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h)!;
  draw(t.context);
  t.refresh();
}

export function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Small procedural textures: glows, particles, bullets, light. */
export function makeBaseTextures(scene: Phaser.Scene): void {
  canvasTex(scene, 'glow', 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.35, 'rgba(255,255,255,.45)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  // Darkness around the lantern: clear in the middle, dark at the edges. Displayed ×10.
  canvasTex(scene, 'vignette', 256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(10,6,12,0)');
    r.addColorStop(0.2, 'rgba(10,6,12,0)');
    r.addColorStop(0.55, 'rgba(10,6,12,.5)');
    r.addColorStop(1, 'rgba(10,6,12,.64)');
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  });
  canvasTex(scene, 'spark', 40, 40, (g) => {
    const r = g.createRadialGradient(20, 20, 0, 20, 20, 20);
    r.addColorStop(0, 'rgba(255,248,220,1)');
    r.addColorStop(0.25, 'rgba(255,224,138,1)');
    r.addColorStop(0.55, 'rgba(242,169,59,.55)');
    r.addColorStop(1, 'rgba(242,169,59,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 40, 40);
    g.fillStyle = '#fffbe5';
    g.beginPath();
    g.moveTo(20, 3);
    for (const [x, y] of [[23, 16], [33, 20], [23, 24], [20, 37], [17, 24], [7, 20], [17, 16]]) g.lineTo(x, y);
    g.fill();
  });
  canvasTex(scene, 'soot', 36, 36, (g) => {
    const r = g.createRadialGradient(18, 18, 0, 18, 18, 18);
    r.addColorStop(0, 'rgba(216,45,255,.0)');
    r.addColorStop(0.5, 'rgba(216,45,255,.72)');
    r.addColorStop(1, 'rgba(216,45,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 36, 36);
    g.beginPath();
    g.arc(18, 18, 9, 0, Math.PI * 2);
    g.fillStyle = '#C02BFF';
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = '#4F116F';
    g.stroke();
    g.beginPath();
    g.arc(18, 18, 5.7, 0, Math.PI * 2);
    g.fillStyle = '#FFFFFF';
    g.fill();
  });
  canvasTex(scene, 'px', 8, 8, (g) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 8, 8);
  });
  canvasTex(scene, 'dot', 16, 16, (g) => {
    g.beginPath();
    g.arc(8, 8, 7, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.fill();
  });
  canvasTex(scene, 'shadow', 64, 24, (g) => {
    const r = g.createRadialGradient(32, 12, 0, 32, 12, 32);
    r.addColorStop(0, 'rgba(6,3,8,.6)');
    r.addColorStop(0.6, 'rgba(6,3,8,.4)');
    r.addColorStop(1, 'rgba(6,3,8,0)');
    g.setTransform(1, 0, 0, 24 / 64, 0, 0);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  canvasTex(scene, 'ring', 128, 128, (g) => {
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.lineWidth = 6;
    g.strokeStyle = '#fff';
    g.stroke();
  });
  canvasTex(scene, 'puddle', 140, 84, (g) => {
    g.beginPath();
    g.ellipse(70, 42, 66, 38, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(30,20,36,.85)';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(109,90,120,.8)';
    g.stroke();
    g.beginPath();
    g.ellipse(52, 32, 18, 7, -0.2, 0, Math.PI * 2);
    g.fillStyle = 'rgba(109,90,120,.5)';
    g.fill();
  });
  canvasTex(scene, 'bg', 360, 640, (g) => {
    const l = g.createLinearGradient(0, 0, 0, 640);
    l.addColorStop(0, '#343056');
    l.addColorStop(1, '#14142B');
    g.fillStyle = l;
    g.fillRect(0, 0, 360, 640);
  });
}

/** Floor, walls and wall sconces for a chapter, drawn once into a full-screen texture. */
export function makeFloor(scene: Phaser.Scene, ch: ChapterDef): string {
  const key = 'floor-' + ch.id;
  if (scene.textures.exists(key)) return key;
  const p = ch.palette;
  const R = rng(ch.id * 97 + 3);
  canvasTex(scene, key, W, H, (g) => {
    g.fillStyle = '#120C15';
    g.fillRect(0, 0, W, H);

    g.save();
    g.beginPath();
    g.rect(AX0, AY0, AX1 - AX0, AY1 - AY0);
    g.clip();
    g.fillStyle = p.grout;
    g.fillRect(AX0, AY0, AX1 - AX0, AY1 - AY0);
    if (p.floorStyle === 'planks') {
      const ph = 32;
      for (let y = AY0, row = 0; y < AY1; y += ph, row++) {
        let x = AX0 - R() * 120;
        while (x < AX1) {
          const len = 96 + Math.floor(R() * 4) * 32;
          g.fillStyle = p.slabs[Math.floor(R() * p.slabs.length)];
          g.fillRect(x + 1, y + 1.5, len - 2, ph - 3);
          g.fillStyle = 'rgba(0,0,0,.18)';
          g.fillRect(x + 1, y + ph - 6, len - 2, 4);
          g.fillStyle = 'rgba(30,18,14,.9)';
          g.fillRect(x + 6, y + ph / 2 - 1.5, 3, 3);
          g.fillRect(x + len - 9, y + ph / 2 - 1.5, 3, 3);
          x += len;
        }
      }
    } else {
      const T = TILE;
      for (let y = AY0, row = 0; y < AY1; y += T, row++) {
        const off = (row % 2) * (T / 2);
        for (let x = AX0 - off; x < AX1; x += T) {
          g.fillStyle = p.slabs[Math.floor(R() * p.slabs.length)];
          g.fillRect(x + 1.5, y + 1.5, T - 3, T - 3);
          g.fillStyle = 'rgba(255,255,255,.035)';
          g.fillRect(x + 1.5, y + 1.5, T - 3, 4);
          if (R() < 0.1) {
            g.fillStyle = 'rgba(243,227,195,.09)';
            g.beginPath();
            g.ellipse(x + 10 + R() * 28, y + 10 + R() * 28, 5 + R() * 6, 3 + R() * 3, 0, 0, Math.PI * 2);
            g.fill();
          }
          if (R() < 0.08) {
            g.strokeStyle = 'rgba(0,0,0,.35)';
            g.lineWidth = 1.5;
            g.beginPath();
            const cx = x + 8 + R() * 30;
            const cy = y + 8 + R() * 30;
            g.moveTo(cx, cy);
            g.lineTo(cx + 8 + R() * 8, cy + 4 - R() * 8);
            g.lineTo(cx + 14 + R() * 8, cy + 10 + R() * 6);
            g.stroke();
          }
        }
      }
    }
    if (p.floorStyle === 'carpet') {
      const cx0 = W / 2 - 3 * TILE * 0.5 - 24;
      const cw = 3 * TILE + 48 - 48;
      g.fillStyle = '#5A2430';
      g.fillRect(cx0 + 12, AY0, cw, AY1 - AY0);
      g.fillStyle = '#B7793A';
      g.fillRect(cx0 + 12, AY0, 5, AY1 - AY0);
      g.fillRect(cx0 + 12 + cw - 5, AY0, 5, AY1 - AY0);
      g.fillStyle = 'rgba(183,121,58,.35)';
      for (let y = AY0 + 30; y < AY1; y += 64) {
        g.beginPath();
        g.moveTo(W / 2, y - 12);
        g.lineTo(W / 2 + 14, y);
        g.lineTo(W / 2, y + 12);
        g.lineTo(W / 2 - 14, y);
        g.closePath();
        g.fill();
      }
    }
    const sg = g.createLinearGradient(0, AY0, 0, AY0 + 40);
    sg.addColorStop(0, 'rgba(6,3,8,.55)');
    sg.addColorStop(1, 'rgba(6,3,8,0)');
    g.fillStyle = sg;
    g.fillRect(AX0, AY0, AX1 - AX0, 40);
    g.restore();

    // top wall
    g.fillStyle = p.wall;
    g.fillRect(0, TOP, W, TILE);
    g.fillStyle = p.wallTop;
    g.fillRect(0, TOP, W, 7);
    g.strokeStyle = p.wallLine;
    g.lineWidth = 2;
    for (let y = TOP + 7, row = 0; y < AY0; y += 14, row++) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
      for (let x = (row % 2) * 24; x < W; x += 48) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, Math.min(AY0, y + 14));
        g.stroke();
      }
    }
    // side and bottom walls
    g.fillStyle = p.side;
    g.fillRect(0, AY0, AX0, H - AY0);
    g.fillRect(AX1, AY0, W - AX1, H - AY0);
    g.fillRect(0, AY1, W, H - AY1);
    g.fillStyle = p.wallTop;
    g.fillRect(AX0 - 5, AY0, 5, AY1 - AY0 + 5);
    g.fillRect(AX1, AY0, 5, AY1 - AY0 + 5);
    g.fillRect(AX0 - 5, AY1, AX1 - AX0 + 10, 5);
    // sconces
    for (const x of SCONCES) {
      g.fillStyle = '#5E4C68';
      g.fillRect(x - 10, AY0 - 16, 20, 7);
      g.fillStyle = '#1E1424';
      g.fillRect(x - 10, AY0 - 10, 20, 2);
      g.fillStyle = '#E9D6B0';
      g.fillRect(x - 4, AY0 - 28, 8, 12);
    }
  });
  return key;
}

export const SCONCES = [W * 0.2, W * 0.8];
