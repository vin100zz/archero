import Phaser from 'phaser';
import { itemByUid, save } from '../state/save';
import { ITEMS } from '../data/items';

// Bake the equipped pieces once per loadout, including all eight running poses.
export function outfit(scene: Phaser.Scene) {
  const item = (slot: 'armor' | 'weapon' | 'ring') => itemByUid(save.equipped[slot])?.base;
  const armor = item('armor'), weapon = item('weapon'), ring = item('ring');
  const key = ['outfit', armor, weapon, ring].join('/');
  const color = weapon === 'astre' ? 0xdf91ff : weapon === 'lanterne-tempete' ? 0x66edff : weapon === 'lanterne-eglise' ? 0xffc1ef : 0xffb238;
  if (!scene.textures.exists(key)) {
    const sheet = scene.textures.createCanvas(key, 96 * 9, 96)!;
    const g = sheet.context;
    for (let i = 0; i < 9; i++) {
      const pose = i === 8 ? scene.textures.getFrame('hero') : scene.textures.getFrame('run-cycle', i);
      g.drawImage(pose.source.image as CanvasImageSource, pose.cutX, pose.cutY, pose.cutWidth, pose.cutHeight, i*96, 0, 96, 96);
      sheet.add(i, 0, i*96, 0, 96, 96);
    }
    // Preserve the ink and highlights while changing the plum cloth.
    if (armor && armor !== 'manteau-laine') {
      const pixels = g.getImageData(0, 0, sheet.width, sheet.height);
      const d = pixels.data;
      for (let i = 4*sheet.width*36; i < d.length; i+=4) {
        const [r,green,b] = [d[i],d[i+1],d[i+2]];
        if (b <= green+9 || b < .62*r || r < 32) continue;
        const shade = (r+b)/2;
        const leather = armor === 'manteau-cuir';
        d[i] = shade*(armor === 'nuit' ? 1.2 : leather ? 1.45 : .48);
        d[i+1] = shade*(leather ? .85 : .8);
        d[i+2] = shade*(leather ? .38 : 1.25);
      }
      g.putImageData(pixels, 0, 0);
    }
    for (let i=0; i<9; i++) {
      if (weapon && weapon !== 'lanterne-cuivre') {
        const lamp = scene.textures.get(ITEMS[weapon].icon).getSourceImage() as CanvasImageSource;
        g.clearRect(i*96+76, 19, 20, 40);
        g.drawImage(lamp, i*96+71, 20, 25, 38);
      }
      if (ring) {
        const gem = scene.textures.get(ITEMS[ring].icon).getSourceImage() as CanvasImageSource;
        g.drawImage(gem, i*96+65, 43, 11, 11);
      }
    }
    sheet.refresh();
  }
  return {key, color};
}
