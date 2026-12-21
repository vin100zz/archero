import { ITEMS, SETS, itemPower } from '../data/items';
import { itemByUid, profileLevel, save } from '../state/save';

export function equipmentSets() {
  const bases = Object.values(save.equipped).map(uid => itemByUid(uid)?.base);
  return SETS.map(set => ({ ...set, count: set.pieces.filter(id => bases.includes(id)).length }));
}

export interface Stats {
  maxHp: number;
  atk: number;
  fireRate: number; // shots per second
  speed: number;
  crit: number;
  critMult: number;
  dodge: number;
  armor: number;
  bulletScale: number;
  // shot pattern
  front: number;
  diag: number;
  side: number;
  back: number;
  salvo: number;
  pierce: number;
  ricochet: number;
  wallBounce: number;
  // effects
  burn: number;
  frost: number;
  fireflies: number;
  halo: number;
  lifesteal: number;
  magnet: number;
  revive: number;
  shield: number;
  lightRadius: number;
  // economy
  xpMult: number;
  goldMult: number;
  healOnClear: number;
  rerolls: number;
  // pet
  petDmg: number;
  petRate: number;
  petSlow: boolean;
  petIcon: string | null;
}

const lvl = (id: string) => save.talents[id] ?? 0;

/** Hero stats at the start of a run: equipment, talents and account level. */
export function computeStats(): Stats {
  const s: Stats = {
    maxHp: 100,
    atk: 8,
    fireRate: 1.6,
    speed: 270,
    crit: 0.05,
    critMult: 2,
    dodge: 0,
    armor: 0,
    bulletScale: 1,
    front: 1,
    diag: 0,
    side: 0,
    back: 0,
    salvo: 0,
    pierce: 0,
    ricochet: 0,
    wallBounce: 0,
    burn: 0,
    frost: 0,
    fireflies: 0,
    halo: 0,
    lifesteal: 0,
    magnet: 1,
    revive: 0,
    shield: 0,
    lightRadius: 1,
    xpMult: 1,
    goldMult: 1,
    healOnClear: 0,
    rerolls: 1,
    petDmg: 0,
    petRate: 0,
    petSlow: false,
    petIcon: null,
  };

  let atkPct = 0;
  let hpPct = 0;
  for (const uid of Object.values(save.equipped)) {
    const it = itemByUid(uid);
    if (!it) continue;
    const b = ITEMS[it.base];
    const p = itemPower(it);
    if (it.rarity === 3) {
      if (b.slot === 'weapon') s.front++;
      if (b.slot === 'armor') s.shield = 1;
      if (b.slot === 'ring') s.lifesteal += .01;
    }
    if (b.atk) s.atk = b.atk * p;
    if (b.rate) s.fireRate *= b.rate;
    if (b.bulletScale) s.bulletScale = b.bulletScale;
    if (b.hp) s.maxHp += b.hp * p;
    if (b.armor) s.armor += Math.min(0.4, b.armor * p);
    if (b.dodge) s.dodge += Math.min(0.3, b.dodge * p);
    if (b.atkPct) atkPct += b.atkPct * p;
    if (b.hpPct) hpPct += b.hpPct * p;
    if (b.crit) s.crit += b.crit * p;
    if (b.petDmg) {
      s.petDmg = b.petDmg * p;
      s.petRate = (b.petRate ?? 1.2) * (it.rarity === 3 ? .65 : 1);
      s.petSlow = !!b.petSlow;
      s.petIcon = b.icon;
    }
  }

  for (const set of equipmentSets()) {
    if (set.count < 2) continue;
    if (set.id === 'astral') {
      s.crit += .10;
      if (set.count === set.pieces.length) s.fireflies += 2;
    } else if (set.id === 'forge') {
      s.atk *= 1.12;
      if (set.count === 3) s.burn++;
    } else if (set.id === 'storm') {
      s.fireRate *= 1.12;
      if (set.count === 3) s.ricochet++;
    } else {
      s.maxHp *= 1.15;
      if (set.count === 3) s.healOnClear += .05;
    }
  }

  const plevel = profileLevel().level;
  const accountBonus = 1 + 0.02 * (plevel - 1);
  s.atk *= (1 + atkPct) * (1 + 0.04 * lvl('force')) * accountBonus;
  s.maxHp = Math.round(s.maxHp * (1 + hpPct) * (1 + 0.04 * lvl('vigueur')) * accountBonus);
  s.armor = Math.min(0.6, s.armor + 0.03 * lvl('fer'));
  s.speed *= 1 + 0.03 * lvl('agilite');
  s.xpMult += 0.06 * lvl('sagesse');
  s.goldMult += 0.08 * lvl('bourse');
  s.healOnClear += 0.03 * lvl('recup');
  s.rerolls += lvl('relance');
  if (lvl('garde')) s.shield = 1;
  s.fireRate *= 1 + .06 * lvl('elan');
  return s;
}

export function powerScore(s: Stats): number {
  return Math.round(s.atk * s.fireRate * 6 + s.maxHp * 0.8 + s.crit * 200 + s.armor * 400 + s.dodge * 300);
}
