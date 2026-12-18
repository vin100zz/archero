import Phaser from 'phaser';
import { AX0, AX1, AY0, AY1, H, W } from '../config';
const artwork = import.meta.glob<string>('./painted/**/*.webp', { eager: true, import: 'default' });

const icons = [
  'double', 'gerbe', 'laterale', 'arriere', 'salve', 'perce',
  'rebond', 'murs', 'braise', 'froid', 'luciole', 'halo',
  'souffle', 'puissance', 'oeil', 'pas', 'lanterne', 'meche',
  'seconde', 'cloche', 'avidite', 'aimant', 'esquive', 'bouillon',
].map(key => 'sk-' + key).concat(['nav-lantern', 'nav-star', 'nav-flame', 'nav-book', 'nav-gear', 'shard']);

// Keep the native texture dimensions for gameplay and larger portraits for the bestiary.
function sheet(scene: Phaser.Scene, img: HTMLImageElement, keys: string[], cols: number, portraits = false, offset = 0) {
  const size = img.width / cols;
  keys.forEach((key, index) => {
    if (!key) return;
    const x = ((index + offset) % cols) * size;
    const y = Math.floor((index + offset) / cols) * size;
    const draw = (t: Phaser.Textures.CanvasTexture) => {
      const g = t.context;
      const side = Math.min(t.width, t.height);
      g.clearRect(0, 0, t.width, t.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, x, y, size, size, (t.width - side) / 2, (t.height - side) / 2, side, side);
      t.refresh();
    };
    if (key.startsWith('action-')) {
      const base = scene.textures.getFrame(key.slice(7));
      draw(scene.textures.createCanvas(key, base.width, base.height)!);
    } else draw(scene.textures.get(key) as Phaser.Textures.CanvasTexture);
    if (portraits) draw(scene.textures.createCanvas('portrait-' + key, 256, 256)!);
  });
}

async function image(path: string) {
  const img = new Image();
  img.src = artwork['./painted/' + path + '.webp'];
  await img.decode();
  return img;
}

/** Keep artwork aligned with the existing collision grid. */
export async function paint(scene: Phaser.Scene) {
  const [runner, creatures, actions, attacks] = await Promise.all([
    image('finition/course-jeu'), image('finition/vol-rebond-jeu'),
    image('combats/actions'), image('combats/ennemis'),
  ]);
  sheet(scene, attacks, ['fumerolle','belier','scindeur','portecloche'].map(k => 'action-' + k), 2);
  sheet(scene, actions, ['fumerolle-xl','belier-xl','mouchard-xl','fondue','lustre','eteignoir'].map(k => 'action-' + k), 3);
  scene.textures.addSpriteSheet('run-cycle', runner, { frameWidth: 96, frameHeight: 96 });
  scene.textures.addSpriteSheet('soot-cycle', creatures, { frameWidth: 72, frameHeight: 72 });
  const [atlas, covers, enemies, bosses, glyphs, gear, props] = await Promise.all([
    image('univers/arenes'), image('univers/chapitres'),
    image('bestiaire-peint/ennemis'), image('bestiaire-peint/boss'), image('bestiaire-peint/icones'),
    image('bestiaire-peint/equipement'), image('univers/obstacles'),
  ]);
  sheet(scene, gear, [
    'it-lanterne-cuivre', 'it-lanterne-tempete', 'it-lanterne-eglise', 'coin',
    'it-manteau-laine', 'it-manteau-cuir', 'it-cape-suie', 'heart',
    'it-anneau-rubis', 'it-anneau-ambre', 'it-anneau-jade', 'wax',
    'it-luciole', 'it-phalene', '', 'hero-out',
  ], 4);
  sheet(scene, gear, ['hero-out-big'], 4, false, 15);
  sheet(scene, enemies, ['fumerolle', 'mouchard', 'scindeur', 'portecloche'], 2, true);
  sheet(scene, bosses, ['fumerolle-xl', 'belier-xl', 'mouchard-xl', 'fondue', 'lustre', 'eteignoir'], 3, true);
  sheet(scene, glyphs, icons, 6);
  const [groveAndForge, newCovers] = await Promise.all([image('univers/arenes-suite'), image('univers/chapitres-suite')]);
  // Fade the lower edge into the action bar, leaving text and controls live.
  [2, 593, 1185, 0, 887].forEach((left, i) => {
    const t = scene.textures.createCanvas('cover-' + (i + 1), W, 700)!;
    const g = t.context;
    if (i >= 3) g.drawImage(newCovers, left, 0, 887, 887, 0, 0, W, 700);
    else g.drawImage(covers, left, 1, 586, 885, 0, 0, W, 700);
    const fade = g.createLinearGradient(0, 0, 0, 700);
    fade.addColorStop(0, 'rgba(21,19,40,.82)');
    fade.addColorStop(0.27, 'rgba(21,19,40,0)');
    fade.addColorStop(0.80, 'rgba(21,19,40,0)');
    fade.addColorStop(0.94, 'rgba(21,19,40,.30)');
    fade.addColorStop(1, '#151328');
    g.fillStyle = fade;
    g.fillRect(0, 0, W, 700);
    t.refresh();
  });
  const keys = ['hero', 'goutte', 'belier', 'altar', 'merchant'];
  const images = await Promise.all(keys.map((key, i) => image((i < 3 ? 'sprites-peints/' : 'arenes-peintes/') + key)));
  for (const key of ['goutte', 'belier']) scene.textures.addImage('portrait-' + key, images[keys.indexOf(key)]);
  for (const key of [...keys, 'hero-big']) {
    const img = images[keys.indexOf(key === 'hero-big' ? 'hero' : key)];
    const t = scene.textures.get(key) as Phaser.Textures.CanvasTexture;
    const g = t.context;
    const k = Math.min(t.width / img.width, t.height / img.height);
    g.clearRect(0, 0, t.width, t.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (t.width - img.width * k) / 2, t.height - img.height * k, img.width * k, img.height * k);
    t.refresh();
  }
  // Two obstacle silhouettes for each chapter. Both occupy one collision tile.
  const tile = props.width / 3;
  for (let i = 0; i < 6; i++) {
    const height = [60, 52, 52, 55, 83, 54][i];
    const t = scene.textures.createCanvas((i < 3 ? 'crate-' : 'pillar-') + (i % 3 + 1), 50, height)!;
    t.context.imageSmoothingQuality = 'high';
    t.context.drawImage(props, i % 3 * tile, Math.floor(i / 3) * tile, tile, tile, 25 - height / 2, 0, height, height);
    t.refresh();
  }
  // Map the inner edges of the illustrated walls to the collision grid.
  const slices = [[0, 591, 44, 158, 852], [591, 591, 52, 164, 852], [1182, 592, 40, 164, 852],
    [0, 724, 44, 192, 1030], [724, 724, 44, 192, 1030]];
  slices.forEach(([left, width, margin, top, bottom], i) => {
    const t = scene.textures.createCanvas('floor-' + (i + 1), W, H)!;
    const g = t.context;
    const source = i >= 3 ? groveAndForge : atlas;
    const sx = [0, margin, width - margin, width], dx = [0, AX0, AX1, W];
    const sy = [0, top, bottom, source.height], dy = [104, AY0, AY1, H];
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) {
      g.drawImage(source, left + sx[x], sy[y], sx[x+1] - sx[x], sy[y+1] - sy[y],
        dx[x], dy[y], dx[x+1] - dx[x], dy[y+1] - dy[y]);
    }
    t.refresh();
  });
}
