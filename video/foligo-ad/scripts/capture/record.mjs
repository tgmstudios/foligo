// Records real product footage from the local Foligo stack (dev only) into public/captures/.
// Usage: node scripts/capture/record.mjs [interview content site resume coverLetter goapply]
// Each clip is recorded in real time, then retimed: important moments stay ~real speed,
// AI wait time is compressed. Nothing on screen is mocked — it is the running app's output.
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { api, APP, login, open, record } from './lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'public/captures');
mkdirSync(OUT, { recursive: true });

const IDS = {
  project: '037ccf32-38c7-4847-a20f-1a12ceb14ff3',
  content: 'ccebbac7-4645-4487-9765-b97ad9a554b7',
  resume: 'f1f8bc65-ecbe-46a8-8140-f277e5e2e05c',
  letter: '692a660d-9a74-4daf-86d8-4f00b0979fd3',
};
const SITE_HOST = 'maya-chen.foligo.org'; // mapped to the local sites server (port 3001)
const APPLY_HOST = 'careers.greencity.example'; // scripts/capture/apply served on 8766

/** Run a clip: start recording, let `body(mark)` drive the page, then retime with the marks it set. */
async function clip(name, { token, args, extensionPath, setup, body, segments }) {
  const { ctx, page, close } = await open({ token, args, extensionPath });
  try {
    if (setup) await setup({ ctx, page });
    const out = path.join(OUT, `${name}.mp4`);
    const stop = await record(page, out);
    const t0 = Date.now();
    const marks = {};
    await body({ page, ctx, mark: (k) => { marks[k] = (Date.now() - t0) / 1000; } });
    marks.end = (Date.now() - t0) / 1000;
    await stop({ segments: segments?.(marks) });
    console.log(name, JSON.stringify(marks));
  } finally { await close(); }
}

const smoothScroll = (page, sel, dy, ms) => page.evaluate(async ([sel, dy, ms]) => {
  const el = sel ? document.querySelector(sel) : document.scrollingElement;
  const start = el.scrollTop, t0 = performance.now();
  await new Promise((done) => { const step = (t) => { const p = Math.min(1, (t - t0) / ms); el.scrollTop = start + dy * (0.5 - Math.cos(Math.PI * p) / 2); p < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });
}, [sel, dy, ms]);

/** Open a studio document with the compiled PDF large: chat collapsed, PDF sidebar closed, fit to width.
 *  The preview is Chrome's PDF viewer (an <embed>); its controls live in the viewer's extension frame. */
async function studioPdf(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'Collapse chat' }).click().catch(() => {});
  // PDFs are cleared when the API restarts: recompile if there is no preview yet
  if (!(await page.locator('embed').count())) {
    await page.getByRole('button', { name: 'Recompile' }).click();
    await page.locator('embed').waitFor({ timeout: 120000 });
  }
  await page.waitForTimeout(2500);
  const viewer = page.frames().find((f) => f.url().startsWith('chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai'));
  if (!viewer) throw new Error('PDF viewer frame not found');
  await viewer.locator('#sidenavToggle').click();
  await viewer.locator('#fit').click();
  await page.mouse.move(1180, 640);
  await page.waitForTimeout(1500);
}
/** Slowly scroll the PDF so the page reads top to bottom. */
async function pdfBrowse(page, steps) {
  await page.waitForTimeout(900);
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, 40); await page.waitForTimeout(140); }
  await page.waitForTimeout(2500);
}

