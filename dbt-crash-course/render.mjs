// node render.mjs ep1 [ep2 ...]  -> out/<ep>.mp4
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'fs';
const browserExecutable = process.env.CHROME ?? '/opt/pw-browsers/chromium';
const chromiumOptions = {gl: 'swangle'};
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
fs.mkdirSync('out', {recursive: true});
for (const ep of process.argv.slice(2)) {
  const composition = await selectComposition({serveUrl, id: ep, browserExecutable, chromiumOptions});
  const t0 = Date.now(); let last = 0;
  await renderMedia({serveUrl, composition, codec: 'h264', crf: 21, imageFormat: 'jpeg', jpegQuality: 88, concurrency: 4, scale: Number(process.env.SCALE ?? 2/3),
    outputLocation: `out/${ep}.mp4`, browserExecutable, chromiumOptions, logLevel: 'error',
    onProgress: ({renderedFrames, progress}) => { if (Date.now() - last > 30000) { last = Date.now();
      console.log(`${ep} ${renderedFrames}/${composition.durationInFrames} ${(progress * 100).toFixed(1)}% ${((Date.now() - t0) / 60000).toFixed(1)}min`); } }});
  console.log(`DONE ${ep} in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
