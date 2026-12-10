// node validate.mjs ep1 ... — check visuals overlay keywords/kinds against narration
import fs from 'fs';
const objs = fs.readFileSync('src/objs.tsx', 'utf8'), toon = fs.readFileSync('src/toon.tsx', 'utf8'), sc = fs.readFileSync('src/scenes.tsx', 'utf8');
const kinds = new Set([...objs.matchAll(/case '([a-z0-9]+)'/g)].map((m) => m[1]));
const blk = (name) => toon.match(new RegExp('const ' + name + '\\b[^=]*=\\s*{([\\s\\S]*?)\\n};'))[1];
const WHO = new Set([...blk('WHO').matchAll(/(\w+):\s*{/g)].map((x) => x[1])), POSE = new Set([...blk('POSE').matchAll(/(\w+):\s*\[/g)].map((x) => x[1])), MOOD = new Set([...blk('MOOD').matchAll(/(\w+):\s*\[/g)].map((x) => x[1]));
let bad = 0; const err = (...a) => { bad++; console.log('  ✗', ...a); };
for (const ep of process.argv.slice(2)) {
  const e = JSON.parse(fs.readFileSync(`episodes/${ep}.json`)), v = JSON.parse(fs.readFileSync(`visuals/${ep}.json`));
  if (v.length !== e.segments.length) err(ep, 'length', v.length, e.segments.length);
  v.forEach((x, i) => {
    const text = e.segments[i]?.text ?? '', p = x.props ?? {}, tag = `${ep}[${i}]`;
    const at = (a) => { if (a && !text.includes(a)) err(tag, 'at not found:', a); };
    const chk = (o, where) => { if (!o) return; if (o.k && !kinds.has(o.k)) err(tag, where, 'kind', o.k); if (o.who && !WHO.has(o.who)) err(tag, where, 'who', o.who);
      if (o.mood && !MOOD.has(o.mood)) err(tag, where, 'mood', o.mood); if (o.pose && !POSE.has(o.pose)) err(tag, where, 'pose', o.pose); };
    if (x.scene && !new RegExp(`\\b${x.scene}\\b`).test(sc)) err(tag, 'scene', x.scene);
    (p.items ?? []).forEach((it) => { at(it.at); chk(it, 'item'); });
    (p.lines ?? []).forEach((it) => at(it.at));
    (p.cast ?? []).forEach((c) => chk(c, 'cast'));
    Object.values(p.actors ?? {}).forEach((a) => chk(a, 'actor')); Object.values(p.objs ?? {}).forEach((a) => chk(a, 'obj'));
    let last = -1;
    (p.beats ?? []).forEach((b) => { at(b.at); const pos = text.indexOf(b.at); if (pos < last) err(tag, 'beat out of order:', b.at); last = Math.max(last, pos);
      for (const [k, val] of Object.entries(b)) { if (['at', 'label', 'cam'].includes(k)) continue;
        if (!(p.actors?.[k] || p.objs?.[k])) err(tag, 'unknown id', k); else chk(val, 'beat ' + k); } });
  });
  console.log(ep, 'checked');
}
process.exit(bad ? 1 : 0);
