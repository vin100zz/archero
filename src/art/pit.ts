import type Phaser from 'phaser';
import { AX0, AY0, DEPTH, TILE } from '../config';
import type { Cell } from '../data/rooms';

// Pixel bounds in the transparent water atlas. Short trenches share the two
// ends of the long one so their stonework stays the same size.
export function waterFrames(texture: Phaser.Textures.Texture) {
  texture.add('square', 0, 0, 0, 192, 192);
  texture.add('pool', 0, 0, 200, 480, 288);
  texture.add('trench', 0, 0, 496, 480, 96);
  for (const cols of [3, 4]) {
    const half = cols * 48;
    texture.add('left-' + cols, 0, 0, 496, half, 96);
    texture.add('right-' + cols, 0, 480 - half, 496, half, 96);
  }
  texture.add('lily', 0, 488, 0, 280, 280);
  texture.add('pebbles', 0, 488, 288, 280, 280);
  texture.add('ripple', 0, 200, 0, 128, 48);
  texture.add('splash', 0, 200, 56, 128, 64);
}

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
    const x = AX0 + c * TILE, y = AY0 + r * TILE;
    const w = cols * TILE, h = rows * TILE;
    const add = (frame: string, left: number, width: number) => {
      pools.push(scene.add.image(left, y, 'water', frame)
        .setOrigin(0).setDisplaySize(width, h).setDepth(DEPTH.pit));
    };
    if (rows === 1 && (cols === 3 || cols === 4)) {
      add('left-' + cols, x, w / 2);
      add('right-' + cols, x + w / 2, w / 2);
    } else {
      add(cols === rows ? 'square' : rows === 1 ? 'trench' : 'pool', x, w);
    }
  }));
  return pools;
}
