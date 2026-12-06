// Masters a render's audio to -16 LUFS / -1.5 dBTP (video stream copied). Usage: node scripts/master.mjs in.mp4 out.mp4
import { execFileSync } from 'node:child_process';
import path from 'node:path';
const D = path.resolve('node_modules/@remotion/compositor-linux-x64-gnu');
const [input, output] = process.argv.slice(2);
execFileSync(path.join(D, 'ffmpeg'), ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', output],
  { stdio: 'inherit', env: { ...process.env, LD_LIBRARY_PATH: D } });
console.log(`mastered → ${output}`);
