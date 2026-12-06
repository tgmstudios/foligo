// Renders the opening line in candidate voices → out/voice-<name>.mp3 for auditioning.
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv, tts } from './env.mjs';
loadEnv();
// ElevenLabs premade voices (IDs are public defaults).
const candidates = {
  jessica: 'cgSgspJ2msm6clMCkdW9', // young, expressive, American female
  liam: 'TX3LPaxmHKxFdv7VOQHJ',    // young, articulate, American male
  sarah: 'EXAVITQu4vr4xnSDxMaL',   // warm, confident, American female
  will: 'bIHbv24MWmeRgasZH58o',    // friendly, relaxed, American male
};
const text = 'Think about the best thing you built this year. The hackathon all-nighter. Right now, you remember every detail.';
mkdirSync(new URL('../out/', import.meta.url), { recursive: true });
for (const [name, id] of Object.entries(candidates)) {
  const r = await tts({ text, voiceId: id });
  writeFileSync(new URL(`../out/voice-${name}.mp3`, import.meta.url), Buffer.from(r.audio_base64, 'base64'));
  console.log(`out/voice-${name}.mp3  (VOICE_ID=${id})`);
}
