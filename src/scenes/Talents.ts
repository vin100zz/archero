import Phaser from 'phaser';
import { C, CSS, H, W } from '../config';
import { sfx } from '../audio/sfx';
import { TALENTS, type TalentDef } from '../data/talents';
import { persist, save } from '../state/save';
import { background, header, HEADER_H, navBar, NAV_H, scrollArea, type Header } from '../ui/meta';
import { button, drawPanel, fmt, txt } from '../ui/widgets';

/** Permanent upgrades bought with gold. */
export class TalentsScene extends Phaser.Scene {
  private head!: Header;
  private scroll!: ReturnType<typeof scrollArea>;

  constructor() {
    super('Talents');
  }

  create(): void {
    background(this);
    this.scroll = scrollArea(this, HEADER_H + 4, H - NAV_H - 4);
    this.head = header(this, 'Talents');
    navBar(this, 'Talents');
    this.refresh();
  }

  private refresh(): void {
    this.head.refresh();
    const c = this.scroll.content;
    c.removeAll(true);
    const branches = [[0,2,3,9],[1,4,8,10],[5,6,7,11]];
    const paths = this.add.graphics();
    c.add(paths);
    c.add(this.add.image(W/2,50,'nav-star').setDisplaySize(78,78));
    branches.forEach((ids,col)=>{
      const x=132+228*col;
      paths.lineStyle(4,C.coin,.68).lineBetween(W/2,50,x,108);
      c.add(txt(this,x,116,['Endurance','Assaut','Fortune'][col],26,{color:CSS.flameHi}));
      ids.forEach((idx,row)=>{
        const t=TALENTS[idx], y=150+row*282;
        const parent=row ? TALENTS[ids[row-1]] : null;
        const active=!parent || !!save.talents[parent.id];
        if(parent) paths.lineStyle(5,active ? C.flame : C.edge).lineBetween(x,y-38,x,y);
        this.node(t,x,y,active || !!save.talents[t.id]);
      });
    });
    this.scroll.setHeight(1290);
  }

  private node(t: TalentDef, x:number, y:number, active:boolean): void {
    const c=this.scroll.content;
    const lvl=save.talents[t.id] ?? 0;
    const maxed=lvl>=t.max;
    const cost=maxed ? 0 : t.cost(lvl);
    const g=this.add.graphics();
    drawPanel(g,x-106,y,212,244,{radius:22,edge:lvl ? C.coin : C.edge});
    c.add(g);
    c.add(this.add.image(x,y+47,t.icon).setDisplaySize(72,72).setAlpha(active ? 1 : .45));
    c.add(txt(this,x,y+100,t.name,24));
    c.add(txt(this,x,y+144,active ? t.desc(Math.max(1,lvl)) : 'Acquiers le talent précédent',18,
      {font:'body',color:active ? CSS.text : CSS.dim,wrap:196}));
    const width=164/t.max;
    for(let i=0;i<t.max;i++) g.fillStyle(i<lvl ? C.flame : C.edge).fillRoundedRect(x-82+width*i,y+174,width-3,6,3);
    const b = button(this,x,y+212,172,56,maxed ? 'Max.' : fmt(cost),()=>{
      if (this.scroll.dragged()) return;
      if (save.gold < cost || maxed) {
        sfx.deny();
        return;
      }
      save.gold -= cost;
      save.talents[t.id] = lvl + 1;
      persist();
      sfx.upgrade();
      this.refresh();
    }, { color: maxed ? C.panelHi : C.coin, icon: maxed ? undefined : 'coin', iconScale: 0.65, size: 24, disabled: !active || maxed || save.gold < cost });
    c.add(b);
  }
}
