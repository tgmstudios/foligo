// Composes an instrumental bed whose sections line up with the film's acts → public/audio/music/bed.mp3
import { writeFileSync } from 'node:fs';
import { loadEnv } from './env.mjs';
import { acts as getActs, FPS } from './acts.mjs';
loadEnv();
const { acts, total } = getActs();
const span = (names) => acts.filter((a) => names.includes(a.name)).reduce((s, a) => s + a.dur, 0);
const ms = (frames) => Math.round((frames / FPS) * 1000);
const plan = [
  ['Tension', ['problem', 'resume'], ['sparse', 'pensive', 'soft felt piano motif', 'muted heartbeat pulse', 'airy pads', 'minor key', 'intimate'], ['drums', 'vocals']],
  ['Build', ['cause'], ['building tension', 'ticking hi-hat', 'filtered synth arpeggio rising', 'swelling pads', 'anticipation'], ['vocals', 'full drums']],
  ['Lift', ['reveal', 'demo', 'oneToMany'], ['bright uplifting drop', 'punchy modern drums enter', 'warm plucked synths', 'major key', 'optimistic', 'driving'], ['vocals', 'aggressive']],
  ['Groove', ['pricing', 'offer'], ['confident full groove', 'energetic', 'claps', 'bouncy bass', 'feel-good'], ['vocals']],
  ['Outro', ['end'], ['resolving final chord', 'warm', 'gentle tail', 'satisfying ending'], ['vocals', 'abrupt cut']],
].map(([section_name, names, pos, neg]) => ({ section_name, duration_ms: Math.max(3000, ms(span(names))), positive_local_styles: pos, negative_local_styles: neg, lines: [] }));

const body = {
  composition_plan: {
    positive_global_styles: ['modern indie-electronic ad music', 'tech product launch commercial', 'instrumental', 'clean mix', '118 BPM', 'polished'],
    negative_global_styles: ['vocals', 'singing', 'lyrics', 'lo-fi hiss', 'cheesy corporate'],
    sections: plan,
  },
};
console.log(plan.map((s) => `${s.section_name} ${(s.duration_ms / 1000).toFixed(1)}s`).join(' | '), `(video ${(total / FPS).toFixed(1)}s)`);
const res = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', {
  method: 'POST',
  headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
  body: JSON.stringify(body),
});
if (!res.ok) throw new Error(`music ${res.status}: ${await res.text()}`);
writeFileSync(new URL('../public/audio/music/bed.mp3', import.meta.url), Buffer.from(await res.arrayBuffer()));
console.log('+ public/audio/music/bed.mp3');
