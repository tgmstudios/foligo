import script from '../script.json';
import vo from './vo-manifest.json';

export const FPS = 30;
export const W = 1920;
export const H = 1080;
const LEAD_IN = 0.4; // seconds of picture before the first word
const TAIL = 0.4;

type Line = { id: string; act: string; text: string; say?: string; hold?: number };
type Word = { w: string; start: number; end: number };
type VoEntry = { duration: number; words: Word[] };
const manifest = vo as unknown as Record<string, VoEntry | undefined>;

export type Beat = {
  id: string; text: string;
  from: number;          // frame, relative to its act
  dur: number;           // frames incl. hold
  speech: number;        // frames of speech
  hasAudio: boolean;
  words: Word[];         // seconds relative to beat start (real or estimated)
};
export type Act = { name: string; from: number; dur: number; beats: Beat[] };

const estimateWords = (text: string): Word[] => {
  // ~2.6 words/s, matching a lively ad read; replaced by real timings once VO exists.
  const tokens = text.split(/\s+/).filter(Boolean);
  return tokens.map((w, i) => ({ w, start: i / 2.6, end: (i + 0.9) / 2.6 }));
};

export function buildTimeline() {
  const acts: Act[] = [];
  let t = LEAD_IN * FPS;
  for (const line of script as Line[]) {
    const real = manifest[line.id];
    const words = real?.words ?? estimateWords(line.text);
    const speechSec = real?.duration ?? words[words.length - 1].end;
    const speech = Math.ceil(speechSec * FPS);
    const dur = speech + Math.round((line.hold ?? 0.12) * FPS);
    let act = acts[acts.length - 1];
    if (!act || act.name !== line.act) {
      act = { name: line.act, from: Math.round(t) - (acts.length === 0 ? LEAD_IN * FPS : 0), dur: 0, beats: [] };
      acts.push(act);
    }
    act.beats.push({ id: line.id, text: line.text, from: Math.round(t) - act.from, dur, speech, hasAudio: !!real, words });
    t += dur;
  }
  for (let i = 0; i < acts.length; i++) {
    const next = acts[i + 1];
    acts[i].dur = (next ? next.from : Math.round(t + TAIL * FPS)) - acts[i].from;
  }
  return { acts, total: Math.round(t + TAIL * FPS) };
}

/** Frame (relative to beat start) at which the first word matching `re` begins; fallback fraction otherwise. */
export function wordFrame(beat: Beat, re: RegExp, fallbackFraction: number) {
  const w = beat.words.find((x) => re.test(x.w));
  return Math.round(w ? w.start * FPS : beat.speech * fallbackFraction);
}
