import Phaser from 'phaser';
import { C, W } from '../config';
import { CHAPTERS } from '../data/chapters';
import { save, persist } from '../state/save';
import { background, header } from '../ui/meta';
import { button } from '../ui/widgets';

export class JourneyScene extends Phaser.Scene {
  constructor() { super('Journey'); }

  create(): void {
    background(this);
    header(this, 'Carte');
    button(this, W / 2, 1205, 420, 88, 'Accueil', () => this.scene.start('Hub'));

    this.add.image(W/2,625,'map').setDisplaySize(W,1010);
    const positions = [[450,1000],[185,814],[505,626],[182,441],[505,249]];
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
}
