export type Slot = 'weapon' | 'armor' | 'ring' | 'pet';

export interface ItemBase {
  id: string;
  slot: Slot;
  name: string;
  desc: string;
  icon: string;
  // Stats at level 1, common rarity. Percentages are fractions.
  atk?: number; // flat attack (weapons)
  rate?: number; // fire-rate multiplier (weapons)
  bulletScale?: number;
  hp?: number; // flat max HP
  armor?: number; // damage reduction
  dodge?: number;
  atkPct?: number;
  hpPct?: number;
  crit?: number;
  petDmg?: number; // fraction of hero attack per pet shot
  petRate?: number; // seconds between pet shots
  petSlow?: boolean;
}

export const SLOT_NAME: Record<Slot, string> = {
  weapon: 'Lanterne',
  armor: 'Manteau',
  ring: 'Anneau',
  pet: 'Familier',
};

export const SLOTS: Slot[] = ['weapon', 'armor', 'ring', 'pet'];
export const LEGEND: Record<Slot,string> = {
  weapon:'Soleil levant · +1 tir frontal',
  armor:'Égide · Bouclier rechargeable en 8 s',
  ring:'Source de vie · +1 % de vie par ennemi vaincu',
  pet:'Affinité · Délai entre tirs du familier réduit de 35 %',
};

export const ITEMS: Record<string, ItemBase> = {
  astre: { id: 'astre', slot: 'weapon', name: 'Astrolampe', desc: 'Une lueur stellaire.', icon: 'it-astre', atk: 12, rate: .95 },
  nuit: { id: 'nuit', slot: 'armor', name: 'Voile de nuit', desc: 'Dévie les attaques.', icon: 'it-nuit', hp: 27, dodge: .04 },
  orbite: { id: 'orbite', slot: 'ring', name: 'Orbite', desc: 'Aiguise la visée.', icon: 'it-orbite', crit: .05 },
  mira: { id: 'mira', slot: 'pet', name: 'Mira', desc: 'Un chat ailé qui tire des étincelles.', icon: 'it-mira', petDmg: .42, petRate: 1.15 },
  'lanterne-cuivre': { id: 'lanterne-cuivre', slot: 'weapon', name: 'Lanterne de cuivre', desc: 'Équilibrée.', icon: 'it-lanterne-cuivre', atk: 10, rate: 1 },
  'lanterne-tempete': { id: 'lanterne-tempete', slot: 'weapon', name: 'Lanterne-tempête', desc: 'Tire vite, frappe moins fort.', icon: 'it-lanterne-tempete', atk: 7, rate: 1.4 },
  'lanterne-eglise': { id: 'lanterne-eglise', slot: 'weapon', name: 'Lanterne d’église', desc: 'Lente, mais ses étincelles sont lourdes.', icon: 'it-lanterne-eglise', atk: 15, rate: 0.75, bulletScale: 1.35 },
  'manteau-laine': { id: 'manteau-laine', slot: 'armor', name: 'Manteau de laine', desc: 'Beaucoup de vie.', icon: 'it-manteau-laine', hp: 40 },
  'manteau-cuir': { id: 'manteau-cuir', slot: 'armor', name: 'Manteau de cuir', desc: 'Vie et protection.', icon: 'it-manteau-cuir', hp: 25, armor: 0.05 },
  'cape-suie': { id: 'cape-suie', slot: 'armor', name: 'Cape de suie', desc: 'Légère : aide à esquiver.', icon: 'it-cape-suie', hp: 18, dodge: 0.05 },
  'anneau-rubis': { id: 'anneau-rubis', slot: 'ring', name: 'Anneau de rubis', desc: 'Attaque en pourcentage.', icon: 'it-anneau-rubis', atkPct: 0.06 },
  'anneau-ambre': { id: 'anneau-ambre', slot: 'ring', name: 'Anneau d’ambre', desc: 'Coups critiques.', icon: 'it-anneau-ambre', crit: 0.04 },
  'anneau-jade': { id: 'anneau-jade', slot: 'ring', name: 'Anneau de jade', desc: 'Vie en pourcentage.', icon: 'it-anneau-jade', hpPct: 0.07 },
  luciole: { id: 'luciole', slot: 'pet', name: 'Luciole', desc: 'Tire une petite étincelle sur l’ennemi le plus proche.', icon: 'it-luciole', petDmg: 0.35, petRate: 1.1 },
  phalene: { id: 'phalene', slot: 'pet', name: 'Phalène', desc: 'Tire moins souvent et ralentit la cible.', icon: 'it-phalene', petDmg: 0.5, petRate: 1.8, petSlow: true },
};

export const SETS = [
  { id: 'astral', name: 'Astral', pieces: ['astre', 'nuit', 'orbite', 'mira'], pair: '+10 % critique', full: '+2 lucioles' },
  { id: 'forge', name: 'Fournaise', pieces: ['lanterne-cuivre', 'manteau-cuir', 'anneau-rubis'], pair: '+12 % attaque', full: 'Braise' },
  { id: 'storm', name: 'Orage', pieces: ['lanterne-tempete', 'cape-suie', 'anneau-ambre'], pair: '+12 % cadence', full: 'Rebond' },
  { id: 'sanctuary', name: 'Sanctuaire', pieces: ['lanterne-eglise', 'manteau-laine', 'anneau-jade'], pair: '+15 % vie', full: '+5 % de vie par salle' },
];

export const RARITY_MULT = [1, 1.5, 2.2, 3.2];
export const MAX_LEVEL = [10, 20, 30, 40];

export interface ItemInstance {
  uid: number;
  base: string;
  rarity: number; // 0..3
  level: number;
}

/** Multiplier applied to an item's base stats for its rarity and level. */
export function itemPower(it: ItemInstance): number {
  return RARITY_MULT[it.rarity] * (1 + 0.08 * (it.level - 1));
}

export function upgradeCost(it: ItemInstance): { gold: number; shards: number } {
  return { gold: 40 + 30 * it.level * (it.rarity + 1), shards: Math.ceil(it.level / 3) };
}

/** Human-readable stat lines for an item. */
export function itemLines(it: ItemInstance): string[] {
  const b = ITEMS[it.base];
  const p = itemPower(it);
  const pct = (v: number) => `${Math.round(v * 100)} %`;
  const out: string[] = [];
  if (b.atk) out.push(`Attaque ${Math.round(b.atk * p)}`);
  if (b.rate && b.rate !== 1) out.push(`Cadence ×${b.rate.toFixed(2).replace('.', ',')}`);
  if (b.hp) out.push(`Vie +${Math.round(b.hp * p)}`);
  if (b.armor) out.push(`Dégâts subis −${pct(Math.min(0.4, b.armor * p))}`);
  if (b.dodge) out.push(`Esquive +${pct(Math.min(0.3, b.dodge * p))}`);
  if (b.atkPct) out.push(`Attaque +${pct(b.atkPct * p)}`);
  if (b.hpPct) out.push(`Vie +${pct(b.hpPct * p)}`);
  if (b.crit) out.push(`Critique +${pct(b.crit * p)}`);
  if (b.petDmg) out.push(`Dégâts ${pct(b.petDmg * p)} de l’attaque`);
  return out;
}

const DROP_POOL = Object.keys(ITEMS);

export function randomItemBase(rng = Math.random): string {
  return DROP_POOL[Math.floor(rng() * DROP_POOL.length)];
}

export function rollRarity(weights: number[], rng = Math.random): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return 0;
}
