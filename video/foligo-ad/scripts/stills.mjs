// Bundles once, renders review stills: node scripts/stills.mjs <outDir> <frame> [frame...]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
const [outDir, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: 'FoligoAd', inputProps: {} });
for (const fr of frames) {
  await renderStill({ serveUrl, composition, frame: Number(fr), output: path.join(outDir, `s${fr}.jpg`), imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5 });
  console.log(`s${fr}.jpg`);
}
