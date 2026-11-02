import Phaser from 'phaser';
import { CSS, H, W } from '../config';
import { button, txt } from '../ui/widgets';

export class HubScene extends Phaser.Scene {
  constructor() {
    super('Hub');
  }

  create(): void {
    this.add.image(W / 2, H / 2, 'bg').setDisplaySize(W, H);
    txt(this, W / 2, 260, 'Mèche', 120, { font: 'title' });
    this.add.image(W / 2, 640, 'hero').setScale(3);
    txt(this, W / 2, 900, 'Accueil en construction', 32, { color: CSS.dim });
    button(this, W / 2, 1060, 420, 120, 'Jouer', () => this.scene.start('Run', { chapter: 1 }));
  }
}
