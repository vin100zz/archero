import type Phaser from 'phaser';
import { TILE } from '../config';
import type { Cell } from '../data/rooms';

// Keep the rim inside the collision bounds and omit it between adjacent tiles.
export function drawPitTile(g: Phaser.GameObjects.Graphics, layout: Cell[][], r: number, c: number, x: number, y: number) {
  const top = layout[r - 1]?.[c] !== 'O';
  const bottom = layout[r + 1]?.[c] !== 'O';
  const left = layout[r][c - 1] !== 'O';
  const right = layout[r][c + 1] !== 'O';
  const rect = (dx: number, dy: number, w: number, h: number, color: number) =>
    g.fillStyle(color).fillRect(x + dx, y + dy, w, h);

  rect(0, 0, TILE, TILE, 0x092b38);
  if (top) {
    rect(0, 0, TILE, 16, 0x09212e);
    rect(0, 10, TILE, 3, 0x213446);
  }
  if (left) rect(0, 0, 11, TILE, 0x09212e);
  if (right) rect(TILE - 11, 0, 11, TILE, 0x09212e);

  // Deterministic glints, distinct from circular shots and terrain indicators.
  if ((r + c) % 2 === 0) {
    const dy = 20 + (r * 7 + c * 3) % 9;
    rect(13, dy, 19, 2, 0x43888e);
    rect(22, dy + 5, 12, 2, 0x28616b);
  }

  const stone = 0x647080;
  const edge = 0x98a4aa;
  const ink = 0x101b28;
  if (left || right) {
    for (const dx of [0, TILE - 8]) {
      if (dx === 0 ? !left : !right) continue;
      rect(dx, 0, 8, TILE, ink);
      rect(dx + 2, 1, 4, TILE - 1, stone);
      rect(dx + 2, 1, 2, TILE - 2, edge);
    }
  }
  for (const dy of [0, TILE - 8]) {
    if (dy === 0 ? !top : !bottom) continue;
    rect(0, dy, TILE, 8, ink);
    rect(1, dy + 1, TILE - 2, 5, stone);
    rect(2, dy + 1, TILE - 4, 2, edge);
  }
}
