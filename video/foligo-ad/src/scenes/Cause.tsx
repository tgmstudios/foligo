import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C } from '../brand';
import { cues, display, Field, K, mono, ramp, TheLine } from '../kit';
import type { Act } from '../timeline';
import { Sfx } from '../components/Sfx';

// The line sits here in both the cause and the reveal, so the cut between them is seamless.
export const LINE = { x0: 140, x1: 1780, y: 640 };
const MONTHS = ['MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR'];

export const Cause: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const [, b2] = act.beats;
  const nobody = q(0, /^nobody$/, 0, 0.2);
  const fresh = q(0, /^fresh$/, 0, 0.35);
  const portfolio = q(0, /^portfolio$/, 0, 0.45);
  const hunting = q(0, /^hunting$/, 0, 0.7);
  const gone = q(0, /^gone$/, 0, 0.95);
  const hard = q(1, /^hard$/, 0, 0.35);
  const talking = q(1, /^talking$/, 0, 0.5);
  const easy = q(1, /^easy$/, 0, 0.9);

  const draw = ramp(f, nobody, hunting);
  const wave = ramp(f, talking, talking + 14);
  const timeline = f < b2.from;

  return (
    <Field color={C.ink}>
      <Sfx name="whoosh" at={0} volume={0.3} />
      {MONTHS.map((_, i) => i % 2 === 0 && <Sfx key={i} name="tick" at={nobody + ((hunting - nobody) * i) / MONTHS.length} volume={0.25} dur={15} />)}
      <Sfx name="pop" at={portfolio} volume={0.3} />
      <Sfx name="pop" at={portfolio + 8} volume={0.3} />
      <Sfx name="dissolve" at={gone - 4} volume={0.4} />
      <Sfx name="typing" at={b2.from + 2} volume={0.2} dur={20} />
      <Sfx name="riser" at={talking - 6} volume={0.7} />

      {/* headline swaps word-by-word */}
      <K at={0} until={nobody - 1} style={{ left: 130, top: 170, ...display(170, C.white) }}>Your work was good.</K>
      <K at={nobody} until={gone - 1} style={{ left: 130, top: 140, ...display(150, C.white) }}>Nobody captured it</K>
      <K at={fresh} until={gone - 1} style={{ left: 130, top: 290, ...display(150, C.mint) }}>while it was fresh.</K>
      <K at={gone} until={b2.from - 1} style={{ left: 130, top: 200, ...display(190, C.coral) }}>the story’s gone.</K>

      {/* time passing along the line */}
      {timeline && (
        <>
          <K at={nobody} kind="cut" style={{ left: LINE.x0 - 10, top: LINE.y + 40, ...mono(28, C.mint) }}>project ends ●</K>
          {MONTHS.map((m, i) => {
            const u = (i + 1) / (MONTHS.length + 1);
            const at = nobody + (hunting - nobody) * u;
            const fadeMonth = 1 - ramp(f, gone - 8, gone + 6) * 0.8;
            return <K key={m} at={at} kind="pop" style={{ left: LINE.x0 + u * (LINE.x1 - LINE.x0) - 24, top: LINE.y - 60, ...mono(26, C.dim, { opacity: fadeMonth }) }}>{m}</K>;
          })}
          <K at={portfolio - 6} kind="cut" style={{ left: LINE.x1 - 200, top: LINE.y + 40, ...mono(28, C.white) }}>● job search</K>
          <K at={portfolio} kind="pop" style={{ left: LINE.x1 - 380, top: LINE.y + 120, ...mono(32, C.ink), background: C.white, padding: '10px 18px' }}>portfolio sites</K>
          <K at={portfolio + 8} kind="pop" style={{ left: LINE.x1 - 340, top: LINE.y + 190, ...mono(32, C.ink), background: C.white, padding: '10px 18px' }}>resume tools</K>
          <K at={portfolio + 14} kind="cut" style={{ left: LINE.x1 - 380, top: LINE.y + 270, ...mono(24, C.dim) }}>↑ show up here. too late.</K>
        </>
      )}

      {/* writing vs talking */}
      {!timeline && (
        <>
          <K at={b2.from} until={talking - 1} kind="type" style={{ left: 130, top: 200, ...display(150, C.white) }}>Writing about yourself</K>
          <K at={hard} until={talking - 1} style={{ left: 130, top: 360, ...display(150, C.coral) }}>is hard.</K>
          <K at={talking} style={{ left: 130, top: 170, ...display(150, C.white) }}>Talking about it?</K>
          <K at={easy} style={{ left: 130, top: 790, ...display(220, C.mint) }}>Easy.</K>
        </>
      )}

      <TheLine {...LINE} draw={timeline ? draw : 1} wave={wave} amp={170} color={f >= talking ? C.mint : C.white} width={8} />
    </Field>
  );
};
