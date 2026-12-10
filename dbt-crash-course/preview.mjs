// node preview.mjs ep1 0 3070 out/name.mp4
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
const [ep, a, b, out] = process.argv.slice(2);
const browserExecutable = '/opt/pw-browsers/chromium', chromiumOptions = {gl: 'swangle'};
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const composition = await selectComposition({serveUrl, id: ep, browserExecutable, chromiumOptions});
await renderMedia({serveUrl, composition, codec: 'h264', crf: 22, imageFormat: 'jpeg', concurrency: 4, scale: 2 / 3, frameRange: [Number(a), Number(b)],
  outputLocation: out, browserExecutable, chromiumOptions, logLevel: 'error'});
console.log('done');
