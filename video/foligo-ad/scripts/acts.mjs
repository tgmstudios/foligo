// Mirrors src/timeline.ts (keep LEAD_IN / TAIL / default hold in sync) so Node scripts know act timings.
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
export const FPS = 30, LEAD_IN = 0.4, TAIL = 0.4, HOLD = 0.12;
export function acts() {
  const script = JSON.parse(readFileSync(new URL('script.json', root), 'utf8'));
  const vo = JSON.parse(readFileSync(new URL('src/vo-manifest.json', root), 'utf8'));
  const out = []; let t = LEAD_IN * FPS;
  for (const l of script) {
    const speech = Math.ceil(vo[l.id].duration * FPS);
    const dur = speech + Math.round((l.hold ?? HOLD) * FPS);
    let a = out[out.length - 1];
    if (!a || a.name !== l.act) { a = { name: l.act, from: out.length ? Math.round(t) : 0 }; out.push(a); }
    t += dur;
  }
  const total = Math.round(t + TAIL * FPS);
  out.forEach((a, i) => { a.dur = (out[i + 1]?.from ?? total) - a.from; });
  return { acts: out, total };
}
