import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

function devEntryRewritePlugin(): Plugin {
  return {
    name: 'finn-feast-dev-entry',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/dev.html';
        }
        next();
      });
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [devEntryRewritePlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    cssCodeSplit: false,
    lib: {
      entry: 'src/main.ts',
      name: 'FinNFeast',
      formats: ['iife'],
      fileName: () => 'assets/fin-n-feast.js'
    },
    rollupOptions: {
      output: {
        assetFileNames: 'assets/fin-n-feast.[ext]'
      }
    }
  },
  test: {
    environment: 'jsdom',
    globals: false
  }
});
