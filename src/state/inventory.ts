import { ITEMS, MAX_LEVEL, upgradeCost, type ItemInstance, type Slot } from '../data/items';
import { isEquipped, persist, save } from './save';

export function slotOf(it: ItemInstance): Slot {
  return ITEMS[it.base].slot;
}

export function equip(it: ItemInstance): void {
  save.equipped[slotOf(it)] = it.uid;
  persist();
}

/** The lantern slot can't be left empty: Mèche always carries one. */
export function canUnequip(it: ItemInstance): boolean {
  return slotOf(it) !== 'weapon';
}

export function unequip(it: ItemInstance): void {
  if (!canUnequip(it)) return;
  save.equipped[slotOf(it)] = null;
  persist();
}

export function upgradeState(it: ItemInstance): { ok: boolean; reason?: string; gold: number; shards: number } {
  const cost = upgradeCost(it);
  if (it.level >= MAX_LEVEL[it.rarity]) return { ok: false, reason: 'Niveau max.', ...cost };
  if (save.gold < cost.gold) return { ok: false, reason: 'Pas assez d’or', ...cost };
  if (save.shards < cost.shards) return { ok: false, reason: 'Pas assez d’éclats', ...cost };
  return { ok: true, ...cost };
}

export function upgrade(it: ItemInstance): boolean {
  const st = upgradeState(it);
  if (!st.ok) return false;
  save.gold -= st.gold;
  save.shards -= st.shards;
  it.level++;
  persist();
  return true;
}

/** Two other copies (same item, same rarity) needed to fuse into the next rarity. */
export function fusionPartners(it: ItemInstance): ItemInstance[] {
  if (it.rarity >= 3) return [];
  const same = save.items
    .filter((o) => o.uid !== it.uid && o.base === it.base && o.rarity === it.rarity)
    .sort((a, b) => Number(isEquipped(a.uid)) - Number(isEquipped(b.uid)) || a.level - b.level);
  return same.length >= 2 ? same.slice(0, 2) : [];
}

export function fuse(it: ItemInstance): boolean {
  const partners = fusionPartners(it);
  if (partners.length < 2) return false;
  const ids = new Set(partners.map((p) => p.uid));
  // keep the best level, and the equipped state of any consumed copy
  const wasEquipped = partners.some((p) => isEquipped(p.uid));
  it.level = Math.max(it.level, ...partners.map((p) => p.level));
  it.rarity++;
  save.items = save.items.filter((o) => !ids.has(o.uid));
  for (const slot of Object.keys(save.equipped) as Slot[]) {
    if (save.equipped[slot] !== null && ids.has(save.equipped[slot]!)) save.equipped[slot] = null;
  }
  if (wasEquipped) save.equipped[slotOf(it)] = it.uid;
  persist();
  return true;
}

export function sellValue(it: ItemInstance): number {
  return Math.round(20 * (it.rarity + 1) * (1 + 0.4 * (it.level - 1)));
}

export function sell(it: ItemInstance): number {
  if (isEquipped(it.uid)) return 0;
  const v = sellValue(it);
  save.gold += v;
  save.items = save.items.filter((o) => o.uid !== it.uid);
  persist();
  return v;
}

/** Equipped first, then by rarity and level. */
export function sortedItems(): ItemInstance[] {
  return [...save.items].sort(
    (a, b) => Number(isEquipped(b.uid)) - Number(isEquipped(a.uid)) || b.rarity - a.rarity || b.level - a.level || a.base.localeCompare(b.base),
  );
}