const CLIPS = {
  // Text Mode interview: Maya starts telling the story; the AI interviewer asks a follow-up.
  interview: (token) => clip('interview', {
    token,
    setup: async ({ page }) => {
      await page.goto(`${APP}/`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /New chat/ }).click().catch(() => {});
      await page.getByText('Text Mode', { exact: true }).click().catch(() => {});
      await page.waitForTimeout(1200);
    },
    body: async ({ page, mark }) => {
      await page.waitForTimeout(600);
      const box = page.getByPlaceholder(/Type your message/);
      await box.click();
      await page.keyboard.type('My capstone was Campus Food Rescue. Four of us cut dining hall food waste 18% in 12 weeks, after our first pilot got zero sign-ups.', { delay: 14 });
      mark('typed');
      await page.waitForTimeout(400);
      await page.getByRole('button', { name: 'Send' }).click();
      mark('sent');
      // wait for the interviewer's question card (its "Send answer" button)
      await page.waitForTimeout(3000); mark('thinking');
      await page.getByRole('button', { name: 'Send answer' }).last().waitFor({ timeout: 120000 });
      await page.waitForTimeout(1500);
      mark('replied');
      await page.waitForTimeout(5000);
    },
    // typing at 1.6x, the wait compressed hard, the reply held at real speed
    segments: (m) => [[0, m.sent + 0.3, 1.6], [m.sent + 0.3, m.replied - 2, Math.max(1, (m.replied - 2 - m.sent - 0.3) / 1.2)], [m.replied - 2, m.end, 1]],
  }),

  // The generated write-up in the content studio.
  content: (token) => clip('content', {
    token,
    setup: async ({ page }) => { await page.goto(`${APP}/studio/content/${IDS.project}/${IDS.content}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(2500); },
    body: async ({ page }) => { await page.waitForTimeout(700); await page.mouse.move(1100, 600); await page.mouse.wheel(0, 0); for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 45); await page.waitForTimeout(110); } await page.waitForTimeout(1200); },
  }),

  // The published portfolio, then the project page.
  site: () => clip('site', {
    args: [`--host-resolver-rules=MAP ${SITE_HOST} 127.0.0.1:3001`],
    setup: async ({ page }) => {
      // hide the Nuxt dev-tools pill (dev server only)
      await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#nuxt-devtools-container,.nuxt-devtools-container{display:none!important}'; document.head.append(st); }));
      await page.goto(`http://${SITE_HOST}/`, { waitUntil: 'networkidle', timeout: 90000 }); await page.waitForTimeout(1500);
    },
    body: async ({ page }) => {
      await page.waitForTimeout(900);
      await smoothScroll(page, null, 360, 900);
      await page.waitForTimeout(300);
      await page.getByText('Campus Food Rescue', { exact: true }).first().click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1200);
      await smoothScroll(page, null, 420, 1400);
      await page.waitForTimeout(800);
    },
  }),

  // Tailored resume: the compiled PDF (real LaTeX output) in the studio preview, Campus Food Rescue bullets in view.
  resume: (token) => clip('resume', { token, setup: ({ page }) => studioPdf(page, `${APP}/studio/resume/${IDS.resume}`), body: ({ page }) => pdfBrowse(page, 6) }),

  // Cover letter written by the studio agent for the same job, as the compiled PDF.
  coverLetter: (token) => clip('coverLetter', { token, setup: ({ page }) => studioPdf(page, `${APP}/studio/cover-letter/${IDS.letter}`), body: ({ page }) => pdfBrowse(page, 9) }),

  // The real GoApply extension autofilling an application form from Maya's profile.
  goapply: (token) => clip('goapply', {
    extensionPath: path.resolve(ROOT, '../../extension'),
    args: [`--host-resolver-rules=MAP ${APPLY_HOST} 127.0.0.1:8766`],
    setup: async ({ ctx, page }) => {
      let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 15000 });
      // consent + tutorial were completed on a previous run of this profile
      await sw.evaluate(async (t) => chrome.storage.local.set({ goapplyEnv: 'local', foligoToken: t, consent: { accepted: true, date: new Date().toISOString() }, tutorialComplete: true }), token);
      ctx.__sw = sw;
      await page.goto(`http://${APPLY_HOST}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2500);
    },
    body: async ({ ctx, page, mark }) => {
      await page.waitForTimeout(1000);
      mark('fill');
      const res = await ctx.__sw.evaluate(async (host) => {
        const [tab] = await chrome.tabs.query({ url: `http://${host}/*` });
        return chrome.tabs.sendMessage(tab.id, { action: 'sp-autofill' });
      }, APPLY_HOST);
      if (!res?.success) throw new Error(`autofill failed: ${JSON.stringify(res)}`);
      console.log('autofill', JSON.stringify(res));
      await page.waitForTimeout(2500);
    },
  }),
};

const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CLIPS);
const token = await login();
await api(token, 'PUT', '/goapply/profile', { firstName: 'Maya', lastName: 'Chen' });
for (const k of want) {
  if (!CLIPS[k]) { console.error('unknown clip', k); continue; }
  await CLIPS[k](token);
}
