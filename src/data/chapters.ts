export interface Palette {
  slabs: string[];
  grout: string;
  wall: string;
  wallTop: string;
  wallLine: string;
  side: string;
  floorStyle: 'slabs' | 'carpet' | 'planks';
}

export interface ChapterDef {
  id: number;
  name: string;
  intro: string;
  enemies: string[];
  mini: string;
  boss: string;
  hpMul: number;
  dmgMul: number;
  palette: Palette;
}

export const CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    name: 'La Cave',
    intro: 'Les caves sous la ville, où la Suie a commencé à couler.',
    enemies: ['goutte', 'fumerolle', 'mouchard', 'rat'],
    mini: 'fumerolle-mere',
    boss: 'fondue',
    hpMul: 1,
    dmgMul: 1,
    palette: {
      slabs: ['#3A2F40', '#362B3C', '#40344A'],
      grout: '#231A28',
      wall: '#2B2032',
      wallTop: '#3D3047',
      wallLine: '#1E1624',
      side: '#1B1420',
      floorStyle: 'slabs',
    },
  },
  {
    id: 2,
    name: 'La Chapelle',
    intro: 'Une chapelle oubliée, ses cierges noyés de cire noire.',
    enemies: ['goutte', 'fumerolle', 'mouchard', 'belier', 'scindeur', 'moine', 'statue'],
    mini: 'belier-cuirasse',
    boss: 'lustre',
    hpMul: 1.55,
    dmgMul: 1.25,
    palette: {
      slabs: ['#2F3446', '#2B3041', '#353B4F'],
      grout: '#1C2030',
      wall: '#262A3A',
      wallTop: '#394057',
      wallLine: '#171A26',
      side: '#161926',
      floorStyle: 'carpet',
    },
  },
  {
    id: 3,
    name: 'Le Clocher',
    intro: 'Tout en haut, l’Éteignoir attend sous la grande cloche.',
    enemies: ['goutte', 'fumerolle', 'mouchard', 'belier', 'scindeur', 'portecloche', 'gargouille'],
    mini: 'grand-mouchard',
    boss: 'eteignoir',
    hpMul: 2.15,
    dmgMul: 1.55,
    palette: {
      slabs: ['#4A3428', '#45302A', '#503A2C'],
      grout: '#2A1C17',
      wall: '#3A2422',
      wallTop: '#54342E',
      wallLine: '#24150F',
      side: '#1F1412',
      floorStyle: 'planks',
    },
  },
];

export type RoomKind = 'combat' | 'altar' | 'mini' | 'merchant' | 'boss';

export function roomKind(room: number): RoomKind {
  if (room === 5) return 'altar';
  if (room === 10) return 'mini';
  if (room === 11) return 'merchant';
  if (room === 15) return 'boss';
  return 'combat';
}

export const ROOM_LABEL: Record<RoomKind, string> = {
  combat: 'Combat',
  altar: 'Autel',
  mini: 'Mini-boss',
  merchant: 'Marchand',
  boss: 'Boss',
};
