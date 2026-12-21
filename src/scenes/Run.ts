import { pits } from '../art/pit';
import Phaser from 'phaser';
import { AX0, AX1, AY0, AY1, C, CSS, DEPTH, DOOR_W, DOOR_X0, H, IN_COLS, IN_ROWS, PAINTED, TILE, TOP, W } from '../config';
import { makeFloor, SCONCES } from '../art/textures';
import { atmosphere } from '../art/atmosphere';
import { ROOM_LABEL, roomKind, type RoomKind } from '../data/chapters';
import { ENEMIES } from '../data/enemies';
import { ITEMS, randomItemBase, rollRarity } from '../data/items';
import { BOSS_ROOM, COMBAT_ROOMS, SPECIAL_ROOM, type Cell } from '../data/rooms';
import { comboFrame, completes, takeSkill, rollSkills } from '../data/skills';
import { playMusic } from '../audio/music';
import { sfx, unlockAudio, vibrate } from '../audio/sfx';
import { EnemyShot, HeroShot, Pool, type EnemyShotOpts, type Solid } from '../game/bullets';
import { Enemy, type SpawnOpts } from '../game/Enemy';
import { Fx } from '../game/fx';
import { Hero } from '../game/Hero';
import { Terrain } from '../game/Terrain';
import { Joystick } from '../game/joystick';
import { Pickup, type PickupKind } from '../game/pickups';
import { RunState, session } from '../game/run';
import { persist, save } from '../state/save';
import { txt } from '../ui/widgets';

interface Puddle {
  x: number;
  y: number;
  r: number;
  life: number;
  img: Phaser.GameObjects.Image;
}

interface Prop {
  kind: 'altar' | 'merchant' | 'treasure' | 'secret' | 'key';
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  used: boolean;
  armed: boolean; // must step away before it can trigger again
}

const cellX = (c: number) => AX0 + c * TILE + TILE / 2;
const cellY = (r: number) => AY0 + r * TILE + TILE / 2;

export class RunScene extends Phaser.Scene {
  run!: RunState;
  hero!: Hero;
  fx!: Fx;
  joy!: Joystick;
  enemies: Enemy[] = [];
  heroShots!: Pool<HeroShot>;
  enemyShots!: Pool<EnemyShot>;
  groundGroup!: Phaser.Physics.Arcade.Group;
  airGroup!: Phaser.Physics.Arcade.Group;
  private walls!: Phaser.Physics.Arcade.StaticGroup;
  private blockers!: Phaser.Physics.Arcade.StaticGroup; // crates, pillars, pits
  private door!: Phaser.GameObjects.Zone;
  private portal!: Phaser.GameObjects.Image;
  private doorGfx!: Phaser.GameObjects.Graphics;
  private doorGlow!: Phaser.GameObjects.Image;
  private doorArrow!: Phaser.GameObjects.Text;
  solids: Solid[] = [];
  private roomObjects: Phaser.GameObjects.GameObject[] = [];
  private puddles: Puddle[] = [];
  private nextImpact = 0;
  private pickups: Pickup[] = [];
  private prop: Prop | null = null;
  private light!: Phaser.GameObjects.Image;
  lightMul = 1;
  kind: RoomKind = 'combat';
  doorOpen = false;
  cleared = false;
  private transitioning = false;
  private roomT = 0;
  private terrain?: Terrain;
  private layouts: Cell[][][] = [];
  private fireflies: Phaser.GameObjects.Image[] = [];
  private fireflyHit = new Map<Enemy, number>();
  private haloImg!: Phaser.GameObjects.Image;
  private haloT = 0;
  private pet: Phaser.GameObjects.Image | null = null;
  private petCd = 1;
  private targetCache: { t: number; e: Enemy | null } = { t: -1, e: null };
  /** Sum of max HP of the boss-ranked enemies in this room, for the HUD bar. */
  bossTotal = 0;
  bossName = '';
  private ending = false;
  /** Incremented on every room change: delayed callbacks from an old room check it. */
  private roomSeq = 0;

  constructor() {
    super('Run');
  }

  private restored: ReturnType<typeof RunState.restore> = null;

  init(data: { chapter?: number; hard?: boolean; resume?: boolean }): void {
    this.restored = data.resume ? RunState.restore(save.checkpoint) : null;
    this.run = this.restored?.run ?? new RunState(data.chapter ?? save.chapter, data.hard);
    session.run = this.run;
    this.enemies = [];
    this.solids = [];
    this.roomObjects = [];
    this.puddles = [];
    this.pickups = [];
    this.prop = null;
    this.fireflies = [];
    this.fireflyHit.clear();
    this.pet = null;
    this.lightMul = 1;
    this.transitioning = false;
    this.ending = false;
    this.layouts = [];
  }

  create(): void {
    unlockAudio();
    const ch = this.run.chapter;
    this.cameras.main.setBackgroundColor(C.bg);
    this.add.image(0, 0, makeFloor(this, ch)).setOrigin(0).setDepth(DEPTH.floor);

    // Wall sconces
    if (PAINTED) {
      if (save.opts.light && !save.opts.reduced) atmosphere(this, ch.id);
    }
    else for (const x of SCONCES) this.addCandleLight(x, AY0 - 30, 0.55);

    this.physics.world.setBounds(0, TOP, W, H - TOP);
    this.walls = this.physics.add.staticGroup();
    const wall = (x: number, y: number, w: number, h: number) => {
      const z = this.add.zone(x + w / 2, y + h / 2, w, h);
      this.physics.add.existing(z, true);
      this.walls.add(z);
      return z;
    };
    wall(0, TOP - 60, W, 60 + 4); // above the doorway
    wall(0, TOP, DOOR_X0, TILE);
    wall(DOOR_X0 + DOOR_W, TOP, W - DOOR_X0 - DOOR_W, TILE);
    wall(0, TOP, AX0, H - TOP);
    wall(AX1, TOP, W - AX1, H - TOP);
    wall(0, AY1, W, H - AY1);
    this.door = wall(DOOR_X0, TOP, DOOR_W, TILE);
    this.blockers = this.physics.add.staticGroup();

    this.portal = this.add.image(W / 2, AY0, 'scenery', 0).setOrigin(.5, 1).setDepth(DEPTH.decal + 1).setVisible(false);
    this.doorGfx = this.add.graphics().setDepth(DEPTH.decal + 1);
    this.doorGlow = this.add
      .image(W / 2, AY0 - 6, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(C.flameHi)
      .setScale(2.2, 1.2)
      .setAlpha(0)
      .setDepth(DEPTH.glow);
    this.doorArrow = txt(this, W / 2, AY0 + 34, '▲', 34, { color: CSS.flameHi }).setDepth(DEPTH.text).setAlpha(0);

    this.groundGroup = this.physics.add.group();
    this.airGroup = this.physics.add.group();

    this.fx = new Fx(this);
    this.heroShots = new Pool(() => new HeroShot(this, 0));
    this.enemyShots = new Pool(() => new EnemyShot(this, 1));
    this.hero = new Hero(this, W / 2, AY1 - 70);
    this.hero.shieldCd = this.restored?.shieldCd ?? 0;
    this.joy = new Joystick(this);

    this.physics.add.collider(this.hero.zone, this.walls);
    this.physics.add.collider(this.hero.zone, this.blockers);
    this.physics.add.collider(this.groundGroup, this.walls);
    this.physics.add.collider(this.groundGroup, this.blockers);
    this.physics.add.collider(this.groundGroup, this.groundGroup);
    this.physics.add.collider(this.airGroup, this.walls);

    this.light = this.add.image(W / 2, H / 2, 'vignette').setDepth(DEPTH.light).setScale(10);
    this.light.setVisible(save.opts.light);
    if (PAINTED) this.light.setAlpha([0.19, 0.16, 0.16, 0.16, 0.16][ch.id - 1]);
    this.haloImg = this.add
      .image(0, 0, 'combat', 3)
      .setAlpha(0)
      .setDepth(DEPTH.decal + 1);

    this.scene.launch('Hud');
    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.joy.release();
      this.refreshCompanions();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.autoPause, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.autoPause, this);

    this.setupDebugKeys();
    this.startRoom(this.restored?.secret);
    this.cameras.main.fadeIn(300, 18, 12, 21);

    if (this.restored && this.run.pendingLevels > 0) {
      this.time.delayedCall(300, () => this.openLevelUp());
    } else if (this.run.room === 1 && (save.talents.depart ?? 0) > 0) {
      this.time.delayedCall(500, () => this.openLevelUp('Bon départ'));
    }
  }

