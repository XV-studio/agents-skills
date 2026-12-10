// node stills.mjs ep1 outDir [segIndex,...]  — one frame near the end of each segment
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'fs';
const [ep, out, only] = process.argv.slice(2);
const timing = JSON.parse(fs.readFileSync(`src/timing/${ep}.json`));
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const composition = await selectComposition({serveUrl, id: ep, browserExecutable: '/opt/pw-browsers/chromium', chromiumOptions: {gl: 'swangle'}});
fs.mkdirSync(out, {recursive: true});
const pick = only ? only.split(',').map(Number) : timing.segments.map((_, i) => i);
for (const i of pick) {
  const s = timing.segments[i];
  const frame = Math.round((s.start + (s.end - s.start) * 0.9) * composition.fps);
  const t = Date.now();
  await renderStill({serveUrl, composition, frame, output: `${out}/${ep}_${String(i).padStart(2, '0')}.jpg`, imageFormat: 'jpeg', scale: 0.5, browserExecutable: '/opt/pw-browsers/chromium', chromiumOptions: {gl: 'swangle'}});
  console.log(i, frame, Date.now() - t, 'ms');
}
