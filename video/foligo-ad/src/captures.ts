// Real product footage (public/captures/), recorded by scripts/capture/record.mjs from the running app
// (local dev stack, demo user "Maya Chen"). Only list files that exist and were captured from the working app.
// kind: 'video' plays the clip from `startFrom` (frames); 'image' holds a still. Missing keys render a labelled placeholder.
// zoom: push in to `scale` around (x%, y%) of the frame, starting at clip frame `at`.
export type Capture = { src: string; kind: 'video' | 'image'; url: string; startFrom?: number; zoom?: { at: number; scale: number; x: number; y: number } };
export const captures: Partial<Record<'interview' | 'content' | 'site' | 'resume' | 'coverLetter' | 'goapply', Capture>> = {
  // Text Mode interview: Maya types the story, the AI interviewer replies with recruiter-style questions.
  interview: { src: 'captures/interview.mp4', kind: 'video', url: 'app.foligo.org', zoom: { at: 20, scale: 1.55, x: 30, y: 72 } },
  // The write-up the AI generated from Maya's answers, in the content studio.
  content: { src: 'captures/content.mp4', kind: 'video', url: 'app.foligo.org/studio', zoom: { at: 0, scale: 1.3, x: 62, y: 30 } },
  // Maya's published portfolio and project page (sites app).
  site: { src: 'captures/site.mp4', kind: 'video', url: 'maya-chen.foligo.org' },
  // Resume tailored by the studio agent to a saved job: push in on the compiled PDF (right pane), not the LaTeX.
  resume: { src: 'captures/resume.mp4', kind: 'video', url: 'app.foligo.org/studio/resume', zoom: { at: 0, scale: 2, x: 100, y: 30 } },
  // Cover letter written by the studio agent for the same job.
  coverLetter: { src: 'captures/coverLetter.mp4', kind: 'video', url: 'app.foligo.org/studio/cover-letter', zoom: { at: 0, scale: 2, x: 100, y: 34 } },
  // The GoApply extension autofilling an application from Maya's Foligo profile.
  goapply: { src: 'captures/goapply.mp4', kind: 'video', url: 'careers.greencity.example', startFrom: 15, zoom: { at: 0, scale: 1.2, x: 50, y: 40 } },
};
