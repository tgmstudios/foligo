import React from 'react';
import { Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { C } from '../brand';
import { cues, display, Field, K, mono, ramp } from '../kit';
import type { Act } from '../timeline';
import { captures, type Capture } from '../captures';
import { Sfx } from '../components/Sfx';

type Slot = { key: keyof typeof captures; label: string; url: string; from: number };

const Shot: React.FC<{ slot: Slot; local: number }> = ({ slot, local }) => {
  const cap = captures[slot.key] as Capture | undefined;
  if (!cap) {
    return (
      <div style={{ position: 'absolute', inset: 0, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <div style={mono(28, C.coral)}>[ CAPTURE PENDING ]</div>
        <div style={mono(34, C.inkDim)}>{slot.label}</div>
      </div>
    );
  }
  const z = cap.zoom;
  const s = z ? 1 + (z.scale - 1) * ramp(local, z.at, z.at + 14) : 1;
  const style: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', transform: `scale(${s})`, transformOrigin: z ? `${z.x}% ${z.y}%` : 'center' };
  return cap.kind === 'video'
    ? <OffthreadVideo src={staticFile(cap.src)} startFrom={cap.startFrom ?? 0} muted style={style} />
    : <Img src={staticFile(cap.src)} style={style} />;
};

export const Demo: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const [, b2, b3] = act.beats;
  const talk = q(0, /^talk$/, 0, 0.2);
  const hardest = q(0, /^hardest$/, 0, 0.7);
  const live = q(1, /^published$/, 0, 0.7);
  const resume = q(2, /^resume$/, 0, 0.25);
  const cover = q(2, /^cover$/, 0, 0.55);
  const goapply = q(2, /^go-apply$|^goapply$/, 0, 0.75);
  const slots: Slot[] = [
    { key: 'interview', label: 'AI interview', url: 'app.foligo.org', from: 0 },
    { key: 'content', label: 'generated write-up', url: 'app.foligo.org/studio', from: b2.from },
    { key: 'site', label: 'published portfolio', url: 'maya-chen.foligo.org', from: live - 6 },
    { key: 'resume', label: 'tailored resume', url: 'app.foligo.org/studio/resume', from: resume - 4 },
    { key: 'coverLetter', label: 'cover letter', url: 'app.foligo.org/studio/cover-letter', from: cover - 4 },
    { key: 'goapply', label: 'GoApply autofill', url: 'careers.greencity.example', from: goapply - 4 },
  ];
  const cur = [...slots].reverse().find((s) => f >= s.from)!;
  const step = f < b2.from ? 0 : f < b3.from ? 1 : 2;
  const frameIn = ramp(f, 0, 12);
  const tilt = (1 - frameIn) * 8;

  return (
    <Field color={C.paper}>
      {slots.map((s, i) => <Sfx key={s.key} name={i === 0 ? 'whoosh' : 'click'} at={s.from} volume={i === 0 ? 0.3 : 0.6} dur={20} />)}
      <Sfx name="pop" at={hardest} volume={0.35} />
      <Sfx name="ding" at={live} volume={0.3} />

      {/* left: what's happening, in big type */}
      <K at={0} kind="cut" style={{ left: 120, top: 120, ...mono(28, C.indigo) }}>{['01 / TALK', '02 / PUBLISH', '03 / APPLY'][step]}</K>
      {step === 0 && <K at={talk} style={{ left: 110, top: 190, ...display(150, C.ink) }}>Just<br />talk.</K>}
      {step === 1 && <K at={b2.from} style={{ left: 110, top: 190, ...display(150, C.ink) }}>Get the<br />story<br />back.</K>}
      {step === 1 && <K at={live} kind="pop" style={{ left: 120, top: 640, ...mono(34, C.ink), background: C.mint, padding: '10px 18px' }}>● live on the web</K>}
      {step === 2 && <K at={b3.from} style={{ left: 110, top: 190, ...display(150, C.ink) }}>Apply<br />with it.</K>}
      {step === 2 && (
        <>
          <K at={resume} kind="pop" style={{ left: 120, top: 520, ...mono(36, C.ink) }}>✓ resume bullets</K>
          <K at={cover} kind="pop" style={{ left: 120, top: 580, ...mono(36, C.ink) }}>✓ cover letter</K>
          <K at={goapply} kind="pop" style={{ left: 120, top: 640, ...mono(36, C.ink) }}>✓ GoApply autofill</K>
        </>
      )}

      {/* right: the real product, in a hard-edged frame */}
      <div style={{ position: 'absolute', left: 740, top: 150, width: 1060, height: 700, background: C.white, border: `3px solid ${C.ink}`, boxShadow: `18px 18px 0 ${C.ink}`, transform: `perspective(1600px) rotateY(${-tilt}deg) translateX(${(1 - frameIn) * 200}px)`, opacity: frameIn }}>
        <div style={{ height: 48, borderBottom: `3px solid ${C.ink}`, display: 'flex', alignItems: 'center', padding: '0 18px', ...mono(20, C.ink) }}>
          <span style={{ color: C.indigo, marginRight: 14 }}>●</span>{cur.url}
        </div>
        <div style={{ position: 'absolute', top: 51, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
          {slots.map((s, i) => {
            const end = slots[i + 1]?.from ?? act.dur;
            return (
              <Sequence key={s.key} from={s.from} durationInFrames={Math.max(1, end - s.from)} layout="none">
                <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${100 - ramp(f, s.from, s.from + 8) * 100}% 0 0)` }}>
                  <Shot slot={s} local={f - s.from} />
                </div>
              </Sequence>
            );
          })}
        </div>
      </div>

      {/* the interviewer's question */}
      <K at={hardest - 6} until={b2.from - 2} kind="pop" style={{ left: 110, top: 540, width: 560, ...display(50, C.white, { lineHeight: 1.05, letterSpacing: '-0.02em', whiteSpace: 'normal' }), background: C.indigo, padding: '24px 28px' }}>
        “What was the hardest part, and how did you handle it?”
      </K>
    </Field>
  );
};
