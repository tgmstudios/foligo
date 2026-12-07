// Generates one voiceover clip per script line → public/vo/<id>.mp3 and src/vo-manifest.json.
// Re-runs only lines whose text or voice changed. Usage: VOICE_ID=... node scripts/vo.mjs [--force]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { loadEnv, tts, wordsFromAlignment } from './env.mjs';

// Level each clip to -16 LUFS / -1.5 dBTP (web-video loudness) using Remotion's bundled ffmpeg.
const normalize = (src, dst) => execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=7', '-ar', '44100', '-b:a', '192k', dst], { stdio: 'inherit' });

loadEnv();
const root = new URL('../', import.meta.url);
const script = JSON.parse(readFileSync(new URL('script.json', root), 'utf8'));
const manifestPath = new URL('src/vo-manifest.json', root);
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
const voiceId = process.env.VOICE_ID || manifest._voiceId;
if (!voiceId) throw new Error('Set VOICE_ID (run scripts/voices.mjs to choose one).');
const force = process.argv.includes('--force');
if (manifest._voiceId === 'own' && !force) throw new Error('The voiceover is the user\'s own recording (scripts/import-own.mjs). Re-run that instead; --force re-voices everything with AI.');

for (const [i, line] of script.entries()) {
  const say = line.say || line.text;
  const hash = createHash('sha1').update(`${voiceId}|${say}`).digest('hex').slice(0, 12);
  const mp3 = new URL(`public/vo/${line.id}.mp3`, root);
  const raw = new URL(`public/vo/raw/${line.id}.mp3`, root);
  if (!force && manifest[line.id]?.hash === hash && existsSync(mp3)) { console.log(`= ${line.id}`); continue; }
  const r = await tts({
    text: say, voiceId,
    previousText: script[i - 1]?.say || script[i - 1]?.text,
    nextText: script[i + 1]?.say || script[i + 1]?.text,
  });
  writeFileSync(raw, Buffer.from(r.audio_base64, 'base64'));
  normalize(raw.pathname, mp3.pathname);
  const ends = r.alignment.character_end_times_seconds;
  manifest[line.id] = { hash, duration: ends[ends.length - 1], words: wordsFromAlignment(r.alignment) };
  console.log(`+ ${line.id}  ${manifest[line.id].duration.toFixed(2)}s`);
}
manifest._voiceId = voiceId;
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
const total = script.reduce((s, l) => s + manifest[l.id].duration + (l.hold ?? 0.12), 0);
console.log(`Speech + holds ≈ ${total.toFixed(1)}s (target ≤ 118s)`);
