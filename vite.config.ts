import { defineConfig } from 'vite';

// Relative base so the build works from GitHub Pages, a sub-folder or Capacitor.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
  },
  server: { port: 5180, strictPort: true },
});
