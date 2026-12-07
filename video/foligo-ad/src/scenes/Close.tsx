import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { C, F } from '../brand';
import { cues, display, Field, K, mono, ramp } from '../kit';
import { FPS, type Act } from '../timeline';
import { Sfx } from '../components/Sfx';
import { Squiggle } from '../components/Logo';

/** "Tell it once. Use it everywhere." — one line splits into three outputs. */
export const OneToMany: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const every = q(0, /^everywhere$/, 0, 0.7);
  const outs = ['Portfolio', 'Resume', 'Applications'];
  const ys = [230, 520, 810];
  const trunk = ramp(f, 2, 14);
  return (
    <Field color={C.ink}>
      <Sfx name="whoosh" at={every - 6} volume={0.35} />
      {outs.map((_, i) => <Sfx key={i} name="pop" at={every + i * 4} volume={0.3} dur={20} />)}
      <K at={0} style={{ left: 110, top: 380, ...display(150, C.white) }}>Tell it</K>
      <K at={0} style={{ left: 110, top: 520, ...display(150, C.mint) }}>once.</K>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <line x1={700} y1={520} x2={700 + 300 * trunk} y2={520} stroke={C.white} strokeWidth={8} strokeLinecap="round" />
        {ys.map((y, i) => {
          const p = ramp(f, every - 8 + i * 4, every + 6 + i * 4);
          return <path key={y} d={`M1000 520 C 1100 520, 1060 ${y}, 1150 ${y}`} fill="none" stroke={C.white} strokeWidth={8} strokeLinecap="round" strokeDasharray={600} strokeDashoffset={600 * (1 - p)} />;
        })}
      </svg>
      {outs.map((o, i) => <K key={o} at={every + i * 4} kind="rise" style={{ left: 1180, top: ys[i] - 60, ...display(104, i === 2 ? C.mint : C.white) }}>{o}</K>)}
      <K at={every} kind="cut" style={{ left: 120, top: 700, ...mono(30, C.dim) }}>use it everywhere →</K>
    </Field>
  );
};

/** Prices as giant type on a mint field. */
export const Pricing: React.FC<{ act: Act }> = ({ act }) => {
  const q = cues(act);
  const rows = [
    { at: q(0, /^free$/, 0, 0.02), label: 'START', price: '$0', note: 'free plan' },
    { at: q(0, /^student$/, 0, 0.3), label: 'STUDENT', price: '$14', note: '/mo — everything' },
    { at: q(0, /^done$/, 0, 0.7), label: 'IDLE HOSTING', price: '$1.50', note: '/mo — keep it live' },
  ];
  return (
    <Field color={C.mint}>
      {rows.map((r, i) => <Sfx key={i} name="stamp" at={r.at} volume={0.3} dur={25} />)}
      {rows.map((r, i) => (
        <React.Fragment key={r.label}>
          <K at={r.at} kind="cut" style={{ left: 120, top: 150 + i * 290, ...mono(30, C.ink) }}>{r.label}</K>
          <K at={r.at} style={{ left: 110, top: 190 + i * 290, ...display(230, C.ink) }}>{r.price}</K>
          <K at={r.at + 4} kind="rise" style={{ left: 900, top: 300 + i * 290, ...display(80, C.ink, { fontWeight: 500 }) }}>{r.note}</K>
        </React.Fragment>
      ))}
    </Field>
  );
};

