import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C } from '../brand';
import { cues, display, Field, K, mono, ramp, rnd } from '../kit';
import type { Act } from '../timeline';
import { Sfx } from '../components/Sfx';

const TITLE = 'Campus Food Rescue';
// Discipline-neutral details that "fill your head" right after a project.
const NOTES = [
  '300 survey responses', 'pilot #1: zero sign-ups', 'dining staff mtg — tues 7am', 'waste down 18%',
  'pitch deck v7', '“good pivot.” — prof. alvarez', 'team of 4 · 12 weeks', 'budget: $400',
  'presented to the board', 'what I’d do differently', 'the spreadsheet that saved us', 'week 9: almost quit',
];
const NOTE_POS = [
  [120, 150], [1120, 120], [1180, 290], [140, 740], [700, 900], [1240, 860],
  [600, 230], [1440, 690], [140, 290], [560, 120], [480, 690], [1000, 700],
];

export const Problem: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const [, b2, b3] = act.beats;

  const best = q(0, /^best$/, 0, 0.12);
  const worked = q(0, /^worked$/, 0, 0.2);
  const year = q(0, /^year$/, 0, 0.27);
  const project = q(0, /^project$/, 0, 0.33);
  const late = q(0, /^late$/, 0, 0.55);
  const every = q(0, /^every$/, 0, 0.85);
  const gist = q(1, /^gist$/, 0, 0.8);
  const tell = q(2, /^tell$/, 0, 0.25);
  const proud = q(2, /^proud$/, 0, 0.45);
  const and = q(2, /and$/, 0, 0.6);
  const title = q(2, /^title$/, 0, 0.9);

  // How much is forgotten: 0 before "a semester later", 0.6 during it, 1 by interview day.
  const forget = f < b3.from ? ramp(f, b2.from, b2.from + 30) * 0.6 : 0.6 + ramp(f, b3.from, tell) * 0.4;
  const whiteCut = f >= tell && f < and; // the interviewer's question on a white field

  return (
    <Field color={whiteCut ? C.white : C.ink}>
      <Sfx name="tick" at={best} volume={0.4} />
      <Sfx name="tick" at={worked} volume={0.35} />
      <Sfx name="tick" at={year} volume={0.45} />
      <Sfx name="whoosh" at={project - 3} volume={0.3} />
      {NOTES.map((_, i) => i % 3 === 0 && <Sfx key={i} name="pop" at={every + i * 2} volume={0.18} dur={20} />)}
      <Sfx name="dissolve" at={b2.from} volume={0.45} />
      <Sfx name="stamp" at={tell} volume={0.35} />
      <Sfx name="dissolve" at={and - 6} volume={0.4} />

      {/* "the best thing / you worked on / this year." */}
      <K at={0} until={project - 2} kind="cut" style={{ left: 140, top: 120, ...mono(28, C.dim) }}>// think about</K>
      <K at={best} until={project - 2} style={{ left: 130, top: 220, ...display(210, C.white) }}>the best thing</K>
      <K at={worked} until={project - 2} style={{ left: 130, top: 420, ...display(210, C.white) }}>you worked on</K>
      <K at={year} until={project - 2} style={{ left: 130, top: 620, ...display(210, C.mint) }}>this year.</K>

      {/* The project, and everything you remember about it */}
      {f >= project && f < tell && (
        <>
          <K at={project} kind="cut" style={{ left: 140, top: 400, ...mono(26, C.mint) }}>PROJECT_04 · SENIOR CAPSTONE</K>
          <K at={project} kind="rise" style={{ left: 130, top: 440, ...display(170, C.white) }}>{TITLE}</K>
          <K at={late} until={every} kind="pop" style={{ left: 1300, top: 660, ...mono(64, C.mint) }}>02:14 AM ✓</K>
          {NOTES.map((n, i) => {
            const [x, y] = NOTE_POS[i];
            const th = y > 600 ? rnd(i) * 0.35 : 0.3 + rnd(i) * 0.6; // notes under “just the gist” fade first
            const gone = ramp(forget, th, th + 0.08, (t) => t);
            return (
              <K key={n} at={every + i * 2} kind="pop" style={{
                left: x, top: y, ...mono(30, C.white), padding: '8px 14px', border: `2px solid rgba(255,255,255,${0.7 * (1 - gone)})`,
                rotate: `${(rnd(i + 7) - 0.5) * 8}deg`, opacity: 1 - gone,
                translate: `${gone * (rnd(i + 2) - 0.5) * 200}px ${-gone * 80}px`,
              }}>{n}</K>
            );
          })}
          <K at={b2.from} until={b3.from - 6} kind="cut" style={{ right: 120, top: 50, ...mono(30, C.coral) }}>+ 1 SEMESTER</K>
          <K at={gist - 4} until={b3.from} style={{ left: 120, top: 700, ...display(230, 'transparent', { WebkitTextStroke: `3px ${C.white}` }) }}>just the gist.</K>
          <K at={b3.from} kind="cut" style={{ right: 120, top: 50, ...mono(30, C.coral) }}>+ 1 YEAR · INTERVIEW DAY</K>
        </>
      )}

      {/* The question, on a white field */}
      {whiteCut && (
        <>
          <K at={tell} kind="cut" style={{ left: 140, top: 150, ...mono(30, C.inkDim) }}>INTERVIEWER:</K>
          <K at={tell} style={{ left: 130, top: 260, ...display(190, C.ink) }}>“Tell me about</K>
          <K at={tell + 8} style={{ left: 130, top: 450, ...display(190, C.ink) }}>a project you’re</K>
          <K at={proud} style={{ left: 130, top: 640, ...display(190, C.indigo) }}>proud of.”</K>
        </>
      )}

      {/* All that's left */}
      {f >= and && (
        <>
          <K at={and} kind="cut" style={{ left: 0, right: 0, top: 500, textAlign: 'center', ...display(84, C.white) }}>{TITLE}</K>
          <K at={title + 4} kind="cut" style={{ left: 0, right: 0, top: 620, textAlign: 'center', ...mono(28, C.dim) }}>…that’s all you’ve got.</K>
        </>
      )}
    </Field>
  );
};

