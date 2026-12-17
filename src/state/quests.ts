import { addItem, persist, save } from './save';
import { randomItemBase, rollRarity } from '../data/items';

export function daily() {
  const now = new Date();
  const day = [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
  if (save.daily.day !== day) save.daily = {day, kills:0, rooms:0, combos:0, claimed:[]};
  return save.daily;
}

export function quests() {
  const d = daily();
  return [
    {id:'rooms',label:'Vider 4 salles',current:d.rooms,target:4},
    {id:'kills',label:'Vaincre 20 ennemis',current:d.kills,target:20},
    {id:'combos',label:'Créer une synergie',current:d.combos,target:1},
    {id:'hundred',label:'Vaincre 100 ennemis',current:save.totals.kills,target:100},
    {id:'win',label:'Terminer un chapitre',current:save.totals.wins,target:1},
    {id:'all',label:'Terminer les 3 chapitres',current:Object.values(save.cleared).filter(Boolean).length,target:3},
  ].map((q,i)=>({...q, permanent:i>=3, claimed:(i>=3 ? save.achievements : d.claimed).includes(q.id)}));
}

export function claim(id:string) {
  const q = quests().find(q=>q.id===id);
  if (!q || q.claimed || q.current<q.target) return;
  const rarity = id==='all' ? 3 : q.permanent ? 2 : rollRarity([55,35,9,1]);
  const item = addItem(randomItemBase(),rarity);
  (q.permanent ? save.achievements : save.daily.claimed).push(id);
  persist();
  return item;
}
