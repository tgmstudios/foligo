# Voiceover recording script

Record one file per line below and save it with the given name (`.wav` or `.mp3`). The current AI takes live in `public/vo/` with the same names. Keep the originals in git history until the new takes are in.

The "current length" is how long the AI take runs. Each scene lasts as long as its line, so you don't have to match the length exactly; anywhere within ±20% keeps the pacing tight.

## Tips
- Pronounce it **"Foleego"** (fo-LEE-go).
- Say **"unfold five"** for the code and **"Foleego dot org"** for the site.
- Sound upbeat and conversational, a little faster than your normal talking speed, as if you're telling a friend about something that saved you.
- Use a quiet room and keep the mic 15–20 cm from your mouth. Leave about half a second of silence before and after each line; I trim it.
- Do 2–3 takes of each line and keep the best one.
- If you add the optional lines at the bottom, the video grows to about 1:55.

---

## Act 1: Problem

**p1.wav** (current length 10.2 s)
> Think about the best thing you worked on this year. The project you poured yourself into. The late night it all came together. Right now, you remember every detail.

Warm and nostalgic. Slow down a little on "every detail."

**p2.wav** (2.7 s)
> A semester later? Just the gist.

Short pause after "later?"

**p3.wav** (7.1 s)
> Then, on interview day: "Tell me about a project you're proud of." …And all you've got is the title.

Say the quote the way an interviewer would. Pause a beat before "…And all you've got," then let it land flat.

**p4.wav** (3.5 s)
> So your resume says: "Worked on a team project."

Sound slightly unimpressed when you read the quote.

## Act 2: Cause

**c1.wav** (9.5 s)
> Your work was good. Nobody captured it while it was fresh. Portfolio sites and resume tools show up when you're already job hunting, and by then, the story's gone.

**c2.wav** (4.2 s)
> Writing about yourself is hard. Talking about what you did? Easy.

Lift your voice on "Easy." This is where the video turns.

## Act 3: Solution

**s0.wav** (1.0 s)
> Meet Foleego.

Confident and clean. This line sits over the logo reveal.

**s1.wav** (9.2 s)
> When you finish a project, just talk. Foleego's AI interviewer asks what a recruiter would: what was the hardest part, and how did you handle it?

**s2.wav** (4.3 s)
> Then it turns your answers into a polished portfolio page, published on the web.

**s3.wav** (10.4 s)
> Applying somewhere? Foleego writes resume bullets from your own words, tailored to the job, plus a cover letter. And the Go-Apply extension helps fill out the application.

**s4.wav** (2.3 s)
> Tell it once. Use it everywhere.

Punchy. This is the tagline.

## Act 4: Price and offer

**v1.wav** (10.4 s)
> Start free. When the job hunt is on, the Student plan is fourteen dollars a month for all of it. Done searching? Keep your portfolio live for a dollar fifty.

**v2.wav** (5.6 s)
> And right now, use code, unfold five, and your first month is just five dollars.

Say "unfold five" slowly and clearly.

**v3.wav** (4.3 s)
> Go to Foleego dot org. Your work has a story. Tell it once.

Pause before "Your work has a story." End warm, not salesy.

---

## Optional: lines that answer more of the rubric

These cover "why is it better than the alternatives?" and "why is it a good value?" Both are in the video now, in the `versus` and `value` scenes.

**s5.wav** (about 6 s; goes after s4)
> Resume builders make you write it all yourself. Foleego interviews you, so it's your real story, in your words.

**v1b.wav** (about 5 s; goes after v1)
> That's your portfolio, resume, cover letters and autofill, all from one conversation, for less than a coffee a week.

## When you're done
Put the files in `public/vo/raw-own/` (or anywhere) and tell me. I'll do the rest:
- trim the silence and match the loudness
- re-time the word cues so the on-screen text still lands on your words
- regenerate the music to the new length and re-render

Running `npm run vo` would overwrite your takes with AI audio, so don't run it after this.
