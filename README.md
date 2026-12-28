# Invariant

**Change the language. The logic stays the same.**

Built for the Sarvam Year-End Hackathon — track: *Learn a New Skill*.

## The idea

Plenty of students are not stuck on the algorithm. They are stuck on the English.

Invariant is a Chrome extension that sits on a coding question page. The question
itself stays in English — that is the thing they are learning to read. A voice
button in the top-right corner retells it aloud in their own language, a chatbot
answers doubts one hint at a time, and then the student says their own approach
out loud. Invariant runs that approach against a brute-force solver and shows
them the smallest case that breaks it.

No solution is ever revealed. No algorithm is ever named. The student gets a
counterexample and tries again.

- **23 languages.** 11 you can speak *and* hear; 12 more where you speak and the
  reply comes back as text.
- **The engine, not the AI, decides pass or fail.** Every verdict comes from
  exhaustive case generation and a brute-force solver written in plain
  TypeScript.

## Status

Work in progress — being built now. This README is replaced with the full write-up
(live link, demo video, setup, Sarvam product table, language table, results and
honest limits) at the end of the build.

## Repository layout

| Path | What it is |
| --- | --- |
| `packages/engine` | Pure logic. Rule runners, brute-force solvers, case generators. No AI. |
| `packages/panel` | The shared React panel used by both surfaces. |
| `apps/web` | Next.js App Router app — the judge-facing demo page and every server route. |
| `apps/extension` | Chrome Manifest V3 extension, bundled with Vite. |

No login. No database. `SARVAM_API_KEY` lives on the server only and never
reaches the browser or the extension.

## Licence / attribution

Not affiliated with LeetCode. No LeetCode logo, icon, colour or question text is
used in this repository or on our site. The demo questions are written from
scratch.