  /* ================= rooms ================= */

  private keyCell?: { x: number; y: number };
  private countdown?: Phaser.GameObjects.Text;
  private nextWave = 0;

  private startRoom(secret = false): void {
    this.clearRoom();
    this.roomSeq++;
    const seq = this.roomSeq;
    const run = this.run;
    save.checkpoint = run.checkpoint(secret, this.hero.shieldCd);
    persist();
    this.kind = secret ? 'secret' : roomKind(run.room);
    this.cleared = false;
    this.roomT = 0;
    this.bossTotal = 0;
    this.bossName = '';
    this.lightMul = 1;

    let layout: Cell[][];
    if (this.kind === 'combat') {
      if (!this.layouts.length) this.layouts = Phaser.Utils.Array.Shuffle([...COMBAT_ROOMS]);
      layout = this.layouts.pop()!;
      if (Math.random() < 0.5) layout = layout.map((row) => [...row].reverse());
    } else if (this.kind === 'mini' || this.kind === 'boss' || this.kind === 'survival') layout = BOSS_ROOM;
    else layout = SPECIAL_ROOM;
    this.buildLayout(layout);
    if (run.room === 7) this.keyCell = this.freeCells(layout, [1, 6]).find(p => Math.abs(p.x - 360) > 160);
    if (this.kind === 'combat' || this.kind === 'mini' || this.kind === 'boss') {
      this.terrain = new Terrain(this, layout);
    }

    this.hero.placeAt(W / 2, AY1 - 70);
    this.hero.facing = 1;
    this.setDoor(false);

    const ch = run.chapter;
    if (this.kind === 'combat') {
      this.spawnWave(layout);
      const hints = ['Les flaques turquoise ralentissent', 'Le cercle doré réduit les dégâts de moitié', 'Les flèches annoncent le vent', 'Sors des racines avant leur fermeture', 'Quitte les bandes de lave'];
      this.banner(`Salle ${run.room}`, run.room === 1 ? hints[ch.id - 1] : ch.name);
      playMusic(PAINTED ? (['cellar', 'chapel', 'tower', 'cellar', 'tower'] as const)[ch.id - 1] : 'run');
    } else if (this.kind === 'survival') {
      this.nextWave = 5;
      this.spawnWave(layout);
      this.banner('Survie', 'Tiens 25 secondes');
      const clock = this.add.image(302, AY0 + 34, 'relics', 7).setDisplaySize(48, 48).setDepth(DEPTH.text);
      this.countdown = txt(this, 376, AY0 + 34, '25 s', 32).setDepth(DEPTH.text);
      this.roomObjects.push(clock, this.countdown);
    } else if (this.kind === 'mini') {
      this.time.delayedCall(500, () => seq === this.roomSeq && this.spawnBoss(ch.mini, W / 2, AY0 + 4 * TILE));
      this.banner('Mini-boss', ENEMIES[ch.mini].name);
      playMusic('boss');
    } else if (this.kind === 'boss') {
      this.time.delayedCall(900, () => seq === this.roomSeq && this.spawnBoss(ch.boss, W / 2, AY0 + 5 * TILE));
      this.bossEntrance(ch.boss);
      sfx.boss();
      playMusic('boss');
    } else {
      const key = this.kind;
      const x = W / 2;
      const y = AY0 + 8 * TILE;
      const sprite = (key === 'merchant' ? this.add.image(x, y, key)
        : this.add.image(x, y, 'relics', key === 'altar' ? 6 : 5).setDisplaySize(152, 152)).setOrigin(0.5, 0.9).setDepth(DEPTH.world + y);
      const glow = this.add
        .image(x, y - 60, 'glow')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(this.kind === 'altar' ? C.flame : C.coin)
        .setScale(2)
        .setAlpha(0.5)
        .setDepth(DEPTH.glow);
      this.tweens.add({ targets: glow, alpha: 0.3, scale: 1.8, yoyo: true, repeat: -1, duration: 900 });
      this.roomObjects.push(sprite, glow);
      this.prop = { kind: key, x, y, sprite, used: false, armed: true };
      this.cleared = true;
      this.setDoor(true, true);
      this.banner(ROOM_LABEL[this.kind], key === 'altar' ? 'Approche-toi de l’autel' : key === 'merchant' ? 'Le marchand ambulant' : 'Approche-toi du coffre');
      playMusic('hub');
    }
    this.refreshCompanions();
  }

  private clearRoom(): void {
    this.terrain?.destroy();
    this.terrain = undefined;
    for (const e of this.enemies) if (e.alive) e.destroy();
    this.enemies = [];
    this.heroShots?.clear();
    this.enemyShots?.clear();
    for (const p of this.pickups) p.destroy();
    this.pickups = [];
    for (const p of this.puddles) p.img.destroy();
    this.puddles = [];
    for (const o of this.roomObjects) o.destroy();
    this.roomObjects = [];
    this.blockers?.clear(true, true);
    this.solids = [];
    this.prop = null;
    this.fireflyHit.clear();
  }

