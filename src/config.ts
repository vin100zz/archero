// Logical resolution: portrait 9:16, scaled to fit the screen.
export const W = 720;
const artMode = import.meta.env.DEV ? new URLSearchParams(location.search).get('peinture') : null;
export const PAINTED = artMode !== '0';
export const ART_PREVIEW = artMode === '1';
export const H = 1280;

// The arena is a 15 × 23 grid of 48 px tiles (walls included), anchored to the bottom.
export const TILE = 48;
export const COLS = 15;
export const ROWS = 23;
export const IN_COLS = COLS - 2; // 13 walkable columns
export const IN_ROWS = ROWS - 2; // 21 walkable rows
export const TOP = H - ROWS * TILE; // 176 px reserved for the HUD
export const AX0 = TILE;
export const AX1 = W - TILE;
export const AY0 = TOP + TILE;
export const AY1 = TOP + (ROWS - 1) * TILE;
export const DOOR_X0 = 6 * TILE; // the door spans wall columns 6–8
export const DOOR_W = 3 * TILE;

export const C = {
  night: 0x161427,
  bg: 0x151328,
  panel: 0x292743,
  panelHi: 0x403b60,
  edge: 0x69658a,
  wax: 0xfff3da,
  flame: 0xffad36,
  flameHi: 0xffe391,
  ember: 0xff634f,
  soot: 0xa35bd1,
  sootHi: 0xc27fe3,
  ink: 0x100d21,
  dim: 0xc6c1dc,
  text: 0xebe8ff,
  moss: 0x87e452,
  coin: 0xe8b04a,
  shard: 0x9fd3c7,
  heal: 0x8fd08a,
};

export const CSS = {
  wax: '#FFF3DA',
  flame: '#FFAD36',
  flameHi: '#FFE391',
  ember: '#FF634F',
  soot: '#C27FE3',
  ink: '#100D21',
  dim: '#C6C1DC',
  text: '#EBE8FF',
  coin: '#E8B04A',
  shard: '#9FD3C7',
  heal: '#8FD08A',
};

export const FONT = {
  game: '"Lilita One", "Trebuchet MS", sans-serif',
  title: '"Grenze Gotisch", Georgia, serif',
  body: '"Figtree", system-ui, sans-serif',
};

export const RARITY = [
  { name: 'Commun', color: 0xb9aeb9, css: '#B9AEB9' },
  { name: 'Rare', color: 0x6fc1ae, css: '#6FC1AE' },
  { name: 'Épique', color: 0xc27fe3, css: '#C27FE3' },
  { name: 'Légendaire', color: 0xffad36, css: '#FFAD36' },
] as const;

export const DEPTH = {
  floor: 0,
  pit: 1,
  decal: 2,
  world: 100, // + y for y-sorting
  bullets: 3000,
  light: 4000,
  glow: 4100,
  fx: 4200,
  text: 4300,
  ui: 5000,
};

export const ROOMS_PER_CHAPTER = 15;
