import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, F } from '../brand';
import { cues, Field, K, mono, ramp, TheLine } from '../kit';
import type { Act } from '../timeline';
import { Sfx } from '../components/Sfx';
import { LINE } from './Cause';

// Final logo geometry: the squiggle sits left of the wordmark.
const LOGO = { x0: 470, x1: 700, y: 560 };

export const Reveal: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const name = q(0, /^foleego/, 0, 0.45);
  const m = ramp(f, 0, 14);
  const x0 = LINE.x0 + (LOGO.x0 - LINE.x0) * m;
  const x1 = LINE.x1 + (LOGO.x1 - LINE.x1) * m;
  const y = LINE.y + (LOGO.y - LINE.y) * m;
  const flash = 1 - ramp(f, 0, 8);
  return (
    <Field color={C.indigo}>
      <Sfx name="whooshBig" at={0} volume={0.3} />
      <Sfx name="shimmer" at={name} volume={0.4} />
      <TheLine x0={x0} x1={x1} y={y} wave={1 - m} morph={m} amp={170} width={8 + m * 26} color={C.white} />
      <K at={Math.max(name, 12)} kind="rise" style={{ left: 760, top: 440, fontFamily: F.sans, fontWeight: 800, fontSize: 230, lineHeight: 1, letterSpacing: '-0.04em', color: C.white }}>Foligo</K>
      <K at={name + 16} kind="cut" style={{ left: 775, top: 720, ...mono(34, C.mint) }}>your work, told once.</K>
      <div style={{ position: 'absolute', inset: 0, background: C.white, opacity: flash * 0.85 }} />
    </Field>
  );
};
