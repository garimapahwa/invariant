# Invariant

**Change the language. The logic stays the same.**

Built for the Sarvam Year-End Hackathon — track: *Learn a New Skill*.

- **Live demo:** **https://invariant-gamma.vercel.app**
- **Extension:** https://invariant-gamma.vercel.app/setup, or
  `apps/web/public/invariant-extension.zip` in this repo
- **Repo:** https://github.com/garimapahwa/invariant

---

## The idea

Plenty of students are not stuck on the algorithm. They are stuck on the English.

The question stays in English — that is the thing they are learning to read. A
voice retells it aloud in their own language. A chatbot answers doubts one hint
at a time. Then the student says their own approach out loud, and Invariant runs
it against a brute-force solver and shows them **the smallest case that breaks
it**.

No solution is ever revealed. No algorithm is ever named. The student gets a
counterexample and tries again.

The word on screen when a rule fails is **Galat Jawab**, with *Wrong Answer*
under it in their language. The word when it survives is **Not broken yet** —
never *Accepted*, never *Correct*, never *Proved*, because surviving 7,547 cases
is not a proof and saying otherwise would teach the wrong lesson.

---

## Where it runs

**On our own questions**, at `/demo` — three questions written from scratch, the
whole round working end to end. Nothing to install.

**On LeetCode**, as a Chrome extension. On a problem page, press **⌘K** (**Ctrl
K** on Windows and Linux) and a bar drops into the middle of the page like
Spotlight. Type a doubt or hold the mic and say it in your language. **Esc**
closes it. There is a pill bottom-right for anyone who would rather click.

The shortcut is ignored while you are typing in the site's own editor, so it
never eats a keypress meant for the page.

---

## The seven Sarvam products, and where each one is used

Every model ID is a literal in one config file,
[`packages/config/invariant.config.ts`](packages/config/invariant.config.ts). The
key is read in exactly one place,
[`apps/web/lib/sarvam.ts`](apps/web/lib/sarvam.ts), which is `import
"server-only"`.

| Product | Model ID | What it does here | Where |
| --- | --- | --- | --- |
| Saaras | `saaras:v4` | Hears the student's approach, spoken in their own language, code-mixing included (`mode: codemix`) | [`lib/sarvam.ts` → `transcribe()`](apps/web/lib/sarvam.ts), [`/api/transcribe`](apps/web/app/api/transcribe/route.ts) |
| Sarvam 105B | `sarvam-105b` | Retells the question; turns a spoken approach into a structured rule; writes the walkthrough and the follow-ups | [`/api/explain`](apps/web/app/api/explain/route.ts), [`/api/rule`](apps/web/app/api/rule/route.ts) |
| Sarvam 105B Conversations | `sarvam-105b-conversations` | The doubts chatbot — one hint, a question back, never the answer | [`/api/chat`](apps/web/app/api/chat/route.ts) |
| Sarvam Prism | `sarvam-prism` (`POST /v2/systemone`) | Two jobs: does the rule we understood match what the student actually said, and does a reply leak the selection rule | [`confirmRule()` and `leaksSelectionRule()`](apps/web/lib/sarvam.ts) |
| Bulbul | `bulbul:v4-flash` | Reads the retelling aloud, one sentence at a time | [`/api/speak`](apps/web/app/api/speak/route.ts), [`useVoice.ts`](packages/panel/src/useVoice.ts) |
| Mayura | `mayura:v1` (`mode: modern-colloquial`) | Translates the interface and the walkthrough into the 11 spoken languages | [`translate()`](apps/web/lib/sarvam.ts), [`scripts/gen-ui-strings.mjs`](scripts/gen-ui-strings.mjs) |
| Sarvam Translate | `sarvam-translate:v1` | The same, for the 12 text-only languages | same two files |

Prism is asked for a `noul` — a probability, not a yes or no and not a
confidence score. Below `SARVAM.prism.threshold` the panel asks a follow-up
question instead of running something the student did not mean.

