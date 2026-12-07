// Composes an instrumental bed whose sections line up with the film's acts → public/audio/music/bed.mp3
import { writeFileSync } from 'node:fs';
import { loadEnv } from './env.mjs';
import { acts as getActs, FPS } from './acts.mjs';
loadEnv();
const { acts, total } = getActs();
const span = (names) => acts.filter((a) => names.includes(a.name)).reduce((s, a) => s + a.dur, 0);
const ms = (frames) => Math.round((frames / FPS) * 1000);
const plan = [
  ['Intro', ['problem', 'resume'], ['dusty boom-bap drums, laid back', 'mellow Rhodes chords', 'vinyl crackle', 'head-nodding', 'cool and a little melancholic'], ['orchestral', 'piano ballad']],
  ['Turn', ['cause'], ['drums drop out to a filtered loop', 'tension', 'bass slides', 'tape stop into the next section'], ['riser cliché', 'cinematic']],
  ['Groove', ['reveal', 'demo', 'oneToMany', 'versus'], ['full band kicks in', 'funky live bassline', 'crisp snare and handclaps', 'wah guitar licks', 'confident swagger', 'bright horns stabs'], ['corporate', 'ukulele']],
  ['Bounce', ['pricing', 'value', 'offer'], ['bouncy and playful', 'groove keeps rolling', 'tambourine', 'call-and-response guitar and horns'], ['corporate']],
  ['Outro', ['end'], ['band hits a final tight stop', 'one last horn stab and ring out', 'satisfying ending'], ['fade out', 'abrupt cut']],
].map(([section_name, names, pos, neg]) => ({ section_name, duration_ms: Math.max(3000, ms(span(names))), positive_local_styles: pos, negative_local_styles: neg, lines: [] }));

const body = {
  composition_plan: {
    positive_global_styles: ['funky indie hip-hop instrumental', 'live band feel', 'groovy', 'characterful and fun', 'warm analog mix', '96 BPM'],
    negative_global_styles: ['vocals', 'singing', 'lyrics', 'corporate stock music', 'inspirational piano', 'ukulele', 'whistling', 'generic tech commercial', 'EDM drop'],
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
