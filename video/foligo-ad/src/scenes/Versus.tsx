import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C } from '../brand';
import { cues, display, Field, K, mono, ramp, TheLine } from '../kit';
import type { Act } from '../timeline';
import { Sfx } from '../components/Sfx';

/** "Resume builders make you write it all yourself. Foligo interviews you…": a blank page vs a waveform. */
export const Versus: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const write = q(0, /^write$/, 0, 0.15);
  const foligo = q(0, /^foleego$/, 0, 0.38) - 4;
  const story = q(0, /^story$/, 0, 0.8);
  const wipe = ramp(f, foligo, foligo + 10);
  const dim = 1 - 0.55 * wipe;
  const caret = Math.floor(f / 9) % 2 ? 0 : 1;
  return (
    <Field color={C.paper}>
      <Sfx name="whoosh" at={foligo - 2} volume={0.35} />
      <Sfx name="pop" at={story} volume={0.3} dur={20} />

      {/* left: the blank page */}
      <div style={{ position: 'absolute', inset: 0, opacity: dim }}>
        <K at={0} kind="cut" style={{ left: 120, top: 150, ...mono(30, C.inkDim) }}>RESUME BUILDERS</K>
        <K at={write} kind="rise" style={{ left: 110, top: 210, ...display(96, C.ink) }}>You write</K>
        <K at={write + 4} kind="rise" style={{ left: 110, top: 310, ...display(96, C.ink) }}>it all yourself.</K>
        <div style={{ position: 'absolute', left: 120, top: 480, width: 620, height: 400, background: C.white, border: '2px solid rgba(11,11,16,0.12)', borderRadius: 10, padding: 40, opacity: ramp(f, 2, 10) }}>
          {[0.7, 0.92, 0.55].map((w, i) => <div key={i} style={{ height: 18, width: `${w * 100}%`, background: 'rgba(11,11,16,0.08)', borderRadius: 9, marginBottom: 26 }} />)}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 30 }}>
            <div style={mono(30, C.inkDim)}>Describe your project…</div>
            <div style={{ width: 3, height: 38, background: C.ink, opacity: caret }} />
          </div>
        </div>
      </div>

      {/* right: Foligo panel wipes in */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 960 + 960 * (1 - wipe), width: 960, background: C.indigo, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, left: -960 }}>
          {wipe > 0 && <TheLine x0={1060} x1={1800} y={560} wave={1} amp={95} width={9} color={C.white} />}
        </div>
      </div>
      {wipe > 0 && (
        <>
          <K at={foligo + 2} kind="cut" style={{ left: 1060, top: 150, ...mono(30, C.mint) }}>FOLIGO</K>
          <K at={foligo + 6} kind="rise" style={{ left: 1050, top: 210, ...display(96, C.white) }}>It interviews you.</K>
          <K at={story} kind="rise" style={{ left: 1050, top: 700, ...display(88, C.mint) }}>Your real story,</K>
          <K at={story + 5} kind="rise" style={{ left: 1050, top: 795, ...display(88, C.mint) }}>in your words.</K>
        </>
      )}
    </Field>
  );
};
