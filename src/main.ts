import Phaser from 'phaser';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/lilita-one/latin-ext-400.css';
import '@fontsource/grenze-gotisch/latin-800.css';
import '@fontsource/grenze-gotisch/latin-ext-800.css';
import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/figtree/latin-700.css';
import { save } from './state/save';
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
  render: { antialias: true, roundPixels: false, powerPreference: save.opts.reduced ? 'low-power' : 'default' },
  fps: { target: 60, limit: save.opts.reduced ? 30 : 0 },
  disableContextMenu: true,
  scene: [BootScene, HubScene, JourneyScene, EquipmentScene, TalentsScene, BestiaryScene, OptionsScene, RunScene, HudScene, LevelUpScene, ChoiceScene, PauseScene, ResultsScene],
});

(window as unknown as { game: Phaser.Game }).game = game;

// Browsers only start audio after a user gesture.
for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlockAudio, { passive: true });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // A downloaded update no longer waits for every window of the game to be closed: it is
  // activated, and the page reloaded, as soon as no run is in progress.
  const RUN_SCENES = ['Boot', 'Run', 'Hud', 'LevelUp', 'Choice', 'Pause', 'Results'];
  const calm = () => !RUN_SCENES.some((key) => game.scene.isActive(key));
  let registration: ServiceWorkerRegistration | undefined;
  let updated = false; // the new version controls the page, which is still the old one
  let reloading = false;
  const applyUpdate = () => {
    if (!calm()) return;
    if (updated) {
      if (!reloading) {
        reloading = true;
        location.reload();
      }
    } else if (registration?.waiting && navigator.serviceWorker.controller) {
      registration.waiting.postMessage('activate-update');
    }
  };
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // The first installation claims the page that just downloaded this build.
    if (!controlled) {
      controlled = true;
      return;
    }
    updated = true;
    applyUpdate();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      registration = reg;
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed') applyUpdate();
        });
      });
      applyUpdate(); // version downloaded during an earlier visit
    }).catch(() => {
      /* offline mode unavailable */
    });
  });
  // An installed game often stays open in the background: look for a new version each time
  // it comes back to the foreground.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration?.update().catch(() => { /* offline */ });
    applyUpdate();
  });
  // Between runs: back on the home screen, the map, the equipment…
  setInterval(applyUpdate, 1000);
}