---

## Languages

**23 in total.** Eleven you can speak *and* hear, twelve more where you speak or
type and the reply comes back as text.

| Speaks and listens (11) | Text only (12) |
| --- | --- |
| हिन्दी `hi-IN`, বাংলা `bn-IN`, தமிழ் `ta-IN`, తెలుగు `te-IN`, ಕನ್ನಡ `kn-IN`, മലയാളം `ml-IN`, मराठी `mr-IN`, ગુજરાતી `gu-IN`, ਪੰਜਾਬੀ `pa-IN`, ଓଡ଼ିଆ `od-IN`, English `en-IN` | অসমীয়া `as-IN`, اردو `ur-IN`, नेपाली `ne-IN`, कोंकणी `kok-IN`, کٲشُر `ks-IN`, سنڌي `sd-IN`, संस्कृतम् `sa-IN`, ᱥᱟᱱᱛᱟᱲᱤ `sat-IN`, ꯃꯤꯇꯩꯂꯣꯟ `mni-IN`, बर' `brx-IN`, मैथिली `mai-IN`, डोगरी `doi-IN` |

The interface text for all 22 non-English languages was translated **once, ahead
of time**, and lives as JSON in
[`packages/panel/src/strings/generated/`](packages/panel/src/strings/generated/).
Nothing is translated at runtime. A key that is missing falls back to English on
its own, so a half-finished language shows its own words where it has them and
English where it does not — never a blank.

Two deliberate details:

- Numbers never pass through a translator. `parkho.passed` is the template
  `"{passed} of {total} cases passed"`, and the figures are substituted after
  lookup, straight from the engine. When a translator drops a placeholder the
  generator keeps the English for that one key rather than shipping a sentence
  that has lost a number.
- `translatedLanguages()` samples an actual string rather than trusting that a
  file exists, so the site cannot claim a translation it does not really have.

---

## The engine decides, not the AI

This is the part that matters. No model is ever asked whether an answer is
right. [`packages/engine`](packages/engine) is plain TypeScript with no network
access and no AI in it: it generates every case up to a bound, runs a
brute-force solver, runs the student's rule, and compares.

The smallest failing case is chosen by **fewest items → smallest sum →
lexicographic**, so the counterexample a student sees is the smallest one there
is, not the first one found.

**65 Vitest tests, all passing.** Every number below is produced by the engine
and pinned by a test.

### Question A — the ground booking list (7,547 cases)

| Rule | Verdict |
| --- | --- |
| shortest booking first | **broken on 39** — smallest `[0,3] [2,4] [3,5]` → yours 1, best 2 |
| longest booking first | broken on 3,437 |
| earliest start first | broken on 1,060 |
| latest start first | not broken yet |
| earliest end first | not broken yet |
| latest end first | broken on 2,958 |
| fewest clashes first | **broken on 1** — smallest is an 11-booking case → yours 3, best 4 |
| most clashes first | broken on 3,929 |

"Fewest clashes first" is the interesting one: it survives everything small and
breaks on exactly one case in 7,547. A student who tried it and saw *Not broken
yet* would have been wrong, which is the whole argument for never saying
*Correct*.

### Question B — the chai stall queue (205 cases)

| Rule | Verdict |
| --- | --- |
| quickest order first | not broken yet |
| slowest order first | broken on 200 — smallest `[1,2]` → yours 2, best 1 |
| first come, first served | broken on 175 — smallest `[2,1]` → yours 2, best 1 |

### Question C — the assignment pile (6,544 cases)

| Rule | Verdict |
| --- | --- |
| earliest deadline first | not broken yet |
| shortest assignment first | broken on 3,022 — smallest `(1,2) (2,1)` → yours 2, best 1 |
| longest assignment first | broken on 3,304 |
| least spare time first | broken on 570 — smallest `(1,1) (3,2)` → yours 3, best 2 |
| most spare time first | broken on 5,471 |
| latest deadline first | broken on 5,904 |

