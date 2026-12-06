import { defineConfig } from 'vite';

// Relative Pfade, damit der Build aus jedem Unterordner läuft (z. B. GitHub Pages).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
});
