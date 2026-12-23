import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'index.js',
      name: 'Domorallax',
      formats: ['iife'],
      fileName: () => 'domorallax.js'
    },
    sourcemap: true
  }
});
