export interface TalentDef {
  id: string;
  name: string;
  desc: (level: number) => string;
  max: number;
  icon: string;
  cost: (level: number) => number; // gold to go from level to level + 1
}

const linear = (base: number, step: number) => (l: number) => base + step * l;

export const TALENTS: TalentDef[] = [
  { id: 'vigueur', name: 'Vigueur', icon: 'sk-meche', max: 10, cost: linear(80, 60), desc: (l) => `Vie max. +${4 * l} %` },
  { id: 'force', name: 'Force', icon: 'sk-puissance', max: 10, cost: linear(80, 60), desc: (l) => `Attaque +${4 * l} %` },
  { id: 'fer', name: 'Peau de fer', icon: 'sk-cloche', max: 5, cost: linear(150, 120), desc: (l) => `Dégâts subis −${3 * l} %` },
  { id: 'recup', name: 'Récupération', icon: 'sk-bouillon', max: 5, cost: linear(150, 120), desc: (l) => `Soin de ${3 * l} % par salle vidée` },
  { id: 'agilite', name: 'Agilité', icon: 'sk-pas', max: 5, cost: linear(120, 100), desc: (l) => `Vitesse +${3 * l} %` },
  { id: 'sagesse', name: 'Sagesse', icon: 'sk-lanterne', max: 5, cost: linear(120, 100), desc: (l) => `Expérience +${6 * l} %` },
  { id: 'bourse', name: 'Bourse', icon: 'sk-aimant', max: 5, cost: linear(120, 100), desc: (l) => `Or gagné +${8 * l} %` },
  { id: 'relance', name: 'Relance', icon: 'sk-oeil', max: 2, cost: (l) => [500, 1400][l] ?? 0, desc: (l) => `${1 + l} relance${l ? 's' : ''} de dons par partie` },
  { id: 'depart', name: 'Bon départ', icon: 'sk-gerbe', max: 1, cost: () => 1000, desc: (l) => (l ? 'Commence chaque partie avec un don' : 'Commence chaque partie avec un don (non acquis)') },
  { id: 'garde', name: 'Sentinelle', icon: 'sk-cloche', max: 1, cost: () => 1800, desc: () => 'Bouclier rechargeable' },
  { id: 'elan', name: 'Élan', icon: 'sk-aurore', max: 3, cost: linear(850, 400), desc: l => 'Cadence +' + l * 6 + ' %' },
  { id: 'cle', name: 'Clé dorée', icon: 'key-talent', max: 2, cost: linear(650, 500), desc: l => '+' + l + ' éclat(s) par coffre' },
];

export const TALENT_BY_ID = Object.fromEntries(TALENTS.map((t) => [t.id, t]));
