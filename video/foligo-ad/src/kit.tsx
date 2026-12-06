import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, Easing } from 'remotion';
import { C, F } from './brand';
import { FPS, type Act, type Beat } from './timeline';

// ---------- timing ----------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9$.'-]/g, '').replace(/^[.'-]+|[.'-]+$/g, '');

/** Cue finder for an act: frame (relative to the act) when word `re` is spoken in beat `bi`. */
export const cues = (act: Act) => (bi: number, re: RegExp, nth = 0, fallback = 0.5): number => {
  const b: Beat = act.beats[bi];
  const hits = b.words.filter((w) => re.test(norm(w.w)));
  const w = hits[nth];
  return b.from + Math.round(w ? w.start * FPS : b.speech * fallback);
};

// ---------- field ----------
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0.6 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
)}")`;

/** Flat colour field + animated film grain. */
export const Field: React.FC<{ color: string; children?: React.ReactNode }> = ({ color, children }) => {
  const f = useCurrentFrame();
  const dark = color === C.ink || color === C.indigo;
  return (
    <AbsoluteFill style={{ background: color, overflow: 'hidden' }}>
      {children}
      <AbsoluteFill style={{ backgroundImage: GRAIN, backgroundPosition: `${(f * 37) % 220}px ${(f * 53) % 220}px`, opacity: dark ? 0.09 : 0.07, mixBlendMode: dark ? 'screen' : 'multiply', pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

// ---------- kinetic type ----------
type KProps = {
  at: number; until?: number; kind?: 'slam' | 'rise' | 'pop' | 'type' | 'cut';
  style?: React.CSSProperties; children: React.ReactNode;
};
/** A piece of type that enters at `at` and (optionally) leaves at `until`. Positioned absolutely via style. */
export const K: React.FC<KProps> = ({ at, until, kind = 'slam', style, children }) => {
  const f = useCurrentFrame();
  if (f < at || (until !== undefined && f >= until + 6)) return null;
  const p = spring({ frame: f - at, fps: FPS, config: { damping: 15, stiffness: 240, mass: 0.55 } });
  const out = until === undefined ? 0 : interpolate(f, [until, until + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) });
  let t: React.CSSProperties = {};
  if (kind === 'slam') t = { transform: `scale(${1.35 - p * 0.35})`, opacity: Math.min(1, p * 3) };
  if (kind === 'pop') t = { transform: `scale(${0.6 + p * 0.4}) rotate(${(1 - p) * -6}deg)`, opacity: Math.min(1, p * 2) };
  if (kind === 'cut') t = {};
  const base: React.CSSProperties = { position: 'absolute', transformOrigin: 'left center', ...style };
  const exit: React.CSSProperties = out ? { opacity: 1 - out, translate: `0 ${-out * 30}px` } : {};
  if (kind === 'rise') {
    return (
      <div style={{ ...base, overflow: 'hidden', padding: '0 0.14em 0.1em 0', ...exit }}>
        <div style={{ transform: `translateY(${(1 - p) * 105}%)` }}>{children}</div>
      </div>
    );
  }
  if (kind === 'type' && typeof children === 'string') {
    const n = Math.floor(interpolate(f - at, [0, children.length * 1.5], [0, children.length], { extrapolateRight: 'clamp' }));
    return <div style={{ ...base, ...exit }}>{children.slice(0, n)}<span style={{ opacity: Math.floor(f / 8) % 2 ? 0 : 1 }}>▍</span></div>;
  }
  // a caller's opacity (e.g. a fade-out) multiplies with the entrance/exit animation instead of being replaced
  const o = (Number(style?.opacity ?? 1)) * (t.opacity === undefined ? 1 : Number(t.opacity)) * (exit.opacity === undefined ? 1 : Number(exit.opacity));
  return <div style={{ ...base, ...t, ...exit, opacity: o }}>{children}</div>;
};

export const display = (size: number, color: string, extra: React.CSSProperties = {}): React.CSSProperties => ({
  fontFamily: F.display, fontWeight: 800, fontSize: size, lineHeight: 0.9, letterSpacing: '-0.045em', color, whiteSpace: 'nowrap', ...extra,
});
export const mono = (size: number, color: string, extra: React.CSSProperties = {}): React.CSSProperties => ({
  fontFamily: F.mono, fontWeight: 500, fontSize: size, letterSpacing: '0.02em', color, whiteSpace: 'nowrap', ...extra,
});

// ---------- the line ----------
/**
 * One continuous line used through the film: flat (time) → waveform (talking) → Foligo squiggle (writing).
 * draw: 0..1 how much is drawn · wave: 0..1 waveform energy · morph: 0..1 toward the logo shape.
 */
export const TheLine: React.FC<{ x0: number; x1: number; y: number; draw?: number; wave?: number; morph?: number; amp?: number; width?: number; color?: string; gradient?: boolean }> = ({ x0, x1, y, draw = 1, wave = 0, morph = 0, amp = 150, width = 10, color = C.white, gradient = false }) => {
  const f = useCurrentFrame();
  const N = 260;
  const pts: string[] = [];
  const W = x1 - x0;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    if (u > draw) break;
    const env = Math.pow(Math.sin(Math.PI * u), 0.8);
    const jit = 0.45 + 0.55 * Math.abs(Math.sin(f * 0.23 + u * 41) * Math.cos(f * 0.11 + u * 17));
    const yw = amp * env * jit * Math.sin(2 * Math.PI * 16 * u + f * 0.5);
    const L = 0.62; // logo: one rise-and-fall over the first 62%, then a gentle tail
    const ys = u < L ? -W * 0.19 * Math.sin((2 * Math.PI * u) / L) : -W * 0.07 * ((u - L) / (1 - L));
    const yy = (yw * wave) * (1 - morph) + ys * morph;
    pts.push(`${(x0 + u * W).toFixed(1)},${(y + yy).toFixed(1)}`);
  }
  if (pts.length < 2) return null;
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <linearGradient id="lineGrad" gradientUnits="userSpaceOnUse" x1={x0} y1={0} x2={x1} y2={0}>
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <polyline points={pts.join(' ')} fill="none" stroke={gradient ? 'url(#lineGrad)' : color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const ramp = (f: number, a: number, b: number, ease = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
export const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
