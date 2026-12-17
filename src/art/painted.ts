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
function sheet(scene: Phaser.Scene, img: HTMLImageElement, keys: string[], xs: number[], ys: number[], portraits = false) {
  const cols = xs.length - 1;
  keys.forEach((key, index) => {
    if (!key) return;
    const col = index % cols, row = Math.floor(index / cols);
    const x = xs[col], y = ys[row], w = xs[col + 1] - x, h = ys[row + 1] - y;
    const draw = (t: Phaser.Textures.CanvasTexture) => {
      const g = t.context;
      const k = Math.min(t.width / w, t.height / h);
      g.clearRect(0, 0, t.width, t.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, x, y, w, h, (t.width - w * k) / 2, (t.height - h * k) / 2, w * k, h * k);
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
  const [runner, creatures, brass, actions, attacks] = await Promise.all([
    image('finition/course-jeu'), image('finition/vol-rebond-jeu'), image('finition/cadres'),
    image('combats/actions'), image('combats/ennemis'),
  ]);
  sheet(scene, attacks, ['fumerolle','belier','scindeur','portecloche'].map(k => 'action-' + k),
    [0,627,1254], [0,627,1254]);
  sheet(scene, actions, ['fumerolle-xl','belier-xl','mouchard-xl','fondue','lustre','eteignoir'].map(k => 'action-' + k),
    [0,256,512,768], [0,256,512]);
  scene.textures.addSpriteSheet('run-cycle', runner, { frameWidth: 96, frameHeight: 96 });
  scene.textures.addSpriteSheet('soot-cycle', creatures, { frameWidth: 72, frameHeight: 72 });
  const frames = scene.textures.addImage('brass', brass)!;
  frames.add('gold', 0, 42, 75, 1170, 232);
  frames.add('plum', 0, 42, 380, 1170, 228);
  frames.add('card', 0, 42, 675, 1170, 246);
  frames.add('meter', 0, 27, 998, 1200, 183);
  // Keep the bevels and diamonds round on short shop and talent buttons.
  const compact = scene.textures.createCanvas('gold-compact', 510, 232)!;
  for (const [source, width, dest, destWidth] of [[42, 100, 0, 100], [142, 970, 100, 310], [1112, 100, 410, 100]]) {
    compact.context.drawImage(brass, source, 75, width, 232, dest, 0, destWidth, 232);
  }
  compact.refresh();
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
  ], [0, 311, 627, 939, 1254], [0, 320, 627, 921, 1254]);
  sheet(scene, gear, ['hero-out-big'], [939, 1254], [921, 1254]);
  sheet(scene, enemies, ['fumerolle', 'mouchard', 'scindeur', 'portecloche'], [0, 625, 1254], [0, 633, 1254], true);
  sheet(scene, bosses, ['fumerolle-xl', 'belier-xl', 'mouchard-xl', 'fondue', 'lustre', 'eteignoir'],
    [0, 512, 1024, 1536], [0, 512, 1024], true);
  sheet(scene, glyphs, icons, [30, 252, 463, 672, 904, 1123, 1343], [48, 257, 478, 690, 904, 1120]);
  // Fade the lower edge into the action bar, leaving text and controls live.
  [2, 593, 1185].forEach((left, i) => {
    const t = scene.textures.createCanvas('cover-' + (i + 1), W, 860)!;
    const g = t.context;
    g.drawImage(covers, left, 1, 586, 885, 0, 0, W, 860);
    const fade = g.createLinearGradient(0, 0, 0, 860);
    fade.addColorStop(0.65, 'rgba(18,12,21,0)');
    fade.addColorStop(0.83, 'rgba(18,12,21,.58)');
    fade.addColorStop(1, '#120c15');
    g.fillStyle = fade;
    g.fillRect(0, 0, W, 860);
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
  const crops = [[105, 57, 316, 390], [594, 17, 342, 425], [1098, 24, 367, 418],
    [74, 525, 378, 457], [644, 475, 246, 517], [1063, 514, 444, 456]];
  crops.forEach(([x, y, w, h], i) => {
    const height = Math.min(88, Math.round(50 * h / w));
    const t = scene.textures.createCanvas((i < 3 ? 'crate-' : 'pillar-') + (i % 3 + 1), 50, height)!;
    t.context.imageSmoothingQuality = 'high';
    t.context.drawImage(props, x, y, w, h, 0, 0, 50, height);
    t.refresh();
  });
  // Map the walkable portion to the physics bounds. In the tower the sky lies
  // beyond the railing, so its horizontal margins differ from the other maps.
  const slices = [[0, 591, 53, 160, 842], [591, 591, 49, 158, 840], [1182, 592, 82, 160, 842]];
  slices.forEach(([left, width, margin, top, bottom], i) => {
    const t = scene.textures.createCanvas('floor-' + (i + 1), W, H)!;
    const g = t.context;
    const sx = [0, margin, width - margin, width], dx = [0, AX0, AX1, W];
    const sy = [0, top, bottom, atlas.height], dy = [104, AY0, AY1, H];
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) {
      g.drawImage(atlas, left + sx[x], sy[y], sx[x+1] - sx[x], sy[y+1] - sy[y],
        dx[x], dy[y], dx[x+1] - dx[x], dy[y+1] - dy[y]);
    }
    t.refresh();
  });
}