The same rule, "shortest first", **breaks A and C and survives B**. That is the
point of having three questions.

---

## Holding the line on the solution

The chatbot leaking the answer was the hardest real bug in this build. It said
*"pick the request that finishes first"*, which on Question A is the entire
answer.

The cause was ours, not the model's: the prompt enumerated a list of technical
words to keep in English, and that list contained `sort`, `greedy` and `slack`.
Naming them planted them.

Four changes, all still in the code:

1. `SAFE_TERMS` in [`lib/prompts.ts`](apps/web/lib/prompts.ts) excludes those
   three words.
2. The chat prompt does not enumerate the term list at all —
   `languageLine(lang, false)`.
3. An explicit ban on pairing an extreme word (earliest, shortest, longest) with
   a question attribute (start, end, duration, deadline). That pairing *is* the
   answer, in any language and any script, and phrasing it as a question does
   not make it a hint.
4. **A Prism backstop.** A prompt is a request, not a guarantee, and across 23
   languages a regex cannot keep up with every way of saying "the one that
   finishes earliest". `leaksSelectionRule()` has Prism read every reply. One
   retry with a sharper warning, then a fixed safe template rather than a leak.

The same backstop reads the walkthrough before anyone sees it.

---

## Two things the live model taught us

Both are written into the code at the point they matter, because they are not
obvious and would otherwise be rediscovered the hard way.

**Asked for too much at once, 105B collapses.** With the retelling, the
walkthrough and the follow-ups in one structured call, it returns schema-valid
placeholders — `["", "sentence2", "sentence3"]`. They are separate calls now,
run in parallel, and the retelling never shares a request with anything else.

**Asked *why* the example's answer is what it is, the model either refuses
outright or hands over the rule.** It is right to balk: on these questions,
justifying the answer more or less *is* the answer. So the walkthrough does
something narrower and more useful — which pairs clash and which do not (a fact
about the input, not a rule for choosing), what the number being asked for
counts, and where the wording catches people out. That is what a student stuck
on the English actually needs. And even reframed it only holds in English, so it
is written in English and translated, the path the 12 text-only languages
already take.

A third, smaller one: the text-to-speech field is `target_language_code`, not
`language_code`. A request using the latter is rejected. This is noted in the
config because the documentation we had said otherwise.

---

## What the student sees

**When a rule fails:** a large red **Galat Jawab**, with *Wrong Answer* beneath
it in their language, then the cases passed out of the total, then Input, Your
Output and Expected — the smallest case, not the first.

**When it survives:** a green **Not broken yet**, the number of cases, and a
plain note that this is not a proof.

---

## Privacy

No login. No database. Nothing is stored.

- `SARVAM_API_KEY` lives on the server only. It is read in one file,
  `apps/web/lib/sarvam.ts`, which cannot be imported into a browser bundle.
- The extension holds no key. Its content script posts to its own service
  worker, which talks to our server over an **allowlist of six `/api/*` paths**
  — see [`apps/extension/src/background.ts`](apps/extension/src/background.ts).
  The page it is injected into cannot see or reach those requests.
- The question text is read only when you press something, never on page load,
  and only for as long as the palette is open.
- The microphone is requested inside the press handler and the tracks are
  stopped the moment recording ends, so the browser's recording indicator goes
  out rather than staying lit.
- Nothing the student says or types is written anywhere. It goes to Sarvam and
  is gone when the response is written.

Rate limiting ([`lib/guard.ts`](apps/web/lib/guard.ts)) is in memory and
per-instance. It is there to stop an accident, and it is documented in the file
as not being a security boundary.

### What the extension does to the page

Nothing. It appends one element to `<body>` and keeps everything inside a shadow
root. Nothing on the page is read for styling, moved, hidden, clicked or
submitted. It runs on `https://leetcode.com/problems/*` only — contest pages and
submission views are excluded in the manifest and checked again in the content
script, because a manifest pattern is not a guarantee.

---

## Repository layout

