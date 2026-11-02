import Phaser from 'phaser';
import { C, CSS, FONT, H, W } from '../config';
import { loadSprites, makeBaseTextures } from '../art/textures';

/** Waits for the fonts, rasterizes the sprites, then opens the hub. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    document.getElementById('boot')?.remove();
    this.cameras.main.setBackgroundColor(C.bg);
    const label = this.add
      .text(W / 2, H / 2, 'Mèche', { fontFamily: FONT.title, fontSize: '96px', color: CSS.wax })
      .setOrigin(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: label, alpha: 1, duration: 400 });
    void this.load_().then(() => this.scene.start('Hub'));
  }

  private async load_(): Promise<void> {
    const fonts = [
      `400 32px ${FONT.game}`,
      `800 32px ${FONT.title}`,
      `400 16px ${FONT.body}`,
      `700 16px ${FONT.body}`,
    ];
    const timeout = new Promise((r) => setTimeout(r, 2500));
    await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f, 'Mèche àéè'))), timeout]);
    makeBaseTextures(this);
    await loadSprites(this);
  }
}
