import React from 'react';
import { C, F } from '../brand';

// Path copied from dashboard/src/assets/logos/squiggle.svg — "starts as a wave (speech), smooths into a line (writing)".
export const SQUIGGLE_D = 'M10 50 C 20 25, 30 25, 40 50 S 50 75, 60 50 C 65 40, 75 45, 90 45';
export const SQUIGGLE_LEN = 112;

export const Squiggle: React.FC<{ size: number; draw?: number; stroke?: number }> = ({ size, draw = 1, stroke = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" style={{ overflow: 'visible' }}>
    <defs>
      <linearGradient id="sq" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#8B5CF6" />
      </linearGradient>
    </defs>
    <path d={SQUIGGLE_D} stroke="url(#sq)" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={SQUIGGLE_LEN} strokeDashoffset={SQUIGGLE_LEN * (1 - draw)} />
  </svg>
);

export const Wordmark: React.FC<{ size: number; color?: string; draw?: number; reveal?: number }> = ({ size, color = C.ink, draw = 1, reveal = 1 }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.12 }}>
    <Squiggle size={size * 1.25} draw={draw} />
    <div style={{
      fontFamily: F.sans, fontWeight: 700, fontSize: size, color, letterSpacing: -size * 0.03,
      clipPath: `inset(-20% ${100 - reveal * 100}% -20% 0)`, transform: `translateX(${(1 - reveal) * -20}px)`,
    }}>Foligo</div>
  </div>
);