| Path | What it is |
| --- | --- |
| `packages/config` | The one config file: product, every Sarvam model ID, all 23 languages, limits. |
| `packages/engine` | Pure logic. Rule runners, brute-force solvers, case generators. No AI, no network. |
| `packages/panel` | The shared React panel used by both surfaces, plus the pre-translated interface text. |
| `apps/web` | Next.js App Router — the landing page, the demo, and every server route. |
| `apps/extension` | Chrome Manifest V3 extension, bundled with Vite. |
| `scripts` | Live API checks, the translation generator, the icon writer, the zip packer. |

The panel never knows which surface it is on and never holds a key. Both hosts
satisfy one `Transport` interface
([`packages/panel/src/types.ts`](packages/panel/src/types.ts)): the web app calls
same-origin routes, the extension goes through its service worker.

---

## Running it

```bash
npm install

# the key, on the server only
echo 'SARVAM_API_KEY=your-key-here' > .env.local

npm run dev -w @invariant/web        # http://localhost:3100
```

`next start` from `apps/web` does not read the repo-root `.env.local` on its
own, and the failure looks exactly like Sarvam being down, so the `dev` and
`start` scripts go through [`scripts/with-env.mjs`](scripts/with-env.mjs).

### The extension

```bash
npm run build -w @invariant/extension
npm run zip   -w @invariant/extension   # -> apps/web/public/invariant-extension.zip
```

Then `chrome://extensions` → Developer mode on → **Load unpacked** →
`apps/extension/dist`.

### Checking it

```bash
npx vitest run -w @invariant/engine     # 65 tests, no network
node scripts/check-sarvam.mjs           # one call to each of four products
node scripts/check-routes.mjs           # 16 checks against a running server
node scripts/gen-ui-strings.mjs --all --only-new   # translate newly added keys only
```

`check-sarvam.mjs` never prints the key, and it feeds Bulbul's own audio back
into Saaras so the round trip is tested rather than each half in isolation.

### Deploying

Already deployed, at the link at the top. `vercel.json` at the repo root sets
the framework, the install and build commands and the output directory, so
there is no Root Directory to configure in a dashboard — a plain
`vercel deploy --prod` from the root works.

```bash
node scripts/deploy-vercel.mjs --prod
```

That reads `SARVAM_API_KEY` from `.env.local` and splices it into the CLI's
argv rather than a shell command, so the key stays out of shell history and
transcripts. There is no `.env.local` in a deployment; the variable is set on
the deployment itself.

The repo is connected, so a push to `main` deploys on its own.

**Use the production alias, never a per-deployment URL.** Vercel puts
Deployment Protection on every `invariant-<hash>-<org>.vercel.app`, so those
open for the project owner and show everybody else a login screen. Only
`invariant-gamma.vercel.app` is public. This is an easy way to hand out a link
that quietly works for you and nobody else.

---

## What has actually been verified

Stated plainly, because a hackathon README that overclaims is worse than one
that does not.

**Verified, against the real Sarvam APIs, not mocks:**

- `scripts/check-sarvam.mjs` — 4/4. Bulbul returned 141,164 bytes of wav as
  `ritu_hi_edtech`; the Saaras round trip heard back `"3 booking हैं, सबसे छोटी
  पहले लो।"`, keeping "booking" in Latin script; 105B returned
  `{"kind":"sort","key":"duration","direction":"asc"}`; Prism returned
  `noul = 0.9709`.
- `scripts/check-routes.mjs` — 16/16, including the walkthrough coming back in
  Hindi and passing the leak check, follow-ups on both `/api/explain` and
  `/api/chat`, and the chatbot refusing to hand over the answer under pressure
  **in English and in Hindi**.
- 65/65 engine tests. `tsc --noEmit` clean in engine, panel, web and extension.
- All five pages return 200, and the extension zip unpacks byte-identical to
  `dist`.