  private buildLayout(layout: Cell[][]): void {
    this.roomObjects.push(...pits(this, layout));
    for (let r = 0; r < IN_ROWS; r++) {
      for (let c = 0; c < IN_COLS; c++) {
        const cell = layout[r][c];
        if (cell === '.') continue;
        const x0 = AX0 + c * TILE;
        const y0 = AY0 + r * TILE;
        const z = this.add.zone(x0 + TILE / 2, y0 + TILE / 2, TILE, TILE);
        this.physics.add.existing(z, true);
        this.blockers.add(z);
        if (cell === 'O') continue;
        const solid: Solid = { x: x0 + 3, y: y0 + 3, w: TILE - 6, h: TILE - 6 };
        this.solids.push(solid);
        const prop = cell === 'X' ? 'crate' : 'pillar';
        const chapter = [1,2,3,1,3][this.run.chapter.id-1];
        const key = cell === 'X' && chapter === 2 ? 'vitrail' : PAINTED ? prop + '-' + chapter : prop;
        let shade: Phaser.GameObjects.Image | undefined;
        if (PAINTED) {
          shade = this.add.image(x0 + TILE / 2, y0 + TILE - 3, 'shadow').setDepth(DEPTH.decal);
          this.roomObjects.push(shade);
        }
        const img = this.add.image(x0 + TILE / 2, y0 + TILE, key).setOrigin(0.5, 1).setDepth(DEPTH.world + y0 + TILE - 2);
        this.roomObjects.push(img);
        if (cell === 'X') {
          const x = x0+TILE/2, y = y0+TILE/2;
          if (chapter === 3) {
            img.setOrigin(.5).setY(y);
            const spin = this.tweens.add({targets:img, angle:360, duration:2800, repeat:-1});
            img.once('destroy', () => spin.stop());
          }
          let hp = chapter === 3 ? 3 : 2;
          solid.hit = () => {
            if (--hp > 0) { img.setTint(0xff9372); return; }
            this.solids = this.solids.filter(s => s !== solid);
            this.run.report.broken++;
            z.destroy();
            this.fx.shatter(x,y,img,false,chapter);
            img.destroy();
            shade?.destroy();
            if (chapter === 1) {
              this.fx.ring(x,y,145,C.ember);
              sfx.boom();
              for (const e of [...this.enemies]) if (e.alive && e.ready && Math.hypot(e.x-x,e.y-y)<145)
                e.hurt(this.run.stats.atk*3, {burn:1});
            } else if (chapter === 2) {
              this.fx.burst(x,y,18,C.flameHi);
              this.drop('heart', x,y,.08);
            } else this.drop('coin',x,y,3);
          };
        }
        if (cell === 'C' && (!PAINTED || (save.opts.light && chapter !== 3))) {
          const offset = PAINTED ? (chapter === 1 ? 46 : 74) : 80;
          this.addCandleLight(x0 + TILE / 2, y0 + TILE - offset, PAINTED ? 0.85 : 0.45, true);
        }
      }
    }
  }

  private addCandleLight(x: number, y: number, scale: number, roomBound = false): void {
    const g = this.add
      .image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(PAINTED && this.run.chapter.id === 1 ? 0x43fada : C.flame)
      .setScale(scale)
      .setAlpha(0.6)
      .setDepth(DEPTH.glow);
    this.tweens.add({
      targets: g,
      alpha: 0.42,
      scale: scale * 0.9,
      duration: Phaser.Math.Between(140, 260),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    if (roomBound) {
      this.roomObjects.push(g);
      g.once('destroy', () => this.tweens.killTweensOf(g));
    }
  }

  private freeCells(layout: Cell[][], rows: [number, number]): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    for (let r = rows[0]; r <= rows[1]; r++) {
      for (let c = 0; c < IN_COLS; c++) {
        if (layout[r][c] !== '.') continue;
        // Keep ground spawns away from the adjacent edges of obstacles.
        if (layout[r].slice(Math.max(0, c - 1), c + 2).some(cell => cell !== '.') ||
            layout[r - 1]?.[c] !== '.' || layout[r + 1]?.[c] !== '.') continue;
        out.push({ x: cellX(c), y: cellY(r) });
      }
    }
    return Phaser.Utils.Array.Shuffle(out);
  }

  private spawnWave(layout: Cell[][]): void {
    const run = this.run;
    const ch = run.chapter;
    // Introduce the chapter before increasing simultaneous threats.
    const count = Math.min(9, 3 + Math.floor(run.room / 3) + Math.min(ch.id - 1, Math.floor(run.room / 4)));
    const pool = ch.enemies;
    let turrets = 0;
    const picks: string[] = [];
    while (picks.length < count) {
      let id = pool[Math.floor(Math.random() * pool.length)];
      if (ENEMIES[id].behavior === 'turret') {
        if (turrets >= 2) continue;
        turrets++;
      }
      // early rooms: gentler mix
      if (run.room <= 2 && ch.id === 1 && picks.length === 0) id = 'goutte';
      if (picks.length === 1) id = ch.id >= 4 ? pool[0] : ch.id === 1 ? 'rat' : ch.id === 3 ? 'gargouille' : run.room%2 ? 'moine' : 'statue';
      picks.push(id);
    }
    const seq = this.roomSeq;
    const cells = this.freeCells(layout, [1, 12]);
    const used: { x: number; y: number }[] = [];
    for (const id of picks) {
      const cell = cells.find(
        (p) => Math.hypot(p.x - this.hero.x, p.y - this.hero.y) > 380 && used.every((u) => Math.hypot(u.x - p.x, u.y - p.y) > 90),
      );
      if (!cell) continue;
      used.push(cell);
      this.time.delayedCall(250 + used.length * 90, () => seq === this.roomSeq && this.spawnEnemy(id, cell.x, cell.y));
    }
  }

  private bossEntrance(id:string) {
    const def = ENEMIES[id];
    const layer = this.add.container(0,630).setDepth(DEPTH.ui);
    const band = this.add.image(W/2,0,'panels',3).setDisplaySize(790,220);
    const portrait = this.add.image(-120,0, PAINTED ? 'portrait-'+def.tex : def.tex).setDisplaySize(232,232);
    const name = txt(this,425,8,def.name,52,{font:'title',color:CSS.flameHi});
    name.setScale(Math.min(1, 352 / name.width));
    layer.add([band,portrait,name,txt(this,425,-46,'BOSS DU CHAPITRE',22,{color:CSS.wax})]);
    if (!save.opts.reduced) {
      band.setScale(.04, band.scaleY);
      this.tweens.add({ targets: band, scaleX: 790 / band.width, duration: 300, ease: 'Back.Out' });
      name.setAlpha(0);
      this.tweens.add({ targets: name, alpha: 1, delay: 220, duration: 190 });
    }
    this.tweens.add({targets:portrait,x:133,duration:360,ease:'Cubic.Out'});
    this.tweens.add({targets:layer,delay:1170,y:560,alpha:0,duration:300,onComplete:()=>layer.destroy()});
    this.roomObjects.push(layer);
  }

  private spawnBoss(id: string, x: number, y: number): void {
    const e = this.spawnEnemy(id, x, y);
    this.bossTotal = e.maxHp;
    this.bossName = e.def.name;
    this.fx.shake(0.01, 400);
    this.fx.ring(x, y, 260, C.soot, 700, 10);
  }

  spawnEnemy(id: string, x: number, y: number, o: SpawnOpts = {}): Enemy {
    const def = ENEMIES[id];
    const e = new Enemy(this, def, Phaser.Math.Clamp(x, AX0 + def.r, AX1 - def.r), Phaser.Math.Clamp(y, AY0 + def.r, AY1 - def.r), o);
    this.enemies.push(e);
    if (!def.hidden) save.seen[id] = true;
    return e;
  }

  countAlive(id: string): number {
    return this.enemies.filter((e) => e.alive && e.def.id === id).length;
  }

  /** HP of the boss-ranked enemies still alive, for the HUD. */
  bossHp(): number {
    return this.enemies.filter((e) => e.alive && e.isBoss).reduce((a, e) => a + Math.max(0, e.hp), 0);
  }

  private setDoor(open: boolean, instant = false): void {
    this.doorOpen = open;
    (this.door.body as Phaser.Physics.Arcade.StaticBody).enable = !open;
    this.portal.setVisible(false);
    const g = this.doorGfx;
    g.clear();
    const x0 = DOOR_X0;
    const y0 = TOP;
    if (open) {
      if (PAINTED) {
        const id = this.run.chapter.id;
        this.portal.setFrame(id - 1).setDisplaySize(158, 118).setVisible(true);
        this.doorGlow.setTint([0x61ffdc, 0xffe6fa, C.flameHi, C.moss, C.ember][id - 1]);
      } else {
        g.fillStyle(0x07040a, 1);
        g.fillRect(x0 + 8, y0, DOOR_W - 16, TILE);
        g.fillStyle(0x3a2420, 0.9);
        g.fillRect(x0 + 8, y0 + TILE - 8, DOOR_W - 16, 8);
      }
      this.doorGlow.setAlpha(0);
      this.tweens.add({ targets: this.doorGlow, alpha: 0.65, duration: instant ? 1 : 500 });
      this.doorArrow.setAlpha(1);
      this.tweens.add({ targets: this.doorArrow, y: AY0 + 18, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.InOut' });
      if (!instant) {
        sfx.door();
        this.fx.burst(W / 2, AY0, 18, C.flameHi, 1.2);
      }
    } else {
      this.tweens.killTweensOf(this.doorArrow);
      this.doorArrow.setAlpha(0).setY(AY0 + 34);
      this.doorGlow.setAlpha(0);
      if (PAINTED) {
        if (this.run.chapter.id === 3) {
          this.portal.setFrame(5).setDisplaySize(162, 58).setVisible(true);
        }
        return;
      }
      g.fillStyle(0x5a3d24, 1);
      g.fillRect(x0 + 8, y0, DOOR_W - 16, TILE);
      g.fillStyle(0x3d2818, 1);
      for (let i = 1; i < 4; i++) g.fillRect(x0 + 8 + ((DOOR_W - 16) * i) / 4 - 1.5, y0, 3, TILE);
      g.fillStyle(0x2e2433, 1);
      g.fillRect(x0 + 8, y0 + 10, DOOR_W - 16, 6);
      g.fillRect(x0 + 8, y0 + TILE - 16, DOOR_W - 16, 6);
      g.lineStyle(3, 0x1e1424, 1);
      g.strokeRect(x0 + 8, y0, DOOR_W - 16, TILE);
    }
  }

  private banner(title: string, sub: string, big = false): void {
    const t1 = txt(this, W / 2, H * 0.36, title, big ? 64 : 54, { font: big ? 'title' : 'game', color: big ? CSS.ember : CSS.wax }).setDepth(DEPTH.ui);
    const t2 = txt(this, W / 2, H * 0.36 + (big ? 60 : 50), sub, 26, { color: CSS.dim }).setDepth(DEPTH.ui);
    for (const t of [t1, t2]) {
      t.setAlpha(0).setScale(0.8);
      this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 260, ease: 'Back.Out' });
      this.tweens.add({ targets: t, alpha: 0, y: t.y - 30, delay: big ? 1700 : 1100, duration: 400, onComplete: () => t.destroy() });
    }
  }

  /* ================= main loop ================= */

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs, 50) / 1000 / this.physics.world.timeScale;
    if (this.fx.frozen) {
      if (!this.physics.world.isPaused) this.physics.world.pause();
      return;
    }
    if (this.physics.world.isPaused) this.physics.world.resume();