export const Resume: React.FC<{ act: Act }> = ({ act }) => {
  const f = useCurrentFrame();
  const q = cues(act);
  const worked = q(0, /^worked$/, 0, 0.45);
  const bullet = 'Worked on a team project.';
  const typed = worked + bullet.length * 1.5;
  const circle = ramp(f, typed + 2, typed + 16);
  return (
    <Field color={C.paper}>
      <Sfx name="whoosh" at={0} volume={0.3} />
      <Sfx name="typing" at={worked} volume={0.5} dur={Math.ceil(bullet.length * 1.5) + 4} />
      <Sfx name="stamp" at={typed + 8} volume={0.35} />
      <K at={0} kind="cut" style={{ left: 140, top: 150, ...mono(30, C.inkDim) }}>YOUR_RESUME.PDF — PROJECTS</K>
      <K at={0} kind="rise" style={{ left: 130, top: 230, ...display(96, C.inkDim) }}>Campus Food Rescue</K>
      <K at={worked} kind="type" style={{ left: 130, top: 430, ...display(118, C.ink) }}>{`• ${bullet}`}</K>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d="M 100 470 C 300 380, 1500 360, 1720 460 C 1800 540, 1680 610, 1060 630 C 480 645, 80 610, 110 510 C 130 465, 250 425, 370 415"
          fill="none" stroke={C.coral} strokeWidth={9} strokeLinecap="round" strokeDasharray={4200} strokeDashoffset={4200 * (1 - circle)} />
      </svg>
      <K at={typed + 14} kind="pop" style={{ left: 1500, top: 720, ...display(110, C.coral, { rotate: '-8deg' }) }}>meh.</K>
    </Field>
  );
};
