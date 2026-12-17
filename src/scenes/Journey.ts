import Phaser from 'phaser';
import { C, CSS, RARITY, W } from '../config';
import { CHAPTERS } from '../data/chapters';
import { ITEMS } from '../data/items';
import { claim, quests } from '../state/quests';
import { save, persist } from '../state/save';
import { sfx } from '../audio/sfx';
import { background, header } from '../ui/meta';
import { button, dim, drawPanel, itemFrame, txt } from '../ui/widgets';

export class JourneyScene extends Phaser.Scene {
  constructor() { super('Journey'); }

  create({journal}:{journal?:boolean}) {
    background(this);
    if (journal) this.journal();
    else this.map();
    header(this,journal ? 'Journal' : 'Carte');
    button(this,190,1205,300,88,'Accueil',()=>this.scene.start('Hub'),{color:C.panelHi});
    button(this,530,1205,300,88,journal ? 'Carte':'Quêtes',()=>this.scene.restart({journal:!journal}));
  }

  private map() {
    this.add.image(W/2,625,'map').setDisplaySize(W,1010);
    const positions = [[442,953],[188,552],[496,263]];
    CHAPTERS.forEach((ch,i)=>{
      const [x,y] = positions[i];
      const locked = ch.id>save.unlocked;
      const best = save.best[ch.id] ?? 0;
      const previous = CHAPTERS[i-1]?.name;
      const status = locked && previous ? 'Termine '+previous[0].toLowerCase()+previous.slice(1) : save.cleared[ch.id] ? 'Terminé' : best ? 'Record · Salle '+best : 'Explorer';
      const pin = button(this,x,y,300,114,ch.name,()=>{
        save.chapter=ch.id;
        persist();
        this.scene.start('Hub');
      },{disabled:locked,sub:status,size:32,color:save.chapter===ch.id ? C.coin : C.panelHi});
      if (ch.id===save.chapter) this.tweens.add({targets:pin,y:y-8,yoyo:true,repeat:-1,duration:950,ease:'Sine.InOut'});
    });
  }

  private journal() {
    txt(this,360,166,'Quêtes du jour',50,{font:'title',color:CSS.flameHi});
    txt(this,360,216,'Renouvelées à minuit  ·  Coffre aléatoire',23,{color:CSS.text});
    txt(this,360,698,'Succès',50,{font:'title',color:CSS.flameHi});
    const g = this.add.graphics();
    quests().forEach((q,i)=>{
      const y = 309 + 134*i + (q.permanent ? 98 : 0);
      const ready = q.current>=q.target && !q.claimed;
      drawPanel(g,32,y-60,656,120,{edge:ready ? C.coin : C.edge});
      this.add.image(94,y,'gifts',5).setDisplaySize(92,92).setAlpha(q.claimed ? .38 : 1);
      txt(this,155,y-20,q.label,25,{align:'left'});
      const rarity = q.id==='all' ? 'Légendaire' : 'Épique';
      txt(this,155,y+12,Math.min(q.current,q.target)+' / '+q.target+(q.permanent ? '  ·  '+rarity : ''),20,{align:'left',color:CSS.flameHi});
      g.fillStyle(C.edge).fillRoundedRect(155,y+32,285,8,4);
      if(q.current) g.fillStyle(C.coin).fillRoundedRect(155,y+32,285*Math.min(1,q.current/q.target),8,4);
      if(ready) button(this,567,y,190,78,'Ouvrir',()=>this.reward(q.id),{size:27});
      else txt(this,567,y,q.claimed ? 'Reçu' : 'En cours',24,{color:q.claimed ? CSS.heal : CSS.dim});
    });
  }

  private reward(id:string) {
    const item = claim(id);
    if (!item) { this.scene.restart({journal:true}); return; }
    dim(this,.9);
    const x=360,y=702;
    const glow=this.add.image(x,y,'glow').setTint(C.flame).setScale(.5).setBlendMode(Phaser.BlendModes.ADD);
    this.add.ellipse(x,y-5,266,48,0xffcb43).setStrokeStyle(6,0xb96c23);
    const lid=this.add.image(x,y,'gifts',5).setCrop(0,0,192,87).setScale(1.7);
    this.add.image(x,y,'gifts',5).setCrop(0,87,192,105).setScale(1.7);
    this.tweens.add({targets:lid,y:y-80,angle:-24,alpha:0,duration:450,ease:'Back.Out'});
    this.tweens.add({targets:glow,scale:6,y:y-175,duration:650});
    sfx.upgrade();
    const card=itemFrame(this,x,y,180,ITEMS[item.base].icon,item.rarity).setScale(0);
    this.tweens.add({targets:card,y:480,scale:1,delay:180,duration:550,ease:'Back.Out'});
    this.time.delayedCall(740,()=>{
      sfx.level();
      txt(this,x,264,ITEMS[item.base].name,46,{font:'title'});
      txt(this,x,332,RARITY[item.rarity].name,31,{color:RARITY[item.rarity].css});
      button(this,x,964,396,98,'Continuer',()=>this.scene.restart({journal:true}));
    });
  }
}
