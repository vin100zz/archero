import type { ItemInstance, Slot } from '../data/items';
import { CHAPTERS } from '../data/chapters';
import { ART_PREVIEW } from '../config';

export interface Options {
  sfx: boolean;
  music: boolean;
  light: boolean;
  reduced: boolean;
  shake: boolean;
  vibrate: boolean;
  numbers: boolean;
  debug: boolean;
}

export interface SaveData {
  v: 1;
  checkpoint?: string;
  gold: number;
  shards: number;
  exp: number;
  unlocked: number; // highest chapter available
  chapter: number; // chapter selected in the hub
  best: Record<number, number>; // best room reached per chapter
  cleared: Record<number, boolean>;
  items: ItemInstance[];
  equipped: Record<Slot, number | null>; // item uid per slot
  talents: Record<string, number>;
  seen: Record<string, boolean>; // bestiary
  nextUid: number;
  opts: Options;
  totals: { runs: number; kills: number; wins: number };
}

const KEY = 'meche-save-v1';

function defaults(): SaveData {
  return {
    v: 1,
    gold: 150,
    shards: 4,
    exp: 0,
    unlocked: 1,
    chapter: 1,
    best: {},
    cleared: {},
    items: [
      { uid: 1, base: 'lanterne-cuivre', rarity: 0, level: 1 },
      { uid: 2, base: 'manteau-laine', rarity: 0, level: 1 },
    ],
    equipped: { weapon: 1, armor: 2, ring: null, pet: null },
    talents: {},
    seen: {},
    nextUid: 3,
    opts: { sfx: true, music: true, light: true, reduced: false, shake: true, vibrate: true, numbers: true, debug: false },
    totals: { runs: 0, kills: 0, wins: 0 },
  };
}

function load(): SaveData {
  const d = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...d,
      ...s,
      // Players who finished the previous last chapter keep their victory.
      unlocked: Math.min(CHAPTERS.length, Math.max(s.unlocked ?? 1,
        ...CHAPTERS.filter(ch => s.cleared?.[ch.id]).map(ch => ch.id + 1))),
      opts: { ...d.opts, ...(s.opts ?? {}) },
      totals: { ...d.totals, ...(s.totals ?? {}) },
      equipped: { ...d.equipped, ...(s.equipped ?? {}) },
    };
  } catch {
    return d;
  }
}

export const save: SaveData = load();

export function persist(): void {
  if (ART_PREVIEW) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* storage unavailable: progress lasts for this session only */
  }
}

export function resetSave(): void {
  const d = defaults();
  for (const k of Object.keys(save) as (keyof SaveData)[]) delete (save as unknown as Record<string, unknown>)[k];
  Object.assign(save, d);
  persist();
}

/** Account level from accumulated experience. */
export function profileLevel(exp = save.exp): { level: number; cur: number; need: number } {
  let level = 1;
  let need = 60;
  let rest = exp;
  while (rest >= need && level < 60) {
    rest -= need;
    level++;
    need = 60 + level * 40;
  }
  return { level, cur: rest, need };
}

export function itemByUid(uid: number | null | undefined): ItemInstance | undefined {
  if (uid == null) return undefined;
  return save.items.find((i) => i.uid === uid);
}

export function addItem(base: string, rarity: number, level = 1): ItemInstance {
  const it = { uid: save.nextUid++, base, rarity, level };
  save.items.push(it);
  return it;
}

export function isEquipped(uid: number): boolean {
  return Object.values(save.equipped).includes(uid);
}
