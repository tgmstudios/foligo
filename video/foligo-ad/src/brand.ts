import { loadFont as loadDisplay } from '@remotion/google-fonts/BricolageGrotesque';
import { loadFont as loadMono } from '@remotion/google-fonts/DMMono';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const display = loadDisplay('normal', { weights: ['500', '700', '800'], subsets: ['latin'] });
const mono = loadMono('normal', { weights: ['400', '500'], subsets: ['latin'] });
const inter = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

// Flat, high-contrast fields. Indigo/violet come from the Foligo mark (dashboard/src/assets/logos/squiggle.svg).
export const C = {
  ink: '#0B0B10',
  white: '#FFFFFF',
  paper: '#F3F1EA',
  indigo: '#4F3FE6',
  violet: '#8B5CF6',
  mint: '#C8F169',
  coral: '#FF5A3C',
  dim: 'rgba(255,255,255,0.42)',
  inkDim: 'rgba(11,11,16,0.45)',
};
export const F = { display: display.fontFamily, mono: mono.fontFamily, sans: inter.fontFamily };
