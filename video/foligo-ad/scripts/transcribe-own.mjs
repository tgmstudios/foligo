// Transcribes the user's own recordings (public/vo/raw-own/*.m4a) with word timestamps
// via ElevenLabs Speech-to-Text → public/vo/raw-own/_stt/<file>.json
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { loadEnv } from './env.mjs';
loadEnv();
const dir = new URL('../public/vo/raw-own/', import.meta.url);
const files = readdirSync(dir).filter((f) => /\.(m4a|wav|mp3)$/i.test(f));
for (const f of files) {
  const out = new URL(`_stt/${f}.json`, dir);
  if (existsSync(out)) continue;
  const form = new FormData();
  form.append('model_id', 'scribe_v1');
  form.append('timestamps_granularity', 'word');
  form.append('file', new Blob([readFileSync(new URL(f, dir))]), f);
  const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }, body: form });
  if (!res.ok) throw new Error(`${f}: ${res.status} ${await res.text()}`);
  writeFileSync(out, JSON.stringify(await res.json()));
  console.log('ok', f);
}
