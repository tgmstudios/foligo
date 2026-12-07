import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { buildTimeline, type Act } from './timeline';
import { Problem, Resume } from './scenes/Problem';
import { Cause } from './scenes/Cause';
import { Reveal } from './scenes/Reveal';
import { Demo } from './scenes/Demo';
import { OneToMany, Pricing, Offer, End, Value } from './scenes/Close';
import { Versus } from './scenes/Versus';
import { Captions } from './components/Captions';

const SCENES: Record<string, React.FC<{ act: Act }>> = {
  problem: Problem, resume: Resume, cause: Cause, reveal: Reveal, demo: Demo,
  oneToMany: OneToMany, versus: Versus, pricing: Pricing, value: Value, offer: Offer, end: End,
};
const NIGHT = new Set(['problem', 'resume', 'cause']);
// Scenes whose on-screen type already says the line.
const NO_CAPTIONS = new Set(['reveal', 'oneToMany', 'end']);

export type VideoProps = { captions: boolean; music: string | null; musicVolume: number };

/** Music ducks under speech and lifts in the gaps (8-frame ramps). */
function duckCurve(acts: Act[], total: number, base: number) {
  const speaking = new Uint8Array(total + 1);
  for (const a of acts) for (const b of a.beats) {
    const s = a.from + b.from - 4, e = a.from + b.from + b.speech + 4;
    for (let i = Math.max(0, s); i < Math.min(total, e); i++) speaking[i] = 1;
  }
  const target = Array.from(speaking, (x) => (x ? base : base * 2.4));
  const out = new Float32Array(total + 1);
  let v = target[0];
  for (let i = 0; i <= total; i++) { v += (target[i] - v) / 8; out[i] = v; }
  return out;
}

export const FoligoAd: React.FC<VideoProps> = ({ captions, music, musicVolume }) => {
  const { acts, total } = buildTimeline();
  const duck = React.useMemo(() => duckCurve(acts, total, musicVolume), [total, musicVolume]);
  return (
    <AbsoluteFill>
      {acts.map((act) => {
        const Scene = SCENES[act.name];
        return (
          <Sequence key={act.name} from={act.from} durationInFrames={act.dur} name={act.name}>
            <Scene act={act} />
            {act.beats.map((b) => (
              <Sequence key={b.id} from={b.from} durationInFrames={b.dur} name={b.id} premountFor={45}>
                {b.hasAudio && <Audio src={staticFile(`vo/${b.id}.mp3`)} pauseWhenBuffering />}
                {captions && !NO_CAPTIONS.has(act.name) && <Captions beat={b} tone={NIGHT.has(act.name) ? 'night' : 'cream'} />}
              </Sequence>
            ))}
          </Sequence>
        );
      })}
      {music && <Audio src={staticFile(music)} volume={(f) => duck[Math.min(f, total)]} pauseWhenBuffering />}
    </AbsoluteFill>
  );
};
