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
  scene: [BootScene, HubScene],
});

(window as unknown as { game: Phaser.Game }).game = game;

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline mode unavailable */
    });
  });
}
