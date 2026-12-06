import React from 'react';
import { Composition } from 'remotion';
import { FoligoAd, type VideoProps } from './Video';
import { buildTimeline, FPS, W, H } from './timeline';

export const Root: React.FC = () => (
  <Composition
    id="FoligoAd"
    component={FoligoAd as React.FC<Record<string, unknown>>}
    width={W} height={H} fps={FPS}
    durationInFrames={buildTimeline().total}
    defaultProps={{ captions: false, music: 'audio/music/bed.mp3', musicVolume: 0.2 } satisfies VideoProps}
  />
);