/** UNFOLD5 flips in like a departures board; the $5 stamp lands. */
export const Offer: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const code = q(0, /^unfold$/, 0, 0.3) - 4;
  const dollars = q(0, /^dollars$/, 0, 0.85) - 8;
  const stamp = spring({ frame: f - dollars, fps: FPS, config: { damping: 11, stiffness: 300, mass: 0.6 } });
  const shake = f >= dollars && f < dollars + 8 ? Math.sin(f * 9) * (8 - (f - dollars)) * 1.5 : 0;
  return (
    <Field color={C.ink}>
      <Sfx name="whoosh" at={0} volume={0.3} />
      {'UNFOLD5'.split('').map((_, i) => <Sfx key={i} name="tick" at={code + i * 3} volume={0.3} dur={12} />)}
      <Sfx name="stamp" at={dollars} volume={0.6} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
        <K at={0} kind="cut" style={{ left: 130, top: 200, ...mono(34, C.dim) }}>LAUNCH OFFER — USE CODE</K>
        <div style={{ position: 'absolute', left: 120, top: 270, display: 'flex', gap: 14, perspective: 900 }}>
          {'UNFOLD5'.split('').map((ch, i) => {
            const p = ramp(f, code + i * 3, code + i * 3 + 7);
            return (
              <div key={i} style={{ width: 170, height: 240, background: '#1C1C26', display: 'flex', alignItems: 'center', justifyContent: 'center', ...display(200, C.white, { lineHeight: 1 }), transform: `rotateX(${(1 - p) * -100}deg)`, transformOrigin: 'top', opacity: p > 0 ? 1 : 0, borderBottom: `4px solid ${C.ink}` }}>{ch}</div>
            );
          })}
        </div>
        <K at={code + 24} kind="rise" style={{ left: 130, top: 580, ...display(110, C.white, { fontWeight: 500 }) }}>first month of Student:</K>
        {f >= dollars && (
          <div style={{ position: 'absolute', left: 1230, top: 560, width: 440, height: 440, borderRadius: 220, background: C.mint, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${interpolate(stamp, [0, 1], [2.2, 1])}) rotate(${-12 + stamp * 4}deg)`, opacity: Math.min(1, stamp * 3) }}>
            <div style={display(230, C.ink, { lineHeight: 0.85 })}>$5</div>
            <div style={mono(30, C.ink)}>then $14/mo</div>
          </div>
        )}
      </div>
    </Field>
  );
};

export const End: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const org = q(0, /^org$/, 0, 0.25) - 10;
  const story = q(0, /^your$/, 0, 0.45);
  const once = q(0, /^tell$/, 0, 0.75);
  return (
    <Field color={C.indigo}>
      <Sfx name="whoosh" at={0} volume={0.3} />
      <Sfx name="ding" at={once} volume={0.3} />
      <div style={{ position: 'absolute', left: 120, top: 110, display: 'flex', alignItems: 'center', gap: 18, opacity: ramp(f, 0, 6) }}>
        <div style={{ filter: 'brightness(0) invert(1)' }}><Squiggle size={110} /></div>
        <div style={{ fontFamily: F.sans, fontWeight: 800, fontSize: 84, color: C.white, letterSpacing: '-0.04em' }}>Foligo</div>
      </div>
      <K at={Math.max(0, org)} style={{ left: 110, top: 330, ...display(250, C.mint) }}>foligo.org</K>
      <K at={story} kind="rise" style={{ left: 120, top: 640, ...display(110, C.white, { fontWeight: 500 }) }}>Your work has a story.</K>
      <K at={once} kind="rise" style={{ left: 120, top: 770, ...display(110, C.white) }}>Tell it once.</K>
      <div style={{ position: 'absolute', right: 120, bottom: 110, background: C.white, padding: 22, opacity: ramp(f, 8, 16) }}>
        <Img src={staticFile('brand/qr.svg')} style={{ width: 230, height: 230, display: 'block' }} />
        <div style={{ ...mono(22, C.ink), marginTop: 12, textAlign: 'center' }}>code UNFOLD5</div>
      </div>
    </Field>
  );
};

/** "That's your portfolio, resume, cover letters, and application autofill … less than a coffee a week." */
export const Value: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const items = [
    { at: q(0, /^portfolio$/, 0, 0.1), label: 'Portfolio' },
    { at: q(0, /^resume$/, 0, 0.17), label: 'Resume' },
    { at: q(0, /^cover$/, 0, 0.24), label: 'Cover letters' },
    { at: q(0, /^autofill/, 0, 0.36), label: 'Autofill' },
  ];
  const one = q(0, /^one$/, 0, 0.55);
  const coffee = q(0, /^coffee$/, 0, 0.85) - 6;
  const bracket = ramp(f, one - 4, one + 8);
  return (
    <Field color={C.paper}>
      {items.map((it, i) => <Sfx key={i} name="pop" at={it.at} volume={0.28} dur={20} />)}
      <Sfx name="whoosh" at={one - 4} volume={0.3} />
      <Sfx name="stamp" at={coffee} volume={0.4} dur={25} />
      <K at={0} kind="cut" style={{ left: 120, top: 120, ...mono(30, C.inkDim) }}>STUDENT PLAN INCLUDES</K>
      {items.map((it, i) => (
        <React.Fragment key={it.label}>
          <K at={it.at} kind="pop" style={{ left: 120, top: 210 + i * 150, width: 72, height: 72, borderRadius: 36, background: C.indigo, display: 'flex', alignItems: 'center', justifyContent: 'center', ...display(46, C.white, { lineHeight: 1 }) }}>✓</K>
          <K at={it.at} kind="rise" style={{ left: 220, top: 200 + i * 150, ...display(104, C.ink) }}>{it.label}</K>
        </React.Fragment>
      ))}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d="M 1010 220 C 1060 220, 1060 220, 1060 300 L 1060 590 C 1060 670, 1060 670, 1010 670" fill="none" stroke={C.ink} strokeWidth={7} strokeLinecap="round" strokeDasharray={620} strokeDashoffset={620 * (1 - bracket)} />
        <line x1={1060} y1={445} x2={1060 + 60 * bracket} y2={445} stroke={C.ink} strokeWidth={7} strokeLinecap="round" />
      </svg>
      <K at={one} kind="rise" style={{ left: 1150, top: 395, ...display(96, C.indigo) }}>one conversation</K>
      <K at={coffee} kind="cut" style={{ left: 120, top: 790, ...mono(30, C.inkDim) }}>$14/MO ≈</K>
      <K at={coffee} style={{ left: 110, top: 835, ...display(130, C.ink) }}>$3.23/week</K>
      <K at={coffee + 6} kind="rise" style={{ left: 1150, top: 870, ...display(72, C.ink, { fontWeight: 500 }) }}>less than a coffee.</K>
    </Field>
  );
};
