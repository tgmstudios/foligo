// Generates the sound-effect kit with ElevenLabs sound generation → public/audio/sfx/<name>.mp3
// Skips files that already exist unless --force.
import { writeFileSync, existsSync } from 'node:fs';
import { loadEnv } from './env.mjs';
loadEnv();
const KIT = {
  whoosh: ['soft airy fast whoosh transition, clean, no reverb tail', 0.8],
  whooshBig: ['deep cinematic swoosh with subtle sub boom, modern trailer transition', 1.5],
  riser: ['short tense synth riser building up, reverse cymbal swell, ends abruptly', 2.0],
  shimmer: ['bright magical sparkle chime shimmer, logo reveal, clean and modern', 2.0],
  pop: ['soft subtle UI pop, bubbly, short, modern app interface', 0.5],
  click: ['single clean mouse click, crisp, close mic', 0.5],
  typing: ['quick burst of laptop keyboard typing, soft keys, close mic', 2.0],
  stamp: ['rubber stamp hitting paper with a punchy thud', 0.7],
  dissolve: ['soft granular dust disintegration swish, particles scattering away, airy', 2.0],
  ding: ['soft positive notification chime, two notes, warm', 1.0],
  tapeStop: ['short tape stop, record slowing down to a halt, lo-fi, dry', 0.8],
  thud: ['single low muffled thud, like a book closing, dry, no reverb', 0.6],
  tick: ['subtle soft wooden tick, UI timeline step', 0.5],
};
const force = process.argv.includes('--force');
for (const [name, [text, dur]] of Object.entries(KIT)) {
  const out = new URL(`../public/audio/sfx/${name}.mp3`, import.meta.url);
  if (existsSync(out) && !force) { console.log(`= ${name}`); continue; }
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text, duration_seconds: dur, prompt_influence: 0.6 }),
  });
  if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  console.log(`+ ${name}`);
}
