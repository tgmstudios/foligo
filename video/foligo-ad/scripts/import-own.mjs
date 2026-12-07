// Imports the user's own voiceover takes (public/vo/raw-own) in place of the AI voice.
// Needs scripts/transcribe-own.mjs to have run (word timestamps in raw-own/_stt).
// For each line: trim to speech, 80 Hz high-pass, short fades, -16 LUFS → public/vo/<id>.mp3,
// and word timings aligned to the line's `say` text → src/vo-manifest.json.
// Usage: node scripts/import-own.mjs   (do NOT run scripts/vo.mjs afterwards: it would re-voice with AI)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'public/vo/raw-own');
const FF_DIR = path.join(ROOT, 'node_modules/@remotion/compositor-linux-x64-gnu');
const ff = (args, input) => execFileSync(path.join(FF_DIR, 'ffmpeg'), ['-hide_banner', '-loglevel', 'error', ...args], { env: { ...process.env, LD_LIBRARY_PATH: FF_DIR }, input, maxBuffer: 1 << 28 });

// Recording order = script order + the two optional lines. "Recording.m4a" (clicks) and "(2)" (false start) are skipped.
const TAKES = {
  p1: 'Recording (3).m4a', p2: 'Recording (4).m4a', p3: 'Recording (5).m4a', p4: 'Recording (6).m4a',
  c1: 'Recording (7).m4a', c2: 'Recording (8).m4a', s0: 'Recording (9).m4a', s1: 'Recording (10).m4a',
  s2: 'Recording (11).m4a', s3: 'Recording (12).m4a', s4: 'Recording (13).m4a', v1: 'Recording (14).m4a',
  v2: 'Recording (15).m4a', v3: 'Recording (16).m4a', s5: 'Recording (17).m4a', v1b: 'Recording (18).m4a',
};
const SR = 48000, PRE = 0.12, POST = 0.3;

// ---------- word alignment: STT tokens → say tokens ----------
const NUM = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 14: 'fourteen', 50: 'fifty' };
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9-]/g, '');
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const similar = (a, b) => a === b || (a.length > 3 && lev(a, b) <= Math.max(1, Math.floor(a.length / 3)));

/** Split STT words into spoken units ("feligo.org" → feligo dot org, "UNFOLD5" → unfold five, "14" → fourteen). */
function sttTokens(words) {
  const out = [];
  for (const w of words.filter((x) => x.type === 'word')) {
    const parts = w.text.replace(/\.(?=[a-z])/gi, ' dot ').replace(/([a-z])(\d)/gi, '$1 $2').split(/\s+/).map(norm).filter(Boolean).map((p) => NUM[p] ?? p);
    const step = (w.end - w.start) / parts.length;
    parts.forEach((p, i) => out.push({ w: p, start: w.start + i * step, end: w.start + (i + 1) * step }));
  }
  return out;
}

/** Give every `say` token a start/end from the STT tokens (greedy, small look-ahead; gaps interpolated). */
function align(sayText, stt) {
  const say = sayText.split(/\s+/).filter(Boolean);
  const res = say.map((w) => ({ w, start: null, end: null }));
  let j = 0;
  for (let i = 0; i < say.length; i++) {
    const target = norm(say[i]);
    for (let k = j; k < Math.min(stt.length, j + 4); k++) {
      const one = stt[k].w, two = stt[k + 1] ? one + stt[k + 1].w : null;
      if (two && similar(target.replace(/-/g, ''), two)) { res[i].start = stt[k].start; res[i].end = stt[k + 1].end; j = k + 2; break; }
      if (similar(target.replace(/-/g, ''), one)) { res[i].start = stt[k].start; res[i].end = stt[k].end; j = k + 1; break; }
    }
  }
  // interpolate unmatched tokens between their matched neighbours
  for (let i = 0; i < res.length; i++) {
    if (res[i].start !== null) continue;
    let a = i - 1; while (a >= 0 && res[a].start === null) a--;
    let b = i + 1; while (b < res.length && res[b].start === null) b++;
    const t0 = a >= 0 ? res[a].end : stt[0].start, t1 = b < res.length ? res[b].start : stt.at(-1).end;
    const n = b - a - 1, idx = i - a - 1, step = (t1 - t0) / n;
    res[i].start = t0 + idx * step; res[i].end = t0 + (idx + 1) * step;
  }
  return { words: res };
}

// ---------- audio ----------
function processAudio(file, start, end, outMp3) {
  // the bundled ffmpeg can't write raw PCM, so decode to 16-bit WAV and read its data chunk
  const wav = ff(['-i', path.join(RAW, file), '-ac', '1', '-ar', String(SR), '-c:a', 'pcm_s16le', '-f', 'wav', '-']);
  let o = 12; while (wav.toString('ascii', o, o + 4) !== 'data') o += 8 + wav.readUInt32LE(o + 4);
  const n = Math.floor((wav.length - o - 8) / 2), src = new Float32Array(n);
  for (let i = 0; i < n; i++) src[i] = wav.readInt16LE(o + 8 + i * 2) / 32768;
  const s0 = Math.max(0, Math.round(start * SR)), s1 = Math.min(src.length, Math.round(end * SR));
  const x = src.slice(s0, s1);
  // 2nd-order Butterworth high-pass at 80 Hz (removes rumble / desk thumps)
  const w0 = (2 * Math.PI * 80) / SR, al = Math.sin(w0) / Math.SQRT2, c = Math.cos(w0), a0 = 1 + al;
  const b = [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0], a = [(-2 * c) / a0, (1 - al) / a0];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const xi = x[i], y = b[0] * xi + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y; }
  // fades: 20 ms in, 120 ms out
  const fi = Math.round(0.02 * SR), fo = Math.round(0.12 * SR);
  for (let i = 0; i < fi && i < x.length; i++) x[i] *= i / fi;
  for (let i = 0; i < fo && i < x.length; i++) x[x.length - 1 - i] *= i / fo;
  ff(['-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=7', '-ar', '44100', '-b:a', '192k', outMp3], Buffer.from(x.buffer));
}

// ---------- run ----------
const script = JSON.parse(readFileSync(path.join(ROOT, 'script.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(path.join(ROOT, 'src/vo-manifest.json'), 'utf8'));
mkdirSync(path.join(ROOT, 'public/vo'), { recursive: true });
for (const line of script) {
  const file = TAKES[line.id];
  if (!file) throw new Error(`no take mapped for ${line.id}`);
  const stt = JSON.parse(readFileSync(path.join(RAW, '_stt', `${file}.json`), 'utf8'));
  const toks = sttTokens(stt.words);
  const start = Math.max(0, toks[0].start - PRE), end = toks.at(-1).end + POST;
  processAudio(file, start, end, path.join(ROOT, `public/vo/${line.id}.mp3`));
  const { words } = align(line.say || line.text, toks.map((t) => ({ ...t, start: t.start - start, end: t.end - start })));
  const r3 = (n) => Math.round(n * 1000) / 1000;
  manifest[line.id] = { hash: `own:${file}`, duration: r3(toks.at(-1).end - start + 0.05), words: words.map((w) => ({ w: w.w, start: r3(w.start), end: r3(w.end) })) };
  console.log(`${line.id.padEnd(4)} ${manifest[line.id].duration.toFixed(2)}s  ← ${file}`);
}
manifest._voiceId = 'own';
writeFileSync(path.join(ROOT, 'src/vo-manifest.json'), JSON.stringify(manifest, null, 1));
const total = script.reduce((s, l) => s + manifest[l.id].duration + (l.hold ?? 0.12), 0);
console.log(`Speech + holds ≈ ${total.toFixed(1)}s`);
