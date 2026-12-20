import type Phaser from 'phaser';
import { AX0, AY0, DEPTH, TILE } from '../config';
import type { Cell } from '../data/rooms';

type Brush = CanvasRenderingContext2D;

// One texture per footprint, shared by every room. Keep collisions tile-based.
export function pits(scene: Phaser.Scene, layout: Cell[][]) {
  const pools: Phaser.GameObjects.Image[] = [];
  const used = layout.map(row => row.map(() => false));
  const free = (r: number, c: number) => layout[r]?.[c] === 'O' && !used[r][c];
  layout.forEach((row, r) => row.forEach((_, c) => {
    if (!free(r, c)) return;
    let cols = 1, rows = 1;
    while (free(r, c + cols)) cols++;
    while (layout[r + rows]?.slice(c, c + cols).every((_, i) => free(r + rows, c + i))) rows++;
    for (let j = r; j < r + rows; j++) used[j].fill(true, c, c + cols);
    const key = `basin-${cols}-${rows}`;
    const w = cols * TILE, h = rows * TILE;
    if (!scene.textures.exists(key)) {
      const t = scene.textures.createCanvas(key, w, h)!;
      basin(t.context, w, h);
      t.refresh();
    }
    pools.push(scene.add.image(AX0+c*TILE, AY0+r*TILE, key).setOrigin(0).setDepth(DEPTH.pit));
  }));
  return pools;
}

function glint(g: Brush, x: number, y: number, width: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, width, 1.6, -.06, 0, Math.PI * 2);
  g.fill();
}

function basin(g: Brush, w: number, h: number) {
  const rim = h === TILE ? 8 : 12;
  const box = (x: number, y: number, width: number, height: number, radius: number, fill: string | CanvasGradient) => {
    g.beginPath();
    g.roundRect(x, y, width, height, radius);
    g.fillStyle = fill;
    g.fill();
  };
  box(0, 0, w, h, 13, '#100f21');
  const water = g.createLinearGradient(0, rim, 0, h-rim);
  water.addColorStop(0, '#0a142a');
  water.addColorStop(.52, '#0b4059');
  water.addColorStop(1, '#128389');
  box(rim-1, rim, w-2*rim+2, h-2*rim, 7, water);
  g.save();
  g.clip();
  g.lineWidth = 2;
  for (let i=0; i<Math.ceil(w/100); i++) {
    const x = (i+.5)*w/Math.ceil(w/100);
    const y = h*(i%2 ? .42 : .59);
    const size = Math.min(20, w*.19);
    g.strokeStyle = '#50b9c9';
    g.beginPath();
    g.ellipse(x, y, size, size*.27, -.07, .3, 5.3);
    g.stroke();
    glint(g,x-size*.5,y+size*.24,size*.45,'#9de9ee');
    glint(g,x+size*.7,y-9,size*.35,'#418997');
  }
  g.restore();

  // Stagger the joints and give each stone a lit lip and a dark front face.
  const course = (length: number, offset: number) => {
    const count = Math.max(1, Math.round(length / 36));
    for (let i=0; i<count; i++) {
      const x = i*length/count+1.5, width = length/count-3;
      box(x, 0, width, rim-2, 4, '#323249');
      box(x, 0, width, rim-4, 3, ['#69748a','#879097','#737b86'][(i+offset)%3]);
      box(x+3, .5, width*.6, 1.7, 1, '#c1c6be');
    }
  };
  for (let i=0; i<4; i++) {
    const length = i%2 ? h : w;
    g.save();
    g.translate(2, 2);
    course(length-4, i);
    g.restore();
    g.translate(length, 0);
    g.rotate(Math.PI/2);
  }
}

// A wavy shoreline follows the 70 px slowing radius, with no masonry or combat ring.
export function shallowWater(scene: Phaser.Scene) {
  const key = 'shallow-water';
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, 152, 152)!;
  const g = t.context;
  g.translate(76,76);
  g.beginPath();
  for (let i=0; i<=128; i++) {
    const a = i*Math.PI/64;
    const r = 69 + 3*Math.sin(5*a) + 2*Math.sin(9*a+1);
    g.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  g.closePath();
  const water = g.createLinearGradient(0,-70,0,70);
  water.addColorStop(0,'#136c89');
  water.addColorStop(.65,'#198b9c');
  water.addColorStop(1,'#43c7bc');
  g.strokeStyle = '#0a263e';
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = water;
  g.fill();
  g.clip();
  g.lineWidth = 5;
  g.strokeStyle = '#81ece1';
  g.stroke();
  g.fillStyle = '#0a54786b';
  g.beginPath();
  g.ellipse(-3,-8,61,51,-.25,0,Math.PI*2);
  g.fill();
  for (const [x,y,len] of [[-25,-42,14],[-9,-48,6],[38,-14,12],[-42,17,9],[17,46,16],[38,39,5]]) {
    glint(g,x,y,len,'#a2fff0');
  }
  t.refresh();
  return key;
}