    const run = this.run;
    if (!this.transitioning && !this.ending) run.elapsed += dt;
    this.roomT += dt;
    this.joy.update();

    const canShoot = !this.cleared && !this.transitioning;
    if (canShoot && !this.hero.dead) this.terrain?.update(this.roomT);
    this.hero.update(dt, this.transitioning ? new Phaser.Math.Vector2() : this.joy.vec, canShoot,
      this.terrain?.speed, canShoot ? this.terrain?.wind : 0);
    for (const e of this.enemies) e.update(dt);
    if (this.enemies.length > 40) this.enemies = this.enemies.filter((e) => e.alive);

    this.fx.beginFrame();
    run.tornadoCd = Math.max(0,run.tornadoCd-dt);
    run.meteorCd = Math.max(0,run.meteorCd-dt);
    run.swarmCd = Math.max(0,run.swarmCd-dt);
    this.updateHeroShots(dt);
    this.updateEnemyShots(dt);
    this.updateContact();
    this.updateCompanions(dt);
    this.updatePuddles(dt);
    this.updatePickups(dt);
    this.updateLight();
    if (this.kind === 'survival' && canShoot && !this.hero.dead) this.survival();
    this.updateProp();

    if (!this.hero.dead && !this.cleared && this.roomT > 1.2 && (this.kind === 'combat' || this.kind === 'mini' || this.kind === 'boss')) {
      if (this.enemies.length > 0 && this.enemies.every((e) => !e.alive)) this.onRoomCleared();
    }

