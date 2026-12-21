import type { RunState } from '../game/run';

export interface SkillDef {
  id: string;
  name: string;
  desc: string;
  penalty?: string;
  rarity: 0 | 1 | 2 | 3;
  max: number;
  icon: string;
  apply: (run: RunState) => void;
  available?: (run: RunState) => boolean;
}

export const COMBOS = [
  {id:'meteor',name:'Pluie de météores',pair:['braise','gerbe'],desc:'Trois impacts enflammés toutes les 3 s.'},
  {id:'ice',name:'Éclats de glace',pair:['froid','rebond'],desc:'Les impacts gèlent aussi les voisins.'},
  {id:'swarm',name:'Essaim protecteur',pair:['halo','luciole'],desc:'Les lucioles interceptent un tir toutes les 2 s.'},
  {id:'sun',name:'Lance solaire',pair:['double','perce'],desc:'Une lance traverse la ligne ennemie à chaque volée.'},
  {id:'chain',name:'Électricité en chaîne',pair:['foudre','murs'],desc:'La foudre saute sur deux autres cibles.'},
  {id:'tornado',name:'Tornade de flammes',pair:['braise','souffle'],desc:'Un tourbillon incendie les voisins toutes les 2 s.'},
  {id:'storm',name:'Tempête électrique',pair:['froid','foudre'],desc:'La foudre ralentit et frappe une cible voisine.'},
  {id:'rain',name:'Pluie d’étincelles',pair:['double','rebond'],desc:'Chaque ricochet libère deux étincelles.'},
  {id:'toxic',name:'Essaim toxique',pair:['luciole','poison'],desc:'Les lucioles empoisonnent les ennemis proches.'},
  {id:'focus',name:'Point faible',pair:['oeil','perce'],desc:'+15 % de chances de critique.' , emblem: 0},
  {id:'flight',name:'Vol de braise',pair:['pas','souffle'],desc:'+15 % de cadence et +10 % de vitesse.', emblem: 8},
  {id:'eclipse',name:'Éclipse',pair:['halo','cloche'],desc:'Récupère 6 % de vie après chaque combat.', emblem: 9},
  {id:'nova',name:'Nova défensive',pair:['cloche','braise'],desc:'Briser le bouclier embrase les ennemis proches.'},
];

// Frame 5 is reserved for the chest.
export function comboFrame(combo: typeof COMBOS[number]) {
  if (combo.emblem !== undefined) return combo.emblem;
  const i = COMBOS.filter(c => c.emblem === undefined).indexOf(combo);
  return i < 5 ? i : i + 1;
}

export function completes(run: RunState, id: string) {
  const owns = (key: string) => key === id || run.skills[key] ||
    (key === 'cloche' && run.stats.shield) || (key === 'braise' && run.stats.burn) ||
    (key === 'rebond' && run.stats.ricochet);
  return COMBOS.filter(c => !run.combos.has(c.id) && c.pair.includes(id) && c.pair.every(owns));
}

