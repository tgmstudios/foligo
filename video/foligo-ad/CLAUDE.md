# Foligo sales video (Remotion)

A 1:51 B2C sales pitch for Foligo (ENGR 411), 1920×1080 at 30 fps. Its structure is problem → cause → solution (real product demo) → pricing → offer (code UNFOLD5, $5 first month) → CTA (foligo.org).
This is a standalone npm project, deliberately left out of the pnpm workspace. Install with `npm install` in this folder.

## Commands
- `npm run studio`: Remotion Studio preview (composition `FoligoAd`).
- `npm run render`: renders `out/render.mp4`, then `scripts/master.mjs` loudness-normalizes the audio (−16 LUFS, −1.5 dBTP) into `out/foligo-sales-pitch.mp4`. Rename the result to `_draftNN` to keep a version.
- `node scripts/stills.mjs <outDir> <frame...>`: batch-renders JPEG stills at half scale. Use it to review layout. The user cares about overlap and overflow, so check stills before every render.
- `npm run vo`, `npm run music`, `npm run sfx`, `npm run voices`: ElevenLabs generation (see Audio).
- `node scripts/capture/record.mjs [clip...]`: re-records product footage (see Captures).

`ffmpeg` is the binary bundled with Remotion: `node_modules/@remotion/compositor-linux-x64-gnu/ffmpeg`. It needs `LD_LIBRARY_PATH` set to that folder. It lacks `fps`, `setpts`, `pad`, `tile` and `volumedetect`, but it has `scale`, `crop`, `trim`, `concat`, `loudnorm` and `libx264`.

## How timing works
- `script.json` is the source of truth: 16 lines, each `{ id, act, text, say?, hold? }`.
  - `text` is what's on screen and in captions; `say` is what's spoken.
  - The brand is pronounced "Foleego". Use that spelling in `say`, never on screen.
- **The voiceover is the user's own recording.** The takes are in `public/vo/raw-own/`, and `RECORDING_SCRIPT.md` is the script they read from.
  - `node scripts/transcribe-own.mjs` runs ElevenLabs Speech-to-Text with word timestamps and caches the result in `raw-own/_stt/`.
  - `node scripts/import-own.mjs` maps takes to line ids (the `TAKES` table), trims, high-passes, fades and normalizes them to −16 LUFS. It writes `public/vo/<id>.mp3` and aligns word timings to each line's `say` text.
  - When the user re-records a line: transcribe, update `TAKES`, import, then run `npm run music`.
  - `npm run vo` now refuses to run (the manifest's `_voiceId` is `own`), because it would replace the user's voice with the AI voice.
- Legacy AI path: `npm run vo` sends each line to ElevenLabs TTS with timestamps. The voice is "Will" (`bIHbv24MWmeRgasZH58o`) at speed 1.12, and each clip is normalized to −16 LUFS.
  - Output goes to `public/vo/<id>.mp3` and `src/vo-manifest.json` (durations plus word timings).
  - Lines are re-generated only when their text changes (hash).
- `src/timeline.ts` builds acts and beats from the manifest, so scene lengths follow the voice. `scripts/acts.mjs` mirrors the same math for Node scripts. Keep the two in sync.
- Scenes sync animation to spoken words with `cues(act)(beatIndex, /regex/, nth, fallbackFraction)` from `src/kit.tsx`.
- **After any voiceover change, re-run `npm run music`.** The music bed is composed per act to the exact video length.

## Look and design rules
These come from user feedback:
- Kinetic typography on flat color fields with grain, and hard cuts.
- No blurred orbs, no serif-italic "AI look", no text blur after text appears.
- Fonts: Bricolage Grotesque (display), DM Mono, Inter. Tokens are in `src/brand.ts`.
- `K` (in `kit.tsx`) is the text primitive: kinds `slam`, `rise`, `pop`, `type`, `cut`, plus `at` and `until`. A caller's `style.opacity` multiplies with K's own animation.
- `display()` and `mono()` set `whiteSpace: 'nowrap'`. To wrap text, pass `whiteSpace` inside their `extra` argument, not before the spread.
- `TheLine` is the recurring motif: flat timeline → waveform → Foligo squiggle logo.
- Messaging:
  - Not tailored to CS students; examples stay discipline-neutral.
  - "live on the web" means *living*, so on-screen copy says "published".
  - Every claim and price must be real: see `api/src/services/billing/plans.js`.
- Audio taste:
  - Music must not sound corporate or stock. The current bed is a funky indie hip-hop groove (`scripts/music.mjs`).
  - No repeated "magic" sparkle or granular-dissolve transitions: `shimmer` is used once, at the logo reveal.
  - Scenes need room to read: punchlines ("meh.", "the story's gone", the coffee price) get long `hold`s in `script.json`.
- `Sfx` and voiceover `Audio` use `premountFor` and `pauseWhenBuffering`. Don't remove them, or the first second of each clip goes silent in Studio.

## Captures (real product footage)
The `public/captures/*.mp4` clips are listed in `src/captures.ts`, where `zoom` is a push-in. Slots without a clip show "CAPTURE PENDING".

They're recorded by `scripts/capture/record.mjs` from the **local devcontainer stack**, never production:
- API: `node src/index.js` in `api/`, on port 3000.
- Dashboard: Vite on `http://localhost:5173`. Use `localhost`, because CORS rejects 127.0.0.1.
- Sites: `API_BASE_URL=http://localhost:3000 npx nuxt dev --port 3001` in `sites/`.
  - Subdomains are only recognized as `*.foligo.org`. Chromium maps `maya-chen.foligo.org` to 127.0.0.1:3001 with `--host-resolver-rules`.
  - The dev build expects a `/sites` symlink to `/workspace/sites`.
- GoApply: the real `extension/` loaded unpacked, filling `scripts/capture/apply/index.html` (fictional "GreenCity Partners") served on 8766. Run `python3 -m http.server 8766` in that folder.
- Resume and cover-letter clips must show the compiled PDF, not the LaTeX.
  - `studioPdf()` in `record.mjs` collapses the chat, recompiles if the API dropped the PDF, then uses Chrome's PDF viewer frame to close its sidebar and fit the page to width.
  - `captures.ts` pushes in on the right pane.
- Resume and cover-letter compiling needs `lualatex` (texlive-luatex, latex-extra).

The demo user is "Maya Chen" (`maya.demo@foligo.local`; credentials in `scripts/capture/lib.mjs`). She needs these local DB rows:
- `UserAiModelGrant` rows plus an unlimited `UserAiUsagePolicy`.
- An active Student `UserSubscription`, because GoApply is a paid feature.

`scripts/capture/seed.mjs` creates her job, resume and cover letter. The recorder hard-codes IDs: change `IDS` in `record.mjs` if the DB is reset.

The recorder uses a CDP screencast. `stop({ segments })` retimes the clip, keeping key moments at real speed and compressing AI wait time. Don't fake UI or output: everything on screen must come from the running app.

Don't run the ElevenLabs Voice Mode interview for captures: its agent tools call the production API.

## Secrets
`.env` (gitignored) holds `ELEVENLABS_API_KEY`. Never put keys in code, docs or commits.
