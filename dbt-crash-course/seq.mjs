// node seq.mjs ep a b outDir [concurrency] [scale]
import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';
import fs from 'fs';
const [ep, a, b, out, conc, scale] = process.argv.slice(2);
const browserExecutable = '/opt/pw-browsers/chromium', chromiumOptions = {gl: process.env.GL ?? 'swangle'};
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const composition = await selectComposition({serveUrl, id: ep, browserExecutable, chromiumOptions});
fs.rmSync(out, {recursive: true, force: true}); fs.mkdirSync(out, {recursive: true});
const t = Date.now();
await renderFrames({serveUrl, composition, frameRange: [Number(a), Number(b)], outputDir: out, imageFormat: 'jpeg', concurrency: Number(conc ?? 4), scale: Number(scale ?? 2 / 3),
  browserExecutable, chromiumOptions, inputProps: {}, onStart: () => {}, onFrameUpdate: () => {}, logLevel: 'error'});
console.log('fps', ((Number(b) - Number(a) + 1) / ((Date.now() - t) / 1000)).toFixed(2));