export const SKILLS: SkillDef[] = [
  { id: 'phenix', name: 'Phénix bleu', desc: 'Chaque 4ᵉ volée lance un phénix perforant à 300 % de dégâts.',
    rarity: 3, max: 1, icon: 'sk-phenix', available: r => r.level >= 4, apply: () => {} },
  { id: 'aurore', name: 'Aurore', desc: '+30 % d’attaque et +1 tir frontal.',
    rarity: 3, max: 1, icon: 'sk-aurore', available: r => r.level >= 4,
    apply: r => { r.stats.atk *= 1.3; r.stats.front++; } },
  {id:'foudre',name:'Foudre',desc:'Électrocute la cible pour 25 % de dégâts en plus.',rarity:1,max:1,icon:'sk-foudre',apply:()=>{}},
  {id:'poison',name:'Poison',desc:'Les tirs empoisonnent la cible pendant 3 s.',rarity:1,max:1,icon:'sk-poison',apply:()=>{}},
  // Shot pattern
  { id: 'double', name: 'Étincelle double', desc: '+1 étincelle vers l’avant.', penalty: 'Dégâts −10 %', rarity: 0, max: 2, icon: 'sk-double', apply: (r) => { r.stats.front++; r.stats.atk *= 0.9; } },
  { id: 'gerbe', name: 'Gerbe', desc: '+2 étincelles en diagonale.', rarity: 1, max: 2, icon: 'sk-gerbe', apply: (r) => { r.stats.diag++; } },
  { id: 'laterale', name: 'Étincelles latérales', desc: '+2 étincelles sur les côtés.', rarity: 0, max: 1, icon: 'sk-laterale', apply: (r) => { r.stats.side++; } },
  { id: 'arriere', name: 'Étincelle arrière', desc: '+1 étincelle vers l’arrière.', rarity: 0, max: 1, icon: 'sk-arriere', apply: (r) => { r.stats.back++; } },
  { id: 'salve', name: 'Salve', desc: 'Tire une seconde fois.', penalty: 'Dégâts −10 %', rarity: 2, max: 2, icon: 'sk-salve', apply: (r) => { r.stats.salvo++; r.stats.atk *= 0.9; } },
  { id: 'perce', name: 'Perce-cire', desc: 'Les étincelles traversent un ennemi de plus.', rarity: 1, max: 2, icon: 'sk-perce', apply: (r) => { r.stats.pierce++; } },
  { id: 'rebond', name: 'Rebond', desc: 'Rebondit vers un autre ennemi.', penalty: 'Rebond à −30 % de dégâts', rarity: 1, max: 3, icon: 'sk-rebond', apply: (r) => { r.stats.ricochet++; } },
  { id: 'murs', name: 'Ricoche-mur', desc: 'Les étincelles rebondissent sur les murs.', rarity: 0, max: 2, icon: 'sk-murs', apply: (r) => { r.stats.wallBounce++; } },
  // Effects
  { id: 'braise', name: 'Braise', desc: 'Brûle la cible pendant 3 s.', rarity: 1, max: 2, icon: 'sk-braise', apply: (r) => { r.stats.burn++; } },
  { id: 'froid', name: 'Cire froide', desc: 'Ralentit la cible de 40 % pendant 2 s.', rarity: 1, max: 1, icon: 'sk-froid', apply: (r) => { r.stats.frost++; } },
  { id: 'luciole', name: 'Luciole', desc: 'Une luciole tourne autour de toi et blesse au contact.', rarity: 0, max: 3, icon: 'sk-luciole', apply: (r) => { r.stats.fireflies++; } },
  { id: 'halo', name: 'Halo', desc: 'Brûle les ennemis tout proches.', rarity: 1, max: 2, icon: 'sk-halo', apply: (r) => { r.stats.halo++; } },
  // Stats
  { id: 'souffle', name: 'Souffle', desc: 'Cadence de tir +20 %.', rarity: 0, max: 3, icon: 'sk-souffle', apply: (r) => { r.stats.fireRate *= 1.2; } },
  { id: 'puissance', name: 'Puissance', desc: 'Attaque +20 %.', rarity: 0, max: 3, icon: 'sk-puissance', apply: (r) => { r.stats.atk *= 1.2; } },
  { id: 'oeil', name: 'Œil vif', desc: 'Critique +10 %, dégâts critiques +40 %.', rarity: 1, max: 2, icon: 'sk-oeil', apply: (r) => { r.stats.crit += 0.1; r.stats.critMult += 0.4; } },
  { id: 'pas', name: 'Pas léger', desc: 'Vitesse de déplacement +12 %.', rarity: 0, max: 2, icon: 'sk-pas', apply: (r) => { r.stats.speed *= 1.12; } },
  { id: 'lanterne', name: 'Grande lanterne', desc: 'Halo de lumière plus large et attaque +10 %.', rarity: 0, max: 2, icon: 'sk-lanterne', apply: (r) => { r.stats.lightRadius *= 1.3; r.stats.atk *= 1.1; } },
  // Survival
  {
    id: 'meche', name: 'Mèche longue', desc: 'Vie max. +20 %, soigne d’autant.', rarity: 0, max: 5, icon: 'sk-meche',
    apply: (r) => { const add = Math.round(r.stats.maxHp * 0.2); r.stats.maxHp += add; r.hp += add; },
  },
  { id: 'seconde', name: 'Seconde flamme', desc: 'Se relève une fois avec 40 % de vie.', rarity: 2, max: 1, icon: 'sk-seconde', apply: (r) => { r.stats.revive++; } },
  { id: 'cloche', name: 'Cloche de verre', desc: 'Un bouclier bloque un coup toutes les 8 s.', rarity: 2, max: 1, icon: 'sk-cloche', available:r=>!r.stats.shield, apply: (r) => { r.stats.shield = 1; r.shieldReady = true; } },
  { id: 'avidite', name: 'Avidité', desc: 'Chaque ennemi vaincu rend 2 % de vie.', rarity: 1, max: 2, icon: 'sk-avidite', apply: (r) => { r.stats.lifesteal += 0.02; } },
  { id: 'aimant', name: 'Aimant', desc: 'Ramasse la cire et l’or de deux fois plus loin.', rarity: 0, max: 1, icon: 'sk-aimant', apply: (r) => { r.stats.magnet *= 2; } },
  { id: 'esquive', name: 'Esquive', desc: '12 % de chances d’éviter un coup.', rarity: 1, max: 2, icon: 'sk-esquive', apply: (r) => { r.stats.dodge += 0.12; } },
  {
    id: 'bouillon', name: 'Bouillon chaud', desc: 'Soigne 40 % de la vie.', rarity: 0, max: 99, icon: 'sk-bouillon',
    apply: (r) => { r.heal(0.4); }, available: (r) => r.hpRatio() < 0.75,
  },
];

export const SKILL_BY_ID: Record<string, SkillDef> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

const RARITY_WEIGHT = [60, 30, 12, 6];

/** Picks `n` distinct skills the run can still take, weighted by rarity. */
export function rollSkills(run: RunState, n: number, exclude: string[] = []): SkillDef[] {
  const pool = SKILLS.filter(
    (s) => (run.skills[s.id] ?? 0) < s.max && !exclude.includes(s.id) && (!s.available || s.available(run)),
  );
  const out: SkillDef[] = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, s) => a + RARITY_WEIGHT[s.rarity], 0);
    let r = Math.random() * total;
    let idx = 0;
    for (; idx < pool.length; idx++) {
      r -= RARITY_WEIGHT[pool[idx].rarity];
      if (r <= 0) break;
    }
    out.push(pool.splice(Math.min(idx, pool.length - 1), 1)[0]);
  }
  return out;
}

export function takeSkill(run: RunState, id: string): void {
  const def = SKILL_BY_ID[id];
  if (!def) return;
  run.skills[id] = (run.skills[id] ?? 0) + 1;
  if (id !== 'bouillon') run.order.push(id);
  def.apply(run);
  run.hp = Math.min(run.hp, run.stats.maxHp);
}
