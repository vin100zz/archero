import Phaser from 'phaser';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/lilita-one/latin-ext-400.css';
import '@fontsource/grenze-gotisch/latin-800.css';
import '@fontsource/grenze-gotisch/latin-ext-800.css';
import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/figtree/latin-700.css';
import { C, H, W } from './config';
import { BootScene } from './scenes/Boot';
import { HubScene } from './scenes/Hub';
import { JourneyScene } from './scenes/Journey';
import { EquipmentScene } from './scenes/Equipment';
import { TalentsScene } from './scenes/Talents';
import { BestiaryScene } from './scenes/Bestiary';
import { OptionsScene } from './scenes/Options';
import { RunScene } from './scenes/Run';
import { HudScene } from './scenes/Hud';
import { LevelUpScene } from './scenes/LevelUp';
import { ChoiceScene } from './scenes/Choice';
import { PauseScene } from './scenes/Pause';
import { ResultsScene } from './scenes/Results';
import { unlockAudio } from './audio/sfx';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: C.bg,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false, fps: 60 },
  },
  input: { activePointers: 3 },
  render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
  fps: { target: 60 },
  disableContextMenu: true,
  scene: [BootScene, HubScene, JourneyScene, EquipmentScene, TalentsScene, BestiaryScene, OptionsScene, RunScene, HudScene, LevelUpScene, ChoiceScene, PauseScene, ResultsScene],
});

(window as unknown as { game: Phaser.Game }).game = game;

// Browsers only start audio after a user gesture.
for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlockAudio, { passive: true });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {
      /* offline mode unavailable */
    });
  });
}
