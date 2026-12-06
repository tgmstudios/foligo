import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';

export type SfxName = 'whoosh' | 'whooshBig' | 'riser' | 'shimmer' | 'pop' | 'click' | 'typing' | 'stamp' | 'dissolve' | 'ding' | 'tick';

/** Plays a sound effect at frame `at` (relative to the parent Sequence). Premounted so it never starts late. */
export const Sfx: React.FC<{ name: SfxName; at: number; volume?: number; dur?: number }> = ({ name, at, volume = 0.5, dur = 90 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={dur} premountFor={45} name={`sfx:${name}`}>
    <Audio src={staticFile(`audio/sfx/${name}.mp3`)} volume={volume} pauseWhenBuffering />
  </Sequence>
);
