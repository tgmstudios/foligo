import React from 'react';
import { useCurrentFrame } from 'remotion';
import { F } from '../brand';
import { FPS, type Beat } from '../timeline';

/** Phrase-level captions driven by word timings (real or estimated). */
export const Captions: React.FC<{ beat: Beat; tone: 'night' | 'cream' }> = ({ beat, tone }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const display = beat.text.split(/\s+/).filter(Boolean);
  const timings = beat.words;
  // Pair displayed words with timings by index (say-text may differ slightly; clamp).
  const words = display.map((w, i) => ({ ...timings[Math.min(i, timings.length - 1)], w }));
  const chunks: typeof words[] = [];
  let cur: typeof words = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 7 || /[.?!:”]$/.test(w.w)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  const active = chunks.find((c, i) => t < (chunks[i + 1]?.[0].start ?? Infinity) && t >= c[0].start - 0.15);
  if (!active || t > beat.dur / FPS) return null;
  return (
    <div style={{ position: 'absolute', bottom: 54, width: '100%', display: 'flex', justifyContent: 'center' }}>
      <div style={{
        fontFamily: F.sans, fontWeight: 600, fontSize: 34, lineHeight: 1.3, padding: '10px 22px', borderRadius: 14,
        color: tone === 'night' ? '#FFFFFF' : '#0B0B10',
        background: tone === 'night' ? 'rgba(10,12,22,0.55)' : 'rgba(255,255,255,0.78)',
        boxShadow: tone === 'night' ? 'none' : '0 6px 24px rgba(30,34,53,0.08)', maxWidth: 1300, textAlign: 'center',
      }}>
        {active.map((w, i) => (
          <span key={i} style={{ opacity: t >= w.start - 0.05 ? 1 : 0.45 }}>{w.w}{' '}</span>
        ))}
      </div>
    </div>
  );
};
