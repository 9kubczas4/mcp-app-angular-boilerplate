#!/usr/bin/env node
/**
 * Post-build inliner: ui/dist/ui/browser -> ui/dist/ui-inlined/
 *
 * Inlines CSS and a single esbuild JS bundle into index.html so MCP App
 * iframes can boot without fetching external script files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const browserDir = path.join(repoRoot, 'ui', 'dist', 'ui', 'browser');
const outDir = path.join(repoRoot, 'ui', 'dist', 'ui-inlined');
const assetsOut = path.join(outDir, 'assets');

const indexPath = path.join(browserDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error(`Missing UI build output: ${indexPath}`);
  console.error('Run ng build first.');
  process.exit(1);
}

fs.mkdirSync(assetsOut, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

let html = fs.readFileSync(indexPath, 'utf8');

function readAsset(relativePath) {
  const assetPath = path.join(browserDir, relativePath);
  if (!fs.existsSync(assetPath)) {
    throw new Error(`Asset not found: ${assetPath}`);
  }
  return fs.readFileSync(assetPath, 'utf8');
}

html = html.replace(
  /<link\s+[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi,
  (_match, href) =>
    /^https?:|^\/\//i.test(href) ? _match : `<style>${readAsset(href)}</style>`,
);

/** Bundle all ESM chunks into one script for MCP sandbox iframes. */
async function bundleApplicationJs() {
  const entry = path.join(browserDir, 'main.js');
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    write: false,
  });
  return result.outputFiles[0].text;
}

const bundledJs = await bundleApplicationJs();
const safeJs = bundledJs.replace(/<\/script/gi, '<\\/script');

html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>/gi, '');
html = html.replace(/<script[^>]+src="[^"]+\.js"[^>]*>\s*<\/script>/gi, '');
html = html.replace(
  '</body>',
  () => `<script type="module">${safeJs}</script></body>`,
);

/** Copy JS bundles for the local HTTP fallback (/ui/*). */
for (const entry of fs.readdirSync(browserDir, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.js')) {
    fs.copyFileSync(
      path.join(browserDir, entry.name),
      path.join(outDir, entry.name),
    );
  }
}

fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
console.log(`Wrote ${path.join(outDir, 'index.html')} (${html.length} bytes)`);
