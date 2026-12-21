import { CHAPTERS, type ChapterDef } from '../data/chapters';
import { save } from '../state/save';
import { computeStats, type Stats } from './stats';

export interface FoundItem {
  base: string;
  rarity: number;
}

/** Everything that lives for one run (one chapter attempt). */
export class RunState {
  chapter: ChapterDef;
  room = 1;
  stats: Stats;
  hp: number;
  level = 1;
  xp = 0;
  xpTotal = 0;
  pendingLevels = 0;
  gold = 0;
  shards = 0;
  kills = 0;
  report = { damage:0, lost:0, healed:0, crits:0, hits:0, volleys:0, blocked:0, broken:0, bosses:0 };
  elapsed = 0; // seconds
  skills: Record<string, number> = {};
  combos = new Set<string>();
  meteorCd = 0;
  tornadoCd = 0;
  swarmCd = 0;
  order: string[] = []; // skills in pick order
  found: FoundItem[] = [];
  bought: string[] = []; // merchant offers already taken
  rerolls: number;
  revives = 0;
  shieldReady = true;
  outcome: 'win' | 'lose' | null = null;
  debugGod = false;

  constructor(chapterId: number, public hard = false) {
    this.chapter = CHAPTERS[chapterId - 1];
    this.stats = computeStats();
    this.hard = hard && !!save.cleared[chapterId];
    if (this.hard) {
      this.chapter = { ...this.chapter, hpMul: this.chapter.hpMul * 1.5, dmgMul: this.chapter.dmgMul * 1.25 };
      this.stats.goldMult *= 1.5;
    }
    this.hp = this.stats.maxHp;
    this.rerolls = this.stats.rerolls;
  }

  xpNeed(): number {
    // Three basic enemies pay for the first choice, even in the Cave.
    return this.level === 1 ? 6 : 5 + this.level * 4;
  }

  /** Adds experience, returns how many levels were gained. */
  addXp(v: number): number {
    const gain = v * this.stats.xpMult;
    this.xp += gain;
    this.xpTotal += gain;
    let levels = 0;
    while (this.xp >= this.xpNeed()) {
      this.xp -= this.xpNeed();
      this.level++;
      levels++;
    }
    this.pendingLevels += levels;
    return levels;
  }

  addGold(v: number): number {
    const g = Math.max(1, Math.round(v * this.stats.goldMult));
    this.gold += g;
    return g;
  }

  heal(frac: number): number {
    const before = this.hp;
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * frac);
    this.report.healed += this.hp-before;
    return this.hp - before;
  }

  hpRatio(): number {
    return Math.max(0, this.hp / this.stats.maxHp);
  }

  isBestRoom(): boolean {
    return this.room > (save.best[this.chapter.id] ?? 0);
  }
}

/** The run in progress, shared by the Run, Hud, LevelUp, Choice, Pause and Results scenes. */
export const session: { run: RunState | null } = { run: null };
