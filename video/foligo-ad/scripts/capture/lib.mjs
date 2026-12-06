// Shared Playwright helpers for recording the real dashboard (local devcontainer stack).
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

export const API = process.env.FOLIGO_API || 'http://localhost:3000/api';
export const APP = process.env.FOLIGO_APP || 'http://localhost:5173';
export const DEMO = { name: 'Maya Chen', email: 'maya.demo@foligo.local', password: 'DemoPass!2026' };
const CHROME = process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome`;
const FF = path.resolve('node_modules/@remotion/compositor-linux-x64-gnu');

export async function login() {
  const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: DEMO.email, password: DEMO.password }) });
  if (!r.ok) throw new Error(`login ${r.status}`);
  return (await r.json()).token;
}

export async function api(token, method, url, body) {
  const r = await fetch(`${API}${url}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  if (!r.ok) throw new Error(`${method} ${url} → ${r.status}: ${text.slice(0, 300)}`);
  return json;
}

/** Launches Chromium at 1600×1000 CSS px, 1.2× DPR (≈1920×1200 device px), logged in as the demo user. */
export async function open({ token, args = [], extensionPath } = {}) {
  const launchArgs = ['--use-fake-ui-for-media-stream', ...args];
  let ctx, browser;
  if (extensionPath) {
    ctx = await chromium.launchPersistentContext(`/tmp/foligo-capture-profile`, {
      executablePath: CHROME, headless: true, viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.2,
      args: [...launchArgs, '--headless=new', `--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
  } else {
    browser = await chromium.launch({ executablePath: CHROME, args: launchArgs });
    ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.2 });
  }
  await ctx.grantPermissions(['microphone'], { origin: APP }).catch(() => {});
  if (token) await ctx.addInitScript((t) => localStorage.setItem('auth_token', t), token);
  const page = ctx.pages()[0] || (await ctx.newPage());
  return { ctx, page, close: async () => { await ctx.close(); await browser?.close(); } };
}

/** CDP screencast recorder → H.264 MP4 at 30 fps (frames held to their real timestamps).
 *  stop({ segments }) optionally retimes: [[fromSec, toSec, speed], ...] in seconds since recording start;
 *  time outside every segment is cut. */
export async function record(page, outFile) {
  const dir = `${outFile}.frames`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  const t0 = Date.now() / 1000;
  let stopped = false;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    if (stopped) return;
    const file = path.join(dir, `${String(frames.length).padStart(6, '0')}.jpg`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    frames.push({ file, t: metadata.timestamp - t0 });
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1200, everyNthFrame: 1 });
  return async function stop({ segments } = {}) {
    stopped = true;
    await cdp.send('Page.stopScreencast').catch(() => {});
    if (frames.length < 2) throw new Error('no frames captured');
    const end = Date.now() / 1000 - t0;
    const segs = segments || [[0, end, 1]];
    // sample the screencast as a step function at 30 fps of OUTPUT time
    const outDur = segs.reduce((n, [a, b, sp]) => n + (b - a) / sp, 0);
    const unwarp = (o) => { let acc = 0; for (const [a, b, sp] of segs) { const d = (b - a) / sp; if (o <= acc + d) return a + (o - acc) * sp; acc += d; } return segs.at(-1)[1]; };
    const lines = [];
    let fi = 0;
    for (let k = 0; k < Math.round(outDur * 30); k++) {
      const rt = unwarp(k / 30);
      while (fi + 1 < frames.length && frames[fi + 1].t <= rt) fi++;
      lines.push(`file '${path.resolve(frames[fi].file)}'\nduration ${(1 / 30).toFixed(6)}`);
    }
    lines.push(`file '${path.resolve(frames[fi].file)}'`);
    writeFileSync(path.join(dir, 'list.txt'), lines.join('\n') + '\n');
    execFileSync(path.join(FF, 'ffmpeg'), ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
      '-vf', 'scale=1920:-2:flags=lanczos,format=yuv420p', '-r', '30', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', outFile], { env: { ...process.env, LD_LIBRARY_PATH: FF } });
    rmSync(dir, { recursive: true, force: true });
    return outFile;
  };
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
