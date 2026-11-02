import Phaser from 'phaser';
import { CSS, FONT, H, W } from '../config';

export class HubScene extends Phaser.Scene {
  constructor() {
    super('Hub');
  }

  create(): void {
    this.add.image(W / 2, H / 2, 'bg').setDisplaySize(W, H);
    this.add.text(W / 2, 260, 'Mèche', { fontFamily: FONT.title, fontSize: '120px', color: CSS.wax }).setOrigin(0.5);
    this.add.image(W / 2, 640, 'hero').setScale(3);
    this.add
      .text(W / 2, 900, 'Le jeu arrive…', { fontFamily: FONT.game, fontSize: '40px', color: CSS.dim })
      .setOrigin(0.5);
  }
}
