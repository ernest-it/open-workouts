// Makes one app icon per accent preset by recolouring the Mint originals, so the home-screen icon
// can follow the theme (apps/mobile/src/appIcon.ts switches between them).
//   node scripts/app-icons.mjs
// Keep the list in step with ACCENT_PRESETS in packages/shared/src/theme.ts; Mint is the default icon.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const assets = join(dirname(fileURLToPath(import.meta.url)), '../apps/mobile/assets');
const { PNG } = createRequire(join(assets, '../package.json'))('pngjs');

const MINT = '#2ee6a6';
const PRESETS = { ember: '#ff5b2e', volt: '#b6f22e', grape: '#8b5cf6', rose: '#f43f72', sun: '#ffb31f', ocean: '#2f7bf6', mono: null };

function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function toRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((v) => Math.round(Math.min(1, Math.max(0, v + m)) * 255));
}
const hex = (h) => toHsl(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const clamp = (v) => Math.min(1, Math.max(0, v));

const [mh, ms, ml] = hex(MINT);

/** Moves every pixel from Mint's hue, saturation and lightness to the target's; dark, grey pixels barely change. */
function recolour(file, target) {
  const png = PNG.sync.read(readFileSync(join(assets, file)));
  const [th, ts, tl] = target ? hex(target) : [0, 0, 0.93];
  for (let i = 0; i < png.data.length; i += 4) {
    const [h, s, l] = toHsl(png.data[i], png.data[i + 1], png.data[i + 2]);
    // How much of this pixel is the logo rather than the near-black background.
    const logo = clamp((s * (1 - Math.abs(2 * l - 1))) / 0.4);
    const out = toRgb((h + th - mh + 360) % 360, clamp((s * ts) / ms), clamp(l + (tl - ml) * logo));
    png.data[i] = out[0]; png.data[i + 1] = out[1]; png.data[i + 2] = out[2];
  }
  return PNG.sync.write(png);
}

mkdirSync(join(assets, 'icons'), { recursive: true });
for (const [id, color] of Object.entries(PRESETS)) {
  writeFileSync(join(assets, 'icons', `icon-${id}.png`), recolour('icon.png', color));
  writeFileSync(join(assets, 'icons', `foreground-${id}.png`), recolour('android-icon-foreground.png', color));
  console.log('icons for', id);
}
