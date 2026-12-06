import { readFileSync, existsSync } from 'node:fs';
// Minimal .env loader (keeps the key out of code and shell history).
export function loadEnv(path = new URL('../.env', import.meta.url)) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

export async function tts({ text, voiceId, previousText, nextText, modelId = 'eleven_multilingual_v2', speed = Number(process.env.VO_SPEED || 1.12) }) {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        text, model_id: modelId,
        previous_text: previousText, next_text: nextText,
        voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.45, use_speaker_boost: true, speed },
      }),
    },
  );
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  return res.json(); // { audio_base64, alignment: { characters, character_start_times_seconds, character_end_times_seconds } }
}

// Group character alignment into words with start/end seconds.
export function wordsFromAlignment(a) {
  const words = [];
  let cur = null;
  a.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) words.push(cur); cur = null; return; }
    if (!cur) cur = { w: '', start: a.character_start_times_seconds[i] };
    cur.w += ch;
    cur.end = a.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  return words;
}
