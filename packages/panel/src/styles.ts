/**
 * The panel's stylesheet, as a string.
 *
 * A string rather than a .css file because the extension injects it into a
 * shadow root, where a bundler's normal CSS handling cannot reach. The demo
 * page injects the same string, so both surfaces look identical by
 * construction rather than by discipline.
 *
 * Light by default, dark on request. Everything is scoped under .inv so
 * nothing leaks onto a host page.
 */

export const PANEL_CSS = `
.inv, .inv * { box-sizing: border-box; }

.inv {
  /* paper and ink, with a warm marigold accent */
  --paper:   #ffffff;
  --cream:   #faf9f6;
  --raised:  #f4f2ed;
  --line:    #e4e0d8;
  --line-soft: #efece5;
  --text:    #15181c;
  --text-dim:#6b7280;
  --ink:     #15181c;

  --marigold:#e8920c;
  --marigold-soft: #fdf3e2;
  --marigold-line: #f3d9a8;

  --red:     #c62a2f;
  --red-soft:#fdf0ef;
  --red-line:#f3cdcb;
  --green:   #17794a;
  --green-soft:#eef8f2;
  --green-line:#bfe3d0;

  --bg: var(--cream);
  --surface: var(--paper);

  --radius: 10px;
  --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  --sans: Inter, "Noto Sans", system-ui, -apple-system, Segoe UI, Roboto, sans-serif;

  font-family: var(--sans);
  color: var(--text);
  font-size: 15px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}

.inv[data-theme="dark"] {
  --paper:   #161b22;
  --cream:   #0d1117;
  --raised:  #1c2530;
  --line:    #2b3744;
  --line-soft: #222c37;
  --text:    #e6edf3;
  --text-dim:#97a3b0;
  --ink:     #e6edf3;
  --marigold:#f5a524;
  --marigold-soft: #2a2010;
  --marigold-line: #4a3a16;
  --red:     #f0575c;
  --red-soft:#2a1416;
  --red-line:#4d2225;
  --green:   #3fb983;
  --green-soft:#0f241a;
  --green-line:#1d4330;
  --bg: var(--cream);
  --surface: var(--paper);
}

/* Scripts that need their own face. */
.inv[data-script="Devanagari"] { font-family: "Noto Sans Devanagari", var(--sans); }
.inv[data-script="Bengali"]    { font-family: "Noto Sans Bengali", var(--sans); }
.inv[data-script="Tamil"]      { font-family: "Noto Sans Tamil", var(--sans); }
.inv[data-script="Telugu"]     { font-family: "Noto Sans Telugu", var(--sans); }
.inv[data-script="Kannada"]    { font-family: "Noto Sans Kannada", var(--sans); }
.inv[data-script="Malayalam"]  { font-family: "Noto Sans Malayalam", var(--sans); }
.inv[data-script="Gujarati"]   { font-family: "Noto Sans Gujarati", var(--sans); }
.inv[data-script="Gurmukhi"]   { font-family: "Noto Sans Gurmukhi", var(--sans); }
.inv[data-script="Oriya"]      { font-family: "Noto Sans Oriya", var(--sans); }
.inv[data-script="Arabic"]     { font-family: "Noto Nastaliq Urdu", "Noto Naskh Arabic", var(--sans); line-height: 2; }
.inv[data-script="OlChiki"]    { font-family: "Noto Sans Ol Chiki", var(--sans); }
.inv[data-script="MeeteiMayek"]{ font-family: "Noto Sans Meetei Mayek", var(--sans); }

.inv[dir="rtl"] { direction: rtl; }

/* The site gives every <section> its own page-sized padding. Not in here. */
.inv section { padding: 0; border: 0; }

/* ---------------------------------------------------------------- *
 * language pills + the explain button
 * ---------------------------------------------------------------- */

.inv-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

.inv-pill {
  font: inherit; font-size: 13px; cursor: pointer;
  border: 1px solid var(--line); background: var(--paper); color: var(--text-dim);
  border-radius: 999px; padding: 5px 13px; white-space: nowrap; line-height: 1.4;
}
.inv-pill:hover { border-color: var(--ink); color: var(--text); }
.inv-pill[aria-pressed="true"] {
  background: var(--ink); border-color: var(--ink); color: var(--paper); font-weight: 500;
}
.inv-pill-more { color: var(--text-dim); }

.inv-explain {
  font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  background: var(--ink); color: var(--paper); border: 1px solid var(--ink);
  border-radius: 999px; padding: 6px 15px;
  display: inline-flex; align-items: center; gap: 7px; white-space: nowrap;
}
.inv-explain:hover:not(:disabled) { opacity: .88; }
.inv-explain:disabled { opacity: .5; cursor: not-allowed; }
.inv-explain[data-speaking="true"] { background: var(--marigold); border-color: var(--marigold); color: #1a1205; }

.inv-speaker { width: 15px; height: 15px; flex: none; }
@keyframes inv-pulse { 0%,100% { opacity: 1 } 50% { opacity: .45 } }
.inv-explain[data-speaking="true"] .inv-speaker { animation: inv-pulse 1.4s ease-in-out infinite; }

/* ---------------------------------------------------------------- *
 * language picker
 * ---------------------------------------------------------------- */

.inv-picker-backdrop {
  position: fixed; inset: 0; background: rgba(15,18,22,0.42);
  display: grid; place-items: center; z-index: 2147483000; padding: 16px;
}
.inv-picker {
  background: var(--paper); border: 1px solid var(--line);
  border-radius: 14px; width: min(560px, 100%);
  max-height: min(78vh, 640px); overflow: auto; padding: 20px;
  box-shadow: 0 18px 50px rgba(0,0,0,.18);
}
.inv-picker h2 { margin: 0 0 4px; font-size: 17px; }
.inv-picker-note { color: var(--text-dim); font-size: 13px; margin: 0 0 14px; }
.inv-picker-group { color: var(--text-dim); font-size: 11px; letter-spacing: .09em;
  text-transform: uppercase; margin: 16px 0 8px; }
.inv-picker-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 7px; }
.inv-lang {
  font: inherit; text-align: start; cursor: pointer;
  background: var(--cream); border: 1px solid var(--line); color: var(--text);
  border-radius: var(--radius); padding: 9px 11px; line-height: 1.3;
}
.inv-lang:hover { border-color: var(--ink); }
.inv-lang[aria-pressed="true"] { border-color: var(--ink); background: var(--marigold-soft); }
.inv-lang b { display: block; font-weight: 600; font-size: 15px; }
.inv-lang span { color: var(--text-dim); font-size: 11px; }

/* ---------------------------------------------------------------- *
 * the panel
 * ---------------------------------------------------------------- */

.inv-panel {
  display: flex; flex-direction: column; height: 100%;
  background: var(--paper); min-width: 0;
  border: 1px solid var(--line); border-radius: 12px; overflow: hidden;
}

.inv-head {
  flex: none; display: flex; align-items: center; justify-content: space-between;
  gap: 10px; padding: 11px 15px; border-bottom: 1px solid var(--line-soft);
}
.inv-brand { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.inv-brand b { font-size: 14px; letter-spacing: -0.01em; }
.inv-brand span { color: var(--text-dim); font-size: 11.5px; unicode-bidi: isolate; direction: ltr;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* All five tabs stay in view in every language: long names wrap onto a second
   line instead of pushing the last tab, the chatbot, off the edge. */
.inv-tabs { flex: none; display: flex; padding: 0 8px; border-bottom: 1px solid var(--line-soft);
  overflow-x: auto; scrollbar-width: none; }
.inv-tabs::-webkit-scrollbar { display: none; }
.inv-tab {
  font: inherit; background: none; border: 0; cursor: pointer; color: var(--text-dim);
  padding: 10px 7px; border-bottom: 2px solid transparent;
  flex: 1 1 auto; min-width: min-content; text-align: start;
  display: flex; flex-direction: column; gap: 1px; align-items: flex-start;
}
.inv-tab b { font-size: 13px; font-weight: 600; line-height: 1.35; }
.inv-tab span { font-size: 10.5px; opacity: .8; line-height: 1.35; }
.inv[data-script="Arabic"] .inv-tab b, .inv[data-script="Arabic"] .inv-tab span { line-height: 1.9; }
.inv-tab:hover:not(:disabled) { color: var(--text); }
.inv-tab[aria-selected="true"] { color: var(--text); border-bottom-color: var(--ink); }
.inv-tab:disabled { opacity: .38; cursor: not-allowed; }

.inv-body { flex: 1; overflow-y: auto; padding: 16px; min-height: 0; }

.inv-foot { flex: none; padding: 8px 15px; border-top: 1px solid var(--line-soft);
  color: var(--text-dim); font-size: 11px; }

/* ---------------------------------------------------------------- *
 * shared bits
 * ---------------------------------------------------------------- */

.inv-lead { color: var(--text-dim); font-size: 13.5px; margin: 0 0 12px; }
.inv-sub {
  margin: 0 0 4px; font-size: 11px; font-weight: 600;
  letter-spacing: .07em; text-transform: uppercase; color: var(--text-dim);
}

.inv-btn {
  font: inherit; font-size: 14px; cursor: pointer; border-radius: 8px;
  border: 1px solid var(--line); background: var(--paper); color: var(--text);
  padding: 8px 14px; display: inline-flex; align-items: center; gap: 7px;
}
.inv-btn:hover:not(:disabled) { border-color: var(--ink); }
.inv-btn:disabled { opacity: .45; cursor: not-allowed; }
.inv-btn-primary { background: var(--ink); border-color: var(--ink); color: var(--paper); font-weight: 500; }
.inv-btn-primary:hover:not(:disabled) { opacity: .88; }
.inv-btn-row { display: flex; flex-wrap: wrap; gap: 8px; }

.inv-input, .inv-textarea {
  font: inherit; width: 100%; color: var(--text);
  background: var(--paper); border: 1px solid var(--line);
  border-radius: 8px; padding: 9px 11px;
}
.inv-textarea { min-height: 76px; resize: vertical; }
.inv-input:focus, .inv-textarea:focus { outline: 2px solid var(--marigold); outline-offset: -1px; }
.inv-num { max-width: 130px; font-family: var(--mono); font-size: 17px; }

.inv-card { background: var(--cream); border: 1px solid var(--line-soft);
  border-radius: var(--radius); padding: 13px; }

.inv-note { font-size: 12.5px; color: var(--text-dim); margin-top: 9px; }
.inv-error { background: var(--red-soft); border: 1px solid var(--red-line); color: var(--red);
  border-radius: 8px; padding: 9px 11px; font-size: 13px; margin-bottom: 12px; }

/* ---------------------------------------------------------------- *
 * Samjho
 * ---------------------------------------------------------------- */

.inv-sentences p {
  margin: 0 0 7px; padding: 6px 10px; border-radius: 7px;
  border-inline-start: 2px solid transparent;
  transition: background .18s ease, border-color .18s ease;
}
.inv-sentences p[data-current="true"] {
  background: var(--marigold-soft); border-inline-start-color: var(--marigold);
}
.inv-sentences p[data-done="true"]:not([data-current="true"]) { color: var(--text-dim); }

.inv-controls { display: flex; flex-wrap: wrap; gap: 6px; margin: 14px 0 0;
  padding-top: 13px; border-top: 1px solid var(--line-soft); }
.inv-controls .inv-btn { padding: 5px 11px; font-size: 13px; }
.inv-pace { color: var(--text-dim); font-size: 12px; align-self: center;
  font-family: var(--mono); margin-inline-start: 4px; }

/* ---------------------------------------------------------------- *
 * Parkho — the verdict
 * ---------------------------------------------------------------- */

.inv-verdict { border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 15px; }
.inv-verdict-fail { background: var(--red-soft); border: 1px solid var(--red-line); }
.inv-verdict-pass { background: var(--green-soft); border: 1px solid var(--green-line); }
.inv-verdict-slow { background: var(--marigold-soft); border: 1px solid var(--marigold-line); }

.inv-verdict h3 { margin: 0; font-size: 30px; line-height: 1.1; letter-spacing: -0.02em; }
.inv-verdict-fail h3 { color: var(--red); }
.inv-verdict-pass h3 { color: var(--green); }
.inv-verdict-slow h3 { color: var(--marigold); font-size: 22px; }
.inv-verdict p { margin: 4px 0 0; font-size: 14px; }
.inv-verdict small { display: block; margin-top: 7px; color: var(--text-dim); font-size: 12px; }

.inv-grid { display: grid; gap: 8px; margin-bottom: 15px; grid-template-columns: 1fr 1fr; }
.inv-grid > :first-child { grid-column: 1 / -1; }
.inv-kv { margin: 0; background: var(--cream); border: 1px solid var(--line-soft);
  border-radius: 8px; padding: 8px 11px; }
.inv-kv dt { color: var(--text-dim); font-size: 10.5px; letter-spacing: .07em;
  text-transform: uppercase; margin: 0 0 2px; }
.inv-kv dd { margin: 0; font-family: var(--mono); font-size: 14.5px; word-break: break-word; }
.inv-kv-bad dd { color: var(--red); font-weight: 600; }
.inv-kv-good dd { color: var(--green); font-weight: 600; }

/* side by side */
.inv-race { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.inv-race-col h4 { margin: 0 0 9px; font-size: 11.5px; letter-spacing: .06em;
  text-transform: uppercase; color: var(--text-dim); }
.inv-race-col[data-side="yours"] h4 { color: var(--red); }
.inv-race-col[data-side="best"] h4 { color: var(--green); }

/* the blocks: each item drawn on a shared timeline */
.inv-track { position: relative; height: 26px; margin-bottom: 5px; }
.inv-block {
  position: absolute; top: 0; height: 26px;
  border-radius: 6px; display: grid; place-items: center;
  font-family: var(--mono); font-size: 11.5px; font-weight: 600;
  border: 1px solid; white-space: nowrap; overflow: hidden;
  opacity: 0; animation: inv-in .3s ease forwards;
}
@keyframes inv-in { to { opacity: 1 } }
.inv-block[data-kept="true"] {
  background: var(--marigold-soft); border-color: var(--marigold); color: #8a5a06;
}
.inv-block[data-kept="false"] {
  background: transparent; border-color: var(--line); color: var(--text-dim);
  border-style: dashed; text-decoration: line-through;
}
.inv[data-theme="dark"] .inv-block[data-kept="true"] { color: var(--marigold); }

.inv-axis { position: relative; height: 15px; border-top: 1px solid var(--line);
  margin-top: 2px; font-family: var(--mono); font-size: 9.5px; color: var(--text-dim); }
.inv-axis span { position: absolute; top: 2px; transform: translateX(-50%); }

.inv-score { margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--line-soft);
  font-family: var(--mono); font-size: 12px; color: var(--text-dim);
  display: flex; align-items: baseline; gap: 7px; }
.inv-score b { font-size: 24px; color: var(--text); line-height: 1; }
.inv-race-col[data-side="yours"] .inv-score b { color: var(--red); }
.inv-race-col[data-side="best"] .inv-score b { color: var(--green); }

.inv-steplist { margin-top: 9px; }
.inv-stepline { font-size: 11.5px; color: var(--text-dim); margin-bottom: 3px; }
.inv-stepline b { font-family: var(--mono); color: var(--text); font-weight: 600; }

/* ---------------------------------------------------------------- *
 * Socho
 * ---------------------------------------------------------------- */

.inv-rule-card {
  background: var(--marigold-soft); border: 1px solid var(--marigold-line);
  border-radius: var(--radius); padding: 13px; margin: 13px 0;
}
.inv-rule-card b { font-size: 16px; }

.inv-mic {
  width: 100%; justify-content: center; padding: 14px; font-size: 15px;
  border-radius: 10px;
}
.inv-mic[data-recording="true"] { background: var(--red); border-color: var(--red); color: #fff; }

.inv-mic-round {
  width: 56px; height: 56px; border-radius: 50%; padding: 0;
  display: grid; place-items: center; margin: 0 auto;
  background: #2563eb; border-color: #2563eb; color: #fff;
}
.inv-mic-round[data-recording="true"] { background: var(--red); border-color: var(--red); }

.inv-transcripts { display: grid; gap: 8px; margin: 12px 0; }
.inv-transcript-tag { font-size: 11px; color: var(--text-dim); font-family: var(--mono); margin-bottom: 3px; }

/* ---------------------------------------------------------------- *
 * chat
 * ---------------------------------------------------------------- */

.inv-chat { display: flex; flex-direction: column; gap: 9px; }
.inv-msg { padding: 9px 12px; border-radius: 12px; max-width: 88%; font-size: 14px; }
.inv-msg-user { background: var(--ink); color: var(--paper); align-self: flex-end; border-bottom-right-radius: 3px; }
.inv-msg-bot { background: var(--cream); border: 1px solid var(--line-soft);
  align-self: flex-start; border-bottom-left-radius: 3px; }
.inv-chat-form { display: flex; gap: 7px; margin-top: 12px; }

/* ---------------------------------------------------------------- *
 * narrow screens
 * ---------------------------------------------------------------- */

@media (max-width: 420px) {
  .inv { font-size: 14px; }
  .inv-body { padding: 12px; }
  .inv-race { grid-template-columns: 1fr; }
  .inv-verdict h3 { font-size: 25px; }
  .inv-tab span { display: none; }
  .inv-tabs { padding: 0 5px; }
  .inv-tab { padding: 10px 5px; }
  .inv-tab b { font-size: 12.5px; }
}

@media (prefers-reduced-motion: reduce) {
  .inv *, .inv *::before, .inv *::after {
    animation-duration: .001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .001ms !important;
  }
  .inv-block { opacity: 1; }
}

/* ---------------------------------------------------------------- *
 * the palette — opens over the page like Spotlight
 * ---------------------------------------------------------------- */

.inv-spot-backdrop {
  position: fixed; inset: 0; z-index: 2147483000;
  background: rgba(10, 13, 16, .42);
  -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px);
  display: flex; justify-content: center; align-items: flex-start;
  padding: 11vh 16px 16px;
}

.inv-spot {
  width: min(660px, 100%); max-height: 76vh;
  background: var(--paper); border: 1px solid var(--line);
  border-radius: 16px; overflow: hidden;
  display: flex; flex-direction: column;
  box-shadow: 0 28px 80px rgba(0,0,0,.34), 0 2px 8px rgba(0,0,0,.12);
  animation: inv-drop .17s cubic-bezier(.2,.8,.3,1);
}
@keyframes inv-drop {
  from { opacity: 0; transform: translateY(-10px) scale(.985) }
  to   { opacity: 1; transform: none }
}

.inv-spot-ask {
  display: flex; align-items: center; gap: 11px;
  padding: 15px 17px; border-bottom: 1px solid var(--line-soft);
}
.inv-spot-ask input {
  flex: 1; min-width: 0; font: inherit; font-size: 16.5px;
  border: 0; outline: none; background: none; color: var(--text);
}
.inv-spot-ask input::placeholder { color: var(--text-dim); }

.inv-spot-mic {
  flex: none; width: 34px; height: 34px; border-radius: 50%;
  border: 1px solid var(--line); background: var(--paper); color: var(--text-dim);
  display: grid; place-items: center; cursor: pointer; padding: 0;
}
.inv-spot-mic svg { width: 17px; height: 17px; display: block; }
.inv-spot-mic:hover { border-color: var(--ink); color: var(--text); }
.inv-spot-mic[data-recording="true"] {
  background: var(--red); border-color: var(--red); color: #fff;
}

.inv-spot-hint {
  flex: none; font-family: var(--mono); font-size: 10.5px; color: var(--text-dim);
  border: 1px solid var(--line); border-radius: 5px; padding: 2px 6px;
}

.inv-spot-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.inv-spot-body .inv-panel { border: 0; border-radius: 0; height: 100%; }
.inv-spot-body .inv-head { display: none; }

/* the floating trigger, bottom right, out of the page's way */
.inv-ext-launcher {
  position: fixed; bottom: 20px; right: 20px; z-index: 2147482999;
  display: flex; align-items: center; gap: 8px;
  background: var(--ink); color: var(--paper);
  border: 0; border-radius: 999px; padding: 10px 16px;
  font-family: var(--sans); font-size: 13.5px; font-weight: 500; cursor: pointer;
  box-shadow: 0 6px 22px rgba(0,0,0,.26);
}
.inv-ext-launcher:hover { opacity: .9; }
.inv-ext-launcher kbd {
  font-family: var(--mono); font-size: 10.5px; opacity: .72;
  border: 1px solid rgba(255,255,255,.3); border-radius: 4px; padding: 1px 5px;
}

/* ---------------------------------------------------------------- *
 * follow-up chips, and the numbered walkthrough
 * ---------------------------------------------------------------- */

.inv-chips {
  display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 10px;
}
.inv-chip {
  font: inherit; font-size: 12.5px; line-height: 1.4; text-align: start;
  cursor: pointer; color: var(--text);
  background: var(--cream); border: 1px solid var(--line);
  border-radius: 999px; padding: 6px 12px;
}
.inv-chip:hover { border-color: var(--marigold); color: var(--marigold); }

.inv-walk { margin: 11px 0 0; padding: 0; list-style: none; counter-reset: inv-walk; }
.inv-walk li {
  counter-increment: inv-walk;
  position: relative; padding-inline-start: 28px; margin-bottom: 9px;
  font-size: 14px; line-height: 1.6;
}
.inv-walk li::before {
  content: counter(inv-walk);
  position: absolute; inset-inline-start: 0; top: 2px;
  width: 19px; height: 19px; border-radius: 50%;
  background: var(--marigold-soft); border: 1px solid var(--marigold-line);
  color: var(--marigold);
  font-family: var(--mono); font-size: 10.5px; font-weight: 600;
  display: grid; place-items: center;
}

.inv-sr {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;
}
`;