- **The same 16/16 against the live deployment**, not just localhost — the
  walkthrough came back in Hindi and passed the leak check, and the chatbot
  refused to hand over the answer in both English and Hindi on the real URL.

**The extension, driven in real Chrome on the real page.** Not a mock: the built
`dist/` loaded into Chrome for Testing, on
`leetcode.com/problems/non-overlapping-intervals`, driven over CDP.

- Service worker registered; `#invariant-root` mounted; shadow root open with
  19,586 characters of CSS inside it; exactly one element added to the page.
- ⌘K opened the palette, Escape closed it, the launcher pill rendered, and all
  five tabs appeared with Socho enabled — 435 is correctly recognised as
  testable.
- The documented selector matched and returned **895 characters** of question
  text, so reading the question off a live page works.
- A doubt typed into the bar went content script → service worker → the live
  deployment → Sarvam and came back as a real answer with three follow-up
  chips, and **it did not leak the selection rule**.
- The full round: "jo interval sabse chhota hai woh pehle lo" became *"take the
  booking with the shortest duration first"*, and the engine broke it —

  ```
  Galat Jawab / Wrong Answer
  7508 of 7547 cases passed
  INPUT  [0,3] [2,4] [3,5]
  YOUR OUTPUT 1        EXPECTED 2
  ```

  which is exactly the counterexample the Vitest suite pins, and the words
  *Accepted*, *Correct* and *Proved* appear nowhere.

**The microphone, layer by layer.** Bulbul was asked to say *"जो interval सबसे
छोटा है वो पहले लो"*, and that wav was handed to Chrome as a fake audio device,
so the browser genuinely captured speech. Every layer was checked separately:

- `getUserMedia` inside a LeetCode page returns a working track, so a content
  script can reach the microphone there.
- `MediaRecorder` produces `audio/webm;codecs=opus`. Saaras accepts that — it
  is not the wav-only API we half expected.
- A multipart upload **from inside the extension's own service worker** to the
  live route returned `200` and the transcript
  *"जो interval सबसे छोटा है, वो पहले लो।"* — Sarvam's own voice, round-tripped
  through Sarvam's own ears, with `interval` correctly kept in Latin script.
- `/api/transcribe` returns 200 for both wav and webm.

**The bug that testing it found.** Saaras rejects a Content-Type that carries
parameters: `audio/webm` is accepted, `audio/webm;codecs=opus` comes back as an
error. MediaRecorder reports the second form — it is what every browser puts on
the blob — so **the microphone had never worked, on either surface, for anyone**,
and the only symptom was a generic "Sarvam did not answer".

`transcribe()` in `apps/web/lib/sarvam.ts` now strips the parameters and gives
the part a filename matching the bytes. Checked against the live deployment with
the same audio under four Content-Types — `audio/webm;codecs=opus`,
`audio/webm`, `audio/wav`, `audio/mp4;codecs=mp4a.40.2` — all four return 200
and the correct transcript. Before the fix the first of those was the only one
that failed.

**Press-and-hold, verified end to end.** Holding the mic button in the panel on a
live problem page records, releases, uploads through the service worker and puts
a transcript back on screen: 105 characters from a real microphone. The feature
works.

**Not verified:**

- Nothing about the microphone has been checked with *known* speech through the
  panel. Chrome's fake-audio-file capture produced silence when combined with
  the fake device flag, and without that flag Chrome uses the real microphone —
  so the end-to-end run proves the plumbing with live room audio, not that a
  given sentence survives the round trip. The `/api/transcribe` layer separately
  does prove that: Bulbul's wav came back from Saaras as
  *"जो interval सबसे छोटा है, वो पहले लो।"*, word for word.
- `sarvam-translate:v1` rate-limits under load. A handful of interface keys in
  the smaller languages kept their English after three retries; the per-language
  counts are visible by diffing `generated/*.json` against `source.ts`.

---

## Not affiliated with LeetCode

No LeetCode logo, icon, colour or question text appears in this repository or on
our site. The three demo questions were written from scratch.