    if (this.doorOpen && !this.transitioning && this.hero.y < AY0 + 8 && Math.abs(this.hero.x - W / 2) < DOOR_W / 2) {
      this.nextRoom();
    }
  }

  /** Nearest enemy, preferring those in line of sight. Cached per frame. */
  pickTarget(): Enemy | null {
    if (this.targetCache.t === this.time.now) return this.targetCache.e;
    const from = this.hero.lantern;
    let best: Enemy | null = null;
    let bestD = Infinity;
    let bestLos: Enemy | null = null;
    let bestLosD = Infinity;
    for (const e of this.enemies) {
      if (!e.alive || !e.ready) continue;
      const d = Phaser.Math.Distance.Between(from.x, from.y, e.x, e.cy);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
      if (d < bestLosD && this.lineOfSight(from.x, from.y, e.x, e.cy)) {
        bestLosD = d;
        bestLos = e;
      }
    }
    const e = bestLos ?? best;
    this.targetCache = { t: this.time.now, e };
    return e;
  }

  lineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const line = new Phaser.Geom.Line(x1, y1, x2, y2);
    for (const s of this.solids) {
      // same margin as bullet collisions (shot radius × 0.6), so "in sight" means "can be hit"
      if (Phaser.Geom.Intersects.LineToRectangle(line, new Phaser.Geom.Rectangle(s.x - 7, s.y - 7, s.w + 14, s.h + 14))) return false;
    }
    return true;
  }

  private updateHeroShots(dt: number): void {
    for (const s of this.heroShots.items) {
      if (!s.alive) continue;
      if (!s.step(dt, this.solids)) {
        this.fx.burst(s.x, s.y, 2, C.flame, 0.4);
        s.kill();
        continue;
      }
      this.fx.trail(s.x,s.y,s.vx,s.vy,s.frost ? 0x7adbff : s.burn ? 0xff571c : C.flameHi);
      for (const e of this.enemies) {
        if (!e.alive || !e.ready || s.hits.has(e)) continue;
        const dx = s.x - e.x;
        const dy = s.y - e.cy;
        const rr = e.r * 1.05 + s.r;
        if (dx * dx + dy * dy > rr * rr) continue;
        if (e.blocks(s)) {
          s.kill();
          break;
        }
        const from = Math.atan2(s.vy, s.vx);
        this.run.report.hits++;
        e.hurt(s.dmg, { crit: s.crit, burn: s.burn, frost: s.frost, from });
        if (!s.small) this.elementalHit(e,s);
        if (s.crit) this.fx.critical(s.x, s.y);
        this.fx.burst(s.x, s.y, s.crit ? 9 : 4, s.crit ? C.flameHi : C.flame, s.crit ? 1 : 0.6);
        if ((s.crit || s.dmg >= this.run.stats.atk * 1.5) && this.time.now >= this.nextImpact) {
          this.nextImpact = this.time.now + 240;
          if (!save.opts.reduced) {
            this.fx.hitStop(s.crit ? 58 : 36);
            this.fx.shake(.004, 75);
          }
          vibrate(12);
        }
        s.hits.add(e);
        if (s.pierce > 0) {
          s.pierce--;
          continue;
        }
        if (s.ricochet > 0) {
          const next = this.nearestEnemy(s.x, s.y, 340, s.hits);
          if (next) {
            if (this.run.combos.has('rain')) {
              const angle = Math.atan2(next.cy - s.y, next.x - s.x);
              for (const offset of [-.14, .14]) {
                const spark = this.heroShots.get();
                spark.fire(s.x, s.y, angle + offset, 720, { dmg: s.dmg * .35, small: true }, .85);
                spark.hits.add(e);
              }
            }
            s.ricochet--;
            s.dmg *= 0.7;
            s.aimAt(next.x, next.cy);
            break;
          }
        }
        s.kill();
        break;
      }
    }
  }

  private elementalHit(target:Enemy, shot:HeroShot) {
    const {run,fx} = this;
    const x = target.x, y = target.cy;
    if (run.skills.poison && target.alive) target.poison();
    if (run.combos.has('tornado') && !run.tornadoCd) {
      run.tornadoCd = 2;
      const spiral = this.add.image(x,y,'gifts',6).setDisplaySize(116,116).setDepth(DEPTH.fx);
      this.tweens.add({targets:spiral,angle:150,alpha:0,duration:450,onComplete:()=>spiral.destroy()});
      for (const e of [...this.enemies]) if (e.alive && e.ready && Math.hypot(e.x-x,e.cy-y)<145)
        e.hurt(run.stats.atk*.8,{burn:1,silent:true,color:CSS.flame});
    }
    if (run.combos.has('storm')) {
      const next = this.nearestEnemy(x,y,270,new Set([target]));
      if (next) {
        fx.arc(x,y,next.x,next.cy);
        next.hurt(shot.dmg*.55,{frost:1,silent:true,color:'#93eaff'});
      }
    }
    if (run.skills.foudre) {
      fx.arc(x-20,y-90,x,y);
      if (target.alive) target.hurt(shot.dmg*.25,{silent:true,color:'#dbaaff'});
      if (run.combos.has('chain')) {
        const seen = new Set([target]);
        let last = target;
        for (let i=0;i<2;i++) {
          const next = this.nearestEnemy(last.x,last.cy,245,seen);
          if (!next) break;
          fx.arc(last.x,last.cy,next.x,next.cy);
          next.hurt(shot.dmg*.45,{silent:true,color:'#c791ff'});
          seen.add(next);
          last = next;
        }
      }
    }
    if (run.combos.has('ice')) {
      fx.burst(x,y,6,0x88eaff);
      for (const e of [...this.enemies]) if (e!==target && e.alive && e.ready && Math.hypot(e.x-x,e.cy-y)<128)
        e.hurt(shot.dmg*.35,{frost:1,silent:true,color:'#93eaff'});
    }
    if (run.combos.has('meteor') && !run.meteorCd) {
      run.meteorCd = 3;
      const seq = this.roomSeq;
      for (let i=0;i<3;i++) {
        const px = Phaser.Math.Clamp(x+(i-1)*60,AX0,AX1);
        const star = this.add.image(px+110,y-220,'gifts',0).setDisplaySize(78,78).setDepth(DEPTH.bullets);
        this.tweens.add({targets:star,x:px,y,delay:i*100,duration:245,ease:'Quad.In',onComplete:()=>{
          star.destroy();
          if (seq!==this.roomSeq || this.cleared || this.hero.dead) return;
          fx.ring(px,y,94,C.ember);
          for (const e of [...this.enemies]) if (e.alive && e.ready && Math.hypot(e.x-px,e.cy-y)<94)
            e.hurt(run.stats.atk*.75,{burn:1});
        }});
      }
    }
  }

  private nearestEnemy(x: number, y: number, maxD: number, exclude?: Set<Enemy>): Enemy | null {
    let best: Enemy | null = null;
    let bd = maxD;
    for (const e of this.enemies) {
      if (!e.alive || !e.ready || exclude?.has(e)) continue;
      const d = Phaser.Math.Distance.Between(x, y, e.x, e.cy);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  private updateEnemyShots(dt: number): void {
    const hx = this.hero.x;
    const hy = this.hero.y - 30;
    for (const s of this.enemyShots.items) {
      if (!s.alive) continue;
      if (!s.step(dt, this.solids)) {
        this.fx.puff(s.x, s.y, 3);
        s.kill();
        continue;
      }
      const dx = s.x - hx;
      this.fx.trail(s.x,s.y,s.vx,s.vy,0xc658ff);
      const dy = s.y - hy;
      const rr = s.r + 16;
      if (this.run.combos.has('swarm') && this.run.swarmCd===0 && dx*dx+dy*dy<105*105) {
        this.run.swarmCd=2;
        this.run.report.blocked++;
        this.fx.ring(hx,hy,105,0x95ff96);
        this.fx.burst(s.x,s.y,12,0xbaff72);
        s.kill();
        continue;
      }
      if (dx * dx + dy * dy < rr * rr && !this.hero.dead) {
        s.kill();
        this.damageHero(s.dmg);
      }
    }
  }

  private updateContact(): void {
    if (this.hero.dead || this.hero.invuln > 0) return;
    for (const e of this.enemies) {
      if (!e.alive || !e.ready || e.cy < e.y - 120) continue;
      const rr = this.hero.r + e.r * 0.85;
      const dx = e.x - this.hero.x;
      const dy = e.y - this.hero.y;
      if (dx * dx + dy * dy < rr * rr) {
        this.damageHero(e.dmg);
        break;
      }
    }
  }

  enemyShoot(x: number, y: number, angle: number, o: EnemyShotOpts): void {
    if (this.cleared || this.hero.dead) return;
    this.enemyShots.get().fire(x, y, angle, o);
  }

  /* ================= hero damage ================= */

  damageHero(amount: number): void {
    const run = this.run;
    const hero = this.hero;
    if (hero.dead || hero.invuln > 0 || this.transitioning || run.debugGod || this.cleared) return;
    const st = run.stats;
    if (Math.random() < st.dodge) {
      run.report.blocked++;
      this.fx.number(hero.x, hero.y - 120, 'Esquive', { color: '#CFE7F2', size: 26 });
      sfx.dodge();
      hero.invuln = 0.3;
      return;
    }
    if (st.shield && run.shieldReady) {
      run.report.blocked++;
      run.shieldReady = false;
      hero.shieldCd = 8;
      if (run.combos.has('nova')) {
        this.fx.ring(hero.x,hero.y-30,235,C.ember);
        for (const e of [...this.enemies]) if (e.alive && e.ready && Math.hypot(e.x-hero.x,e.cy-hero.y+30)<235)
          e.hurt(st.atk*3,{burn:2});
      }
      vibrate([14, 30, 14]);
      sfx.shield();
      this.fx.burst(hero.x, hero.y - 40, 16, 0xcfe7f2, 1);
      hero.invuln = 0.5;
      return;
    }
    const dmg = Math.max(1, Math.round(amount * (1 - st.armor) * (this.terrain?.damage ?? 1)));
    run.report.lost += Math.min(run.hp,dmg);
    run.hp -= dmg;
    this.fx.number(hero.x, hero.y - 120, dmg, { color: CSS.ember, size: 32 });
    sfx.hurt();
    hero.flinch();
    vibrate(35);
    this.fx.shake(0.008, 140);
    this.fx.hitStop(45);
    hero.invuln = 0.75;
    this.cameras.main.flash(120, 120, 20, 20, false);
    if (run.hp <= 0) this.heroDown();
  }

  private heroDown(): void {
    const run = this.run;
    if (run.revives < run.stats.revive) {
      run.revives++;
      run.hp = run.stats.maxHp * 0.4;
      this.hero.invuln = 2.5;
      this.fx.number(this.hero.x, this.hero.y - 150, 'Seconde flamme !', { color: CSS.flameHi, size: 34 });
      this.fx.ring(this.hero.x, this.hero.y - 30, 320, C.flameHi, 600, 12);
      sfx.level();
      this.enemyShots.clear();
      for (const e of this.enemies) if (e.alive && !e.isBoss) e.hurt(run.stats.atk * 2, { from: Math.atan2(e.y - this.hero.y, e.x - this.hero.x) });
      return;
    }
    run.hp = 0;
    this.hero.dead = true;
    this.hero.setOut(true);
    this.joy.enabled = false;
    sfx.lose();
    vibrate([60, 60, 120]);
    this.fx.puff(this.hero.lantern.x, this.hero.lantern.y, 12);
    this.tweens.add({ targets: this.light, scale: 3, duration: 1400, ease: 'Cubic.In' });
    run.outcome = 'lose';
    save.checkpoint = run.checkpoint(false, 0);
    persist();
    this.time.delayedCall(1700, () => this.endRun());
  }

  /* ================= kills, drops, clearing ================= */

  onEnemyKilled(e: Enemy): void {
    const run = this.run;
    run.kills++;
    sfx.kill();
    if (e.isBoss) {
      if (!this.enemies.some(other=>other.alive && other.isBoss)) {
        run.report.bosses++;
        this.physics.world.timeScale = 3;
        this.tweens.timeScale = .35;
        this.time.delayedCall(560,()=>{
          this.physics.world.timeScale = 1;
          this.tweens.timeScale = 1;
        });
      }
      this.fx.shake(0.02, 500);
      this.fx.hitStop(160);
      sfx.boom();
    } else this.fx.shake(0.003, 60);
    if (!this.hero.dead && run.stats.lifesteal > 0) run.heal(run.stats.lifesteal);

    const d = e.def;
    const wax = Math.min(12, d.xp);
    for (let i = 0; i < wax; i++) this.drop('wax', e.x, e.y, d.xp / wax);
    const coins = Math.min(8, d.gold);
    for (let i = 0; i < coins; i++) this.drop('coin', e.x, e.y, (d.gold / coins) * run.chapter.id);
    if (!e.isBoss) {
      const heartChance = run.hpRatio() < .3 ? .14 : .045;
      if (Math.random() < heartChance && run.hpRatio() < 1) this.drop('heart', e.x, e.y, 0.12);
      if (Math.random() < 0.03) this.drop('shard', e.x, e.y, 1);
    } else if (d.rank === 'mini') {
      for (let i = 0; i < 2; i++) this.drop('shard', e.x, e.y, 1);
      this.drop('heart', e.x, e.y, 0.25);
      this.dropItem(e.x, e.y, [70, 27, 3, 0]);
    }
  }

  private drop(kind: PickupKind, x: number, y: number, value: number): void {
    this.pickups.push(new Pickup(this, x, y, kind, value));
  }

  private dropItem(x: number, y: number, weights: number[]): void {
    const base = randomItemBase();
    const rarity = rollRarity(weights);
    this.pickups.push(new Pickup(this, x, y, 'item', 1, { base, rarity, icon: ITEMS[base].icon }));
  }

  private updatePickups(dt: number): void {
    const run = this.run;
    const radius = 70 * run.stats.magnet;
    for (const p of this.pickups) {
      if (!p.alive) continue;
      if (p.update(dt, this.hero.x, this.hero.y, this.hero.dead ? 0 : radius)) {
        switch (p.kind) {
          case 'wax':
            run.addXp(p.value);
            this.fx.burst(p.x, p.y - 12, 3, C.flameHi, .35);
            sfx.wax();
            break;
          case 'coin':
            run.addGold(p.value);
            this.fx.burst(p.x,p.y-25,4,C.coin,.45);
            this.events.emit('gold-pickup',p.x,p.y-25);
            sfx.coin();
            break;
          case 'heart': {
            const healed = run.heal(p.value);
            if (healed > 0) this.fx.number(this.hero.x, this.hero.y - 120, `+${Math.round(healed)}`, { color: CSS.heal, size: 28 });
            sfx.heal();
            break;
          }
          case 'shard':
            run.shards += p.value;
            sfx.pick();
            break;
          case 'item':
            run.found.push({ base: p.payload!.base, rarity: p.payload!.rarity });
            this.fx.number(this.hero.x, this.hero.y - 140, ITEMS[p.payload!.base].name, { color: '#C27FE3', size: 26 });
            sfx.pick();
            break;
        }
        p.destroy();
      }
    }
    if (this.pickups.length > 60) this.pickups = this.pickups.filter((p) => p.alive);
  }

  private onRoomCleared(): void {
    this.terrain?.destroy();
    this.terrain = undefined;
    this.cleared = true;
    const run = this.run;
    for (const s of this.enemyShots.live) {
      this.fx.puff(s.x, s.y, 2);
      s.kill();
    }
    for (const p of this.pickups) p.magnet = true;
    if (run.stats.healOnClear > 0) {
      const healed = run.heal(run.stats.healOnClear);
      if (healed >= 1) this.fx.number(this.hero.x, this.hero.y - 120, `+${Math.round(healed)}`, { color: CSS.heal, size: 28 });
    }
    if (this.kind === 'boss') {
      this.chapterComplete();
      return;
    }
    if (run.room === 7 && this.kind === 'combat') {
      const { x, y } = this.keyCell ?? { x: W / 2, y: AY1 - 100 };
      const sprite = this.add.image(x, y, 'relics', 15).setDisplaySize(68, 68).setDepth(DEPTH.glow);
      this.roomObjects.push(sprite);
      this.prop = { kind: 'key', x: sprite.x, y: sprite.y, sprite, used: false, armed: true };
    }
    this.setDoor(true);
    const seq = this.roomSeq;
    this.time.delayedCall(900, () => {
      if (seq === this.roomSeq && !this.transitioning && this.run.pendingLevels > 0 && !this.hero.dead) this.openLevelUp();
    });
  }

  private chapterComplete(): void {
    const run = this.run;
    run.outcome = 'win';
    vibrate([30, 45, 50, 45, 90]);
    this.ending = true;
    this.joy.enabled = false;
    run.shards += run.hard ? 10 : 5;
    const trophy = ['anneau-jade', 'lanterne-eglise', 'cape-suie', 'phalene', 'anneau-rubis'][run.chapter.id - 1];
    run.found.push({ base: trophy, rarity: run.hard ? 2 : 1 });
    this.dropItem(W / 2, AY0 + 6 * TILE, [0, 85, 14, 1]);
    for (const p of this.pickups) p.magnet = true;
    this.collectAll();
    save.checkpoint = run.checkpoint(false, 0);
    persist();
    this.time.delayedCall(700, () => {
      sfx.win();
      this.banner('Chapitre terminé !', 'Trophée · ' + ITEMS[trophy].name, true);
      this.fx.ring(this.hero.x, this.hero.y - 30, 400, C.flameHi, 900, 14);
    });
    this.time.delayedCall(2800, () => this.endRun());
  }

  openLevelUp(title?: string): void {
    if (this.hero.dead || this.ending || this.scene.isPaused() || this.scene.isActive('LevelUp')) return;
    this.joy.release();
    this.scene.pause();
    this.scene.launch('LevelUp', { title });
  }

  private nextRoom(): void {
    this.transitioning = true;
    this.joy.release();
    // collect leftovers instantly
    for (const p of this.pickups) if (p.alive) p.magnet = true;
    this.cameras.main.fadeOut(220, 18, 12, 21);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.collectAll();
      this.run.room++;
      this.startRoom();
      this.transitioning = false;
      this.cameras.main.fadeIn(260, 18, 12, 21);
      if (this.run.pendingLevels > 0) this.time.delayedCall(300, () => this.openLevelUp());
    });
  }

  /** Banks every drop still on the floor (hearts are lost). */
  private collectAll(): void {
    for (const p of this.pickups) {
      if (!p.alive) continue;
      if (p.kind === 'wax') this.run.addXp(p.value);
      else if (p.kind === 'coin') this.run.addGold(p.value);
      else if (p.kind === 'shard') this.run.shards += p.value;
      else if (p.kind === 'item') this.run.found.push({ base: p.payload!.base, rarity: p.payload!.rarity });
      p.destroy();
    }
  }

  endRun(): void {
    if (this.scene.isActive('Results')) return;
    this.ending = true;
    if (this.run.outcome === 'win') this.collectAll();
    this.scene.stop('Hud');
    this.scene.start('Results');
  }

  /* ================= specials ================= */

  private survival(): void {
    this.countdown!.setText(Math.max(0, Math.ceil(25 - this.roomT)) + ' s');
    if (this.roomT >= 25) {
      for (const e of this.enemies) if (e.alive) {
        e.alive = false;
        this.fx.puff(e.x, e.y);
        e.destroy();
      }
      this.enemies = [];
      this.countdown!.setText('Bravo !');
      this.run.shards += 2;
      this.onRoomCleared();
    } else if (this.roomT >= this.nextWave) {
      this.nextWave += 5;
      const pool = this.run.chapter.enemies;
      let budget = Math.min(4, 10 - this.enemies.filter(e => e.alive).length);
      for (const p of this.freeCells(BOSS_ROOM, [1, 13])) {
        if (budget <= 0) break;
        if (Math.hypot(p.x - this.hero.x, p.y - this.hero.y) < 330) continue;
        this.spawnEnemy(Phaser.Utils.Array.GetRandom(pool), p.x, p.y);
        budget--;
      }
    }
  }

  private updateProp(): void {
    const p = this.prop;
    if (!p || p.used || this.transitioning) return;
    const d = Phaser.Math.Distance.Between(this.hero.x, this.hero.y, p.x, p.y + 10);
    if (d > 130) p.armed = true;
    if (p.armed && d < 85) {
      p.armed = false;
      if (p.kind === 'key') {
        this.collectAll();
        this.startRoom(true);
        return;
      }
      if (p.kind === 'treasure' || p.kind === 'secret') {
        this.propUsed();
        vibrate([12, 35, 25]);
        const secret = p.kind === 'secret';
        this.run.shards += save.talents.cle ?? 0;
        this.run.addGold((secret ? 65 : 35) * this.run.chapter.id);
        this.dropItem(p.x, p.y, secret ? [0, 60, 36, 4] : [45, 50, 5, 0]);
        for (const item of this.pickups) item.magnet = true;
        this.fx.burst(p.x, p.y, 18, C.coin);
        return;
      }
      this.joy.release();
      this.scene.pause();
      this.scene.launch('Choice', { kind: p.kind });
    }
  }

  /** Called by the Choice scene once a choice was made. */
  propUsed(): void {
    if (!this.prop) return;
    this.prop.used = true;
    this.tweens.add({ targets: this.prop.sprite, alpha: 0.55, duration: 400 });
  }

  /* ================= companions: fireflies, halo, pet ================= */

  private refreshCompanions(): void {
    const st = this.run.stats;
    while (this.fireflies.length < st.fireflies) {
      const f = this.add.image(0, 0, 'combat', 4).setDisplaySize(39, 32).setDepth(DEPTH.glow);
      this.fireflies.push(f);
    }
    if (st.petIcon && !this.pet) {
      this.pet = this.add.image(this.hero.x - 50, this.hero.y - 90, st.petIcon).setScale(0.42);
    }
  }

  private updateCompanions(dt: number): void {
    const st = this.run.stats;
    const hero = this.hero;
    const now = this.time.now;
    // fireflies
    const n = this.fireflies.length;
    for (let i = 0; i < n; i++) {
      const a = now / 520 + (i * Math.PI * 2) / n;
      const fx = hero.x + Math.cos(a) * 88;
      const fy = hero.y - 32 + Math.sin(a) * 78;
      const f = this.fireflies[i];
      f.setPosition(fx, fy).setVisible(!hero.dead);
      if (this.cleared || hero.dead) continue;
      for (const e of this.enemies) {
        if (!e.alive || !e.ready) continue;
        const key = (this.fireflyHit.get(e) ?? 0) as number;
        if (now < key) continue;
        if (Phaser.Math.Distance.Between(fx, fy, e.x, e.cy) < e.r + 18) {
          this.fireflyHit.set(e, now + 450);
          if (this.run.combos.has('toxic')) {
            this.fx.ring(fx,fy,100,0xaff453,210,2);
            for (const nearby of this.enemies) if (nearby.alive && nearby.ready && Math.hypot(nearby.x-fx,nearby.cy-fy)<100) nearby.poison();
          }
          e.hurt(st.atk * 0.55, { from: a + Math.PI / 2 });
          this.fx.burst(fx, fy, 4, C.flameHi, 0.5);
        }
      }
    }
    // halo
    if (st.halo > 0 && !hero.dead) {
      const radius = 125;
      this.haloImg.setPosition(hero.x, hero.y - 20).setScale((radius * 2) / 128, (radius * 1.5) / 128);
      this.haloImg.setAlpha(this.cleared ? 0.18 : 0.68 + Math.sin(now / 160) * 0.06);
      this.haloT -= dt;
      if (this.haloT <= 0 && !this.cleared) {
        this.haloT = 0.5;
        for (const e of this.enemies) {
          if (!e.alive || !e.ready) continue;
          if (Phaser.Math.Distance.Between(hero.x, hero.y, e.x, e.y) < radius + e.r) {
            e.hurt(st.atk * 0.3 * st.halo, { silent: true, color: '#F2A93B' });
          }
        }
      }
    } else this.haloImg.setAlpha(0);
    // pet
    if (this.pet) {
      const tx = hero.x - 56 * hero.facing;
      const ty = hero.y - 96 + Math.sin(now / 300) * 8;
      this.pet.x += (tx - this.pet.x) * Math.min(1, dt * 5);
      this.pet.y += (ty - this.pet.y) * Math.min(1, dt * 5);
      this.pet.setDepth(DEPTH.world + hero.y + 1).setVisible(!hero.dead);
      this.petCd -= dt;
      if (this.petCd <= 0 && !this.cleared && !hero.dead) {
        const t = this.nearestEnemy(this.pet.x, this.pet.y, 900);
        if (t) {
          this.petCd = st.petRate;
          const a = Math.atan2(t.cy - this.pet.y, t.x - this.pet.x);
          this.heroShots.get().fire(this.pet.x, this.pet.y, a, 760, { dmg: st.atk * st.petDmg, small: true, frost: st.petSlow ? 1 : 0 }, 1);
        }
      }
    }
  }

  /* ================= hazards ================= */

  addPuddle(x: number, y: number, r: number): void {
    const img = this.add
      .image(x, y, 'scenery', 6)
      .setDepth(DEPTH.decal)
      .setDisplaySize(r * 2, r * 1.7)
      .setAlpha(0);
    this.tweens.add({ targets: img, alpha: 0.9, duration: 200 });
    this.puddles.push({ x, y, r, life: 6, img });
  }

  private updatePuddles(dt: number): void {
    for (const p of this.puddles) {
      p.life -= dt;
      if (p.life < 1) p.img.setAlpha(Math.max(0, p.life) * 0.9);
      if (p.life > 0 && Phaser.Math.Distance.Between(this.hero.x, this.hero.y, p.x, p.y) < p.r * 0.85) this.hero.slowT = 0.25;
    }
    const gone = this.puddles.filter((p) => p.life <= 0);
    if (gone.length) {
      for (const p of gone) p.img.destroy();
      this.puddles = this.puddles.filter((p) => p.life > 0);
    }
  }

  /** The Lustre's falling candles. */
  candleImpact(x: number, y: number, r: number, dmg: number): void {
    const candle = this.add.image(x, y - 400, 'pillar').setScale(0.5).setDepth(DEPTH.world + y);
    this.tweens.add({
      targets: candle,
      y: y - 20,
      duration: 120,
      ease: 'Quad.In',
      onComplete: () => {
        candle.destroy();
        this.fx.burst(x, y, 16, C.flame, 1.3);
        this.fx.puff(x, y, 10);
        this.fx.ring(x, y, r * 1.4, C.flame, 300, 8);
        this.fx.shake(0.008, 120);
        sfx.boom();
        if (Phaser.Math.Distance.Between(this.hero.x, this.hero.y, x, y) < r + this.hero.r) this.damageHero(dmg);
      },
    });
  }

  /* ================= light ================= */

  private updateLight(): void {
    if (!save.opts.light) {
      this.light.setVisible(false);
      return;
    }
    const lan = this.hero.lantern;
    const hpK = this.run.hpRatio();
    const k = this.run.stats.lightRadius * this.lightMul * (0.85 + 0.3 * hpK);
    this.light.setVisible(true).setPosition(lan.x, lan.y);
    if (!this.hero.dead) this.light.setScale(10 * k);
  }

  /* ================= misc ================= */

  private autoPause(): void {
    if (this.scene.isActive() && !this.ending && !this.hero.dead) {
      this.joy.release();
      this.scene.pause();
      this.scene.launch('Pause');
    }
  }

  private setupDebugKeys(): void {
    const kb = this.input.keyboard;
    if (!kb || !(import.meta.env.DEV || save.opts.debug)) return;
    kb.on('keydown-I', () => {
      this.run.debugGod = !this.run.debugGod;
      this.fx.number(this.hero.x, this.hero.y - 140, this.run.debugGod ? 'Invincible' : 'Mortel', { size: 24 });
    });
    kb.on('keydown-K', () => {
      for (const e of this.enemies) if (e.alive) e.hurt(99999, {});
    });
    kb.on('keydown-N', () => {
      if (!this.transitioning) {
        for (const e of this.enemies) if (e.alive) e.die();
        this.cleared = true;
        this.setDoor(true, true);
        this.nextRoom();
      }
    });
    kb.on('keydown-L', () => {
      this.run.pendingLevels++;
      this.openLevelUp();
    });
  }

  /** Applies a skill picked in LevelUp / Choice and refreshes companions. */
  applySkill(id: string): void {
    const unlocked = completes(this.run,id);
    takeSkill(this.run, id);
    for (const [index, combo] of unlocked.entries()) {
      this.run.combos.add(combo.id);
      if (combo.id === 'focus') this.run.stats.crit += .15;
      if (combo.id === 'flight') {
        this.run.stats.fireRate *= 1.15;
        this.run.stats.speed *= 1.1;
      }
      if (combo.id === 'eclipse') this.run.stats.healOnClear += .06;
      if (combo.id==='swarm') this.run.stats.fireflies+=2;
      const badge = this.add.container(W/2,375 + 124 * index).setDepth(DEPTH.ui);
      badge.add([
        this.add.rectangle(0,0,648,114,C.bg,.94).setStrokeStyle(3,C.coin),
        this.add.image(-259,0,combo.emblem !== undefined ? 'relics' : 'gifts',comboFrame(combo)).setDisplaySize(98,98),
        txt(this,45,-22,combo.name,32,{color:CSS.flameHi}),
        txt(this,45,19,combo.desc,20,{wrap:510}),
      ]);
      this.tweens.add({targets:badge.setScale(.45),scale:1,duration:380,ease:'Back.Out'});
      this.tweens.add({targets:badge,alpha:0,y:badge.y-75,delay:2200,duration:380,onComplete:()=>badge.destroy()});
    }
    this.refreshCompanions();
  }

  rollSkills(n: number) {
    return rollSkills(this.run, n);
  }

  private cleanup(): void {
    this.game.events.off(Phaser.Core.Events.HIDDEN, this.autoPause, this);
    this.game.events.off(Phaser.Core.Events.BLUR, this.autoPause, this);
    // Phaser destroys the display list, groups, tweens and timers on shutdown: only drop references.
    this.terrain = undefined;
    this.enemies = [];
    this.pickups = [];
    this.puddles = [];
    this.roomObjects = [];
    this.solids = [];
    this.fireflies = [];
    this.fireflyHit.clear();
    this.pet = null;
    this.prop = null;
  }
}
