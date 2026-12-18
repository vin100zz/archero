export type Behavior =
  | 'chaser'
  | 'turret'
  | 'flyer'
  | 'charger'
  | 'splitter'
  | 'shield'
  | 'mb-turret'
  | 'mb-charger'
  | 'mb-flyer'
  | 'boss-fondue'
  | 'boss-lustre'
  | 'boss-eteignoir'
  | 'boss-roots'
  | 'boss-forge';

export interface EnemyDef {
  id: string;
  name: string;
  desc: string;
  tex: string;
  scale?: number;
  r: number; // body radius
  hp: number;
  speed: number;
  dmg: number; // contact and bullet damage
  xp: number;
  gold: number;
  behavior: Behavior;
  fly?: boolean;
  rank?: 'mini' | 'boss';
  hidden?: boolean; // not listed in the bestiary
}

export const ENEMIES: Record<string, EnemyDef> = {
  rat: {id:'rat', name:'Rat de suie', desc:'Il te poursuit par bonds rapides.', tex:'rat',
    r:16, hp:23, speed:128, dmg:9, xp:2, gold:1, behavior:'chaser'},
  moine: {id:'moine', name:'Moine fantôme', desc:'Il plane et tire trois orbes en éventail.', tex:'moine',
    r:21, hp:45, speed:0, dmg:14, xp:3, gold:2, behavior:'turret', fly:true},
  statue: {id:'statue', name:'Ange de pierre', desc:'Brise sa garde ou vise son dos.', tex:'statue',
    r:25, hp:76, speed:54, dmg:16, xp:5, gold:3, behavior:'shield'},
  gargouille: {id:'gargouille', name:'Gargouille', desc:'Elle survole les obstacles et fond sur toi.', tex:'gargouille',
    r:23, hp:56, speed:140, dmg:17, xp:4, gold:2, behavior:'flyer', fly:true},
  goutte: {
    id: 'goutte', name: 'Goutte', desc: 'Une goutte de Suie qui fonce droit sur toi. Reste mobile.',
    tex: 'goutte', r: 20, hp: 30, speed: 95, dmg: 12, xp: 2, gold: 1, behavior: 'chaser',
  },
  'goutte-petite': {
    id: 'goutte-petite', name: 'Gouttelette', desc: 'Ce qui reste d’un Scindeur.',
    tex: 'goutte', scale: 0.6, r: 13, hp: 14, speed: 125, dmg: 8, xp: 1, gold: 0, behavior: 'chaser', hidden: true,
  },
  fumerolle: {
    id: 'fumerolle', name: 'Fumerolle', desc: 'Une cheminée immobile qui crache trois boules de suie en éventail.',
    tex: 'fumerolle', r: 24, hp: 45, speed: 0, dmg: 12, xp: 3, gold: 1, behavior: 'turret',
  },
  mouchard: {
    id: 'mouchard', name: 'Mouchard', desc: 'Une chauve-souris de suie. Vole en zigzag par-dessus les obstacles.',
    tex: 'mouchard', r: 18, hp: 22, speed: 125, dmg: 10, xp: 2, gold: 1, behavior: 'flyer', fly: true,
  },
  belier: {
    id: 'belier', name: 'Bélier', desc: 'Il s’arrête, clignote, puis charge en ligne droite. Écarte-toi.',
    tex: 'belier', r: 25, hp: 60, speed: 70, dmg: 18, xp: 4, gold: 2, behavior: 'charger',
  },
  scindeur: {
    id: 'scindeur', name: 'Scindeur', desc: 'Se divise en deux gouttelettes quand il meurt.',
    tex: 'scindeur', r: 24, hp: 50, speed: 75, dmg: 12, xp: 3, gold: 2, behavior: 'splitter',
  },
  portecloche: {
    id: 'portecloche', name: 'Porte-cloche', desc: 'Sa cloche de verre arrête les tirs de face. Prends-le de côté.',
    tex: 'portecloche', r: 25, hp: 70, speed: 60, dmg: 14, xp: 4, gold: 2, behavior: 'shield',
  },
  'fumerolle-mere': {
    id: 'fumerolle-mere', name: 'Fumerolle mère', desc: 'Crache des spirales de suie et appelle des Gouttes.',
    tex: 'fumerolle-xl', r: 48, hp: 520, speed: 0, dmg: 14, xp: 20, gold: 15, behavior: 'mb-turret', rank: 'mini',
  },
  'belier-cuirasse': {
    id: 'belier-cuirasse', name: 'Bélier cuirassé', desc: 'Chaque charge finit par une onde de choc.',
    tex: 'belier-xl', r: 46, hp: 600, speed: 60, dmg: 22, xp: 20, gold: 15, behavior: 'mb-charger', rank: 'mini',
  },
  'grand-mouchard': {
    id: 'grand-mouchard', name: 'Grand Mouchard', desc: 'Plonge sur toi et tire en éventail.',
    tex: 'mouchard-xl', r: 44, hp: 540, speed: 95, dmg: 18, xp: 20, gold: 15, behavior: 'mb-flyer', fly: true, rank: 'mini',
  },
  sphinx: {
    id:'sphinx', name:'Sphinx des bois', tex:'sphinx', desc:'Ce papillon traverse les fourrés en zigzag.',
    r:21, hp:39, speed:126, dmg:13, xp:4, gold:2, behavior:'flyer', fly:true,
  },
  defense: {
    id:'defense', name:'Défense de mousse', tex:'defense', desc:'Écarte-toi de sa charge puis esquive le cercle de tirs.',
    r:48, hp:620, speed:65, dmg:21, xp:22, gold:17, behavior:'mb-charger', rank:'mini',
  },
  ronce: {
    id:'ronce', name:'Le Vieux Chêne', tex:'ronce', desc:'Ses racines encerclent ta position. Les papillons arrivent à mi-vie.',
    r:66, hp:1850, speed:0, dmg:19, xp:44, gold:60, behavior:'boss-roots', rank:'boss',
  },
  diablotin: {
    id:'diablotin', name:'Diablotin', tex:'diablotin', desc:'Il te poursuit au-dessus des braises.',
    r:20, hp:42, speed:110, dmg:14, xp:4, gold:2, behavior:'chaser', fly:true,
  },
  mortier: {
    id:'mortier', name:'Mortier ardent', tex:'mortier', desc:'Ses spirales de feu masquent l’arrivée des diablotins.',
    r:48, hp:650, speed:0, dmg:17, xp:23, gold:18, behavior:'mb-turret', rank:'mini',
  },
  basalte: {
    id:'basalte', name:'Roi de basalte', tex:'basalte', desc:'Il alterne frappes brûlantes et salves en éventail. Change de direction après la visée.',
    r:66, hp:2050, speed:52, dmg:21, xp:48, gold:65, behavior:'boss-forge', rank:'boss',
  },
  fondue: {
    id: 'fondue', name: 'La Grande Fondue', desc: 'Une Goutte géante. Laisse des flaques collantes et se divise à mi-vie.',
    tex: 'fondue', r: 70, hp: 1500, speed: 55, dmg: 20, xp: 40, gold: 40, behavior: 'boss-fondue', rank: 'boss',
  },
  lustre: {
    id: 'lustre', name: 'Le Lustre', desc: 'Accroché au plafond. Les ombres au sol annoncent la chute de ses bougies.',
    tex: 'lustre', r: 60, hp: 1800, speed: 90, dmg: 22, xp: 40, gold: 50, behavior: 'boss-lustre', fly: true, rank: 'boss',
  },
  eteignoir: {
    id: 'eteignoir', name: 'L’Éteignoir', desc: 'Il aspire la lumière : ton halo rétrécit pendant tout le combat.',
    tex: 'eteignoir', r: 60, hp: 2300, speed: 80, dmg: 24, xp: 40, gold: 60, behavior: 'boss-eteignoir', fly: true, rank: 'boss',
  },
};
