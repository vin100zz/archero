import Phaser from 'phaser';
import { ART_PREVIEW, C, CSS, FONT, H, W, PAINTED } from '../config';
import { CHAPTERS } from '../data/chapters';
import { ENEMIES } from '../data/enemies';
import { save } from '../state/save';
import { loadSprites, makeBaseTextures } from '../art/textures';
import endings from '../art/epilogues.webp';
import creatures from '../art/creatures.webp';
import monsters from '../art/monstres.webp';
import gifts from '../art/dons.webp';
import { waterFrames } from '../art/pit';
import relics from '../art/relics.webp';
import panels from '../art/panels.webp';
import frames from '../art/frames.webp';
import workshop from '../art/workshop.webp';
import combat from '../art/combat.webp';
import bursts from '../art/bursts.webp';
import scenery from '../art/scenery.webp';
import water from '../art/eau.webp';
import map from '../art/carte.webp';

/** Waits for the fonts, rasterizes the sprites, then opens the hub. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.image('endings', endings);
    this.load.image('creatures', creatures);
    this.load.image('locals', monsters);
    this.load.image('bg', workshop);
    this.load.spritesheet('relics', relics, { frameWidth:160, frameHeight:160 });
    this.load.spritesheet('panels', panels, { frameWidth:640, frameHeight:144 });
    this.load.spritesheet('frames', frames, { frameWidth:160, frameHeight:160 });
    this.load.spritesheet('combat', combat, { frameWidth:128, frameHeight:128 });
    this.load.spritesheet('bursts', bursts, { frameWidth:192, frameHeight:192 });
    this.load.spritesheet('scenery', scenery, { frameWidth:256, frameHeight:256 });
    this.load.image('water', water);
    this.load.image('map', map);
    this.load.spritesheet('gifts', gifts, { frameWidth:192, frameHeight:192 });
  }

  create(): void {
    document.getElementById('boot')?.remove();
    this.cameras.main.setBackgroundColor(C.bg);
    const label = this.add
      .text(W / 2, H / 2, 'Mèche', { fontFamily: FONT.title, fontSize: '96px', color: CSS.wax })
      .setOrigin(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: label, alpha: 1, duration: 400 });
    void this.load_().then(() => this.scene.start('Hub')).catch((error) => {
      console.error(error);
      this.tweens.killTweensOf(label);
      label.setAlpha(1).setFontSize(38).setAlign('center')
        .setText('Chargement interrompu\nToucher pour réessayer');
      this.input.once('pointerdown', () => location.reload());
    });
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
    waterFrames(this.textures.get('water'));
    makeBaseTextures(this);
    await loadSprites(this);
    const atlas = this.textures.get('relics');
    ['sk-phenix', 'sk-aurore', 'it-astre', 'it-nuit', 'it-orbite', 'it-mira', 'hard-mode', 'key-talent'].forEach((key, index) => {
      const frame = atlas.get(8 + index);
      const icon = this.textures.createCanvas(key, 72, 72)!;
      icon.context.drawImage(atlas.getSourceImage() as HTMLImageElement, frame.cutX, frame.cutY, 160, 160, 0, 0, 72, 72);
      icon.refresh();
    });
    const bolt = this.textures.createCanvas('sk-foudre',72,72)!;
    bolt.context.drawImage(this.textures.get('gifts').getSourceImage() as HTMLImageElement,192,192,192,192,0,0,72,72);
    bolt.refresh();
    const poison = this.textures.createCanvas('sk-poison',72,72)!;
    poison.context.drawImage(this.textures.get('gifts').getSourceImage() as HTMLImageElement,384,576,192,192,0,0,72,72);
    poison.refresh();
    const source = this.textures.get('locals').getSourceImage() as HTMLImageElement;
    ['rat','moine','gargouille','spores','statue','vitrail'].forEach((key,i) => {
      for (const size of [i === 0 ? 66 : 88, 256]) {
        const t = this.textures.createCanvas(size === 256 ? 'portrait-'+key : key, size, size)!;
        t.context.imageSmoothingQuality = 'high';
        t.context.drawImage(source, i%3*256, Math.floor(i/3)*256, 256,256,0,0,size,size);
        t.refresh();
      }
    });
    const beasts = this.textures.get('creatures').getSourceImage() as HTMLImageElement;
    ['sphinx','defense','ronce','diablotin','mortier','basalte'].forEach((key,i) => {
      for (const size of [[78,150,210][i%3], 256]) {
        const t = this.textures.createCanvas(size === 256 ? 'portrait-'+key : key, size, size)!;
        t.context.imageSmoothingQuality = 'high';
        t.context.drawImage(beasts, i%3*320, Math.floor(i/3)*320, 320,320,0,0,size,size);
        t.refresh();
      }
    });
    if (PAINTED) {
      const { paint } = await import('../art/painted');
      await paint(this);
    }
    if (ART_PREVIEW) {
      save.unlocked = CHAPTERS.length;
      for (const enemy of Object.values(ENEMIES)) save.seen[enemy.id] = true;
    }
  }
}
