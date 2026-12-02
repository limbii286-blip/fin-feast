import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const distDir = resolve(root, 'dist');
const distAssets = resolve(distDir, 'assets');
const rootAssets = resolve(root, 'assets');

const jsPath = resolve(distAssets, 'fin-n-feast.js');
const cssPath = resolve(distAssets, 'fin-n-feast.css');

if (!existsSync(jsPath) || !existsSync(cssPath)) {
  throw new Error(`Expected built assets at ${jsPath} and ${cssPath}`);
}

const hash = createHash('sha256')
  .update(readFileSync(jsPath))
  .update(readFileSync(cssPath))
  .digest('hex')
  .slice(0, 8);

rmSync(rootAssets, { recursive: true, force: true });
mkdirSync(rootAssets, { recursive: true });
cpSync(distAssets, rootAssets, { recursive: true });

const html = `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Fin'n Feast — Okyanus Macerası</title>
    <link rel="stylesheet" href="./assets/fin-n-feast.css?v=${hash}" />
    <script defer src="./assets/fin-n-feast.js?v=${hash}"></script>
  </head>
  <body>
    <div id="app">
      <canvas id="game-canvas" aria-label="Fin'n Feast okyanus tuvali"></canvas>
      <div id="hud-root"></div>
      <div id="touch-controls" aria-hidden="true"></div>
      <div id="overlay-root"></div>
      <div id="toast-root" aria-live="polite"></div>
    </div>
  </body>
</html>
`;

writeFileSync(resolve(root, 'index.html'), html, 'utf8');
writeFileSync(resolve(distDir, 'index.html'), html, 'utf8');

console.log(`Synced Fin'n Feast GitHub Pages bundle (v=${hash})`);
