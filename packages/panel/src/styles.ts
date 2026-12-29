/**
 * The panel's stylesheet, as a string.
 *
 * It is a string rather than a .css file because the extension injects it into
 * a shadow root, where a bundler's normal CSS handling cannot reach. The web
 * demo injects the same string, so both surfaces look identical by
 * construction rather than by discipline.
 *
 * Everything is scoped under .inv — nothing leaks onto a host page.
 */

export const PANEL_CSS = `
.inv, .inv * { box-sizing: border-box; }

.inv {
  /* deep ink, warm marigold, and a red and green you can tell apart */
  --ink-900: #0d1117;
  --ink-800: #141b24;
  --ink-700: #1c2530;
  --ink-600: #27323f;
  --ink-500: #3a4858;
  --text:    #e6edf3;
  --text-dim:#9aa7b4;
  --marigold:#f5a524;
  --marigold-soft: rgba(245,165,36,0.14);
  --red:     #e5484d;
  --red-soft:rgba(229,72,77,0.13);
  --green:   #30a46c;
  --green-soft: rgba(48,164,108,0.13);

  --bg: var(--ink-900);
  --surface: var(--ink-800);
  --raised: var(--ink-700);
  --line: var(--ink-600);

  --radius: 10px;
  --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  --sans: Inter, "Noto Sans", system-ui, -apple-system, Segoe UI, Roboto, sans-serif;

  font-family: var(--sans);
  color: var(--text);
  font-size: 15px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}

.inv[data-theme="light"] {
  --bg: #fbfaf7;
  --surface: #ffffff;
  --raised: #f3f1ec;
  --line: #e2ded4;
  --text: #1a1f26;
  --text-dim: #5c6773;
  --marigold: #b26a00;
  --marigold-soft: rgba(245,165,36,0.18);
  --red: #c62a2f;
  --green: #1a7f4e;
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

/* ---------------------------------------------------------------- *
 * the voice button — top right, always visible
 * ---------------------------------------------------------------- */

.inv-voice {
  display: inline-flex; align-items: stretch;
  border: 1px solid var(--line);
  background: var(--surface);
  border-radius: 999px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0,0,0,0.18);
}

.inv-voice button {
  font: inherit; color: inherit; background: none; border: 0;
  padding: 7px 13px; cursor: pointer; display: inline-flex;
  align-items: center; gap: 7px; white-space: nowrap;
}
.inv-voice button:hover { background: var(--marigold-soft); }
.inv-voice button:focus-visible { outline: 2px solid var(--marigold); outline-offset: -2px; }
.inv-voice .inv-voice-lang {
  border-inline-start: 1px solid var(--line);
  color: var(--text-dim); font-size: 13px;
}
.inv-voice .inv-voice-lang:hover { color: var(--text); }
.inv-voice[data-speaking="true"] .inv-voice-main { color: var(--marigold); }

.inv-speaker { width: 16px; height: 16px; flex: none; }

/* soft pulse while speaking, off when motion is reduced */
@keyframes inv-pulse { 0%,100% { opacity: 1 } 50% { opacity: 0.45 } }
.inv-voice[data-speaking="true"] .inv-speaker { animation: inv-pulse 1.4s ease-in-out infinite; }

/* ---------------------------------------------------------------- *
 * language picker
 * ---------------------------------------------------------------- */

.inv-picker-backdrop {
  position: fixed; inset: 0; background: rgba(0,0,0,0.5);
  display: grid; place-items: center; z-index: 2147483000; padding: 16px;
}
.inv-picker {
  background: var(--surface); border: 1px solid var(--line);
  border-radius: 14px; width: min(560px, 100%);
  max-height: min(78vh, 640px); overflow: auto; padding: 18px;
}
.inv-picker h2 { margin: 0 0 4px; font-size: 17px; }
.inv-picker-note { color: var(--text-dim); font-size: 13px; margin: 0 0 14px; }
.inv-picker-group { color: var(--text-dim); font-size: 11px; letter-spacing: .09em;
  text-transform: uppercase; margin: 16px 0 8px; }
.inv-picker-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 7px; }
.inv-lang {
  font: inherit; text-align: start; cursor: pointer;
  background: var(--raised); border: 1px solid transparent; color: var(--text);
  border-radius: var(--radius); padding: 9px 11px; line-height: 1.3;
}
.inv-lang:hover { border-color: var(--marigold); }
.inv-lang[aria-pressed="true"] { border-color: var(--marigold); background: var(--marigold-soft); }
.inv-lang b { display: block; font-weight: 600; font-size: 15px; }
.inv-lang span { color: var(--text-dim); font-size: 11px; }

/* ---------------------------------------------------------------- *
 * the panel itself
 * ---------------------------------------------------------------- */

.inv-panel {
  display: flex; flex-direction: column; height: 100%;
  background: var(--bg); border-inline-start: 1px solid var(--line);
  min-width: 0;
}

.inv-head {
  display: flex; align-items: center; justify-content: space-between;
  gap: 10px; padding: 11px 14px; border-bottom: 1px solid var(--line);
  background: var(--surface);
}
.inv-brand { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.inv-brand b { font-size: 14px; letter-spacing: -0.01em; }
.inv-brand span { color: var(--text-dim); font-size: 11.5px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.inv-tabs { display: flex; gap: 2px; padding: 8px 10px 0; border-bottom: 1px solid var(--line);
  background: var(--surface); overflow-x: auto; }
.inv-tab {
  font: inherit; background: none; border: 0; cursor: pointer; color: var(--text-dim);
  padding: 7px 11px 9px; border-bottom: 2px solid transparent; white-space: nowrap;
  display: flex; flex-direction: column; gap: 1px; align-items: flex-start;
}
.inv-tab b { font-size: 13.5px; font-weight: 600; }
.inv-tab span { font-size: 10.5px; opacity: .75; }
.inv-tab:hover { color: var(--text); }
.inv-tab[aria-selected="true"] { color: var(--marigold); border-bottom-color: var(--marigold); }
.inv-tab:disabled { opacity: .35; cursor: not-allowed; }

.inv-body { flex: 1; overflow-y: auto; padding: 16px; min-height: 0; }

.inv-foot { padding: 8px 14px; border-top: 1px solid var(--line);
  color: var(--text-dim); font-size: 11px; background: var(--surface); }

/* ---------------------------------------------------------------- *
 * shared bits
 * ---------------------------------------------------------------- */

.inv-lead { color: var(--text-dim); font-size: 13.5px; margin: 0 0 12px; }

.inv-btn {
  font: inherit; cursor: pointer; border-radius: var(--radius);
  border: 1px solid var(--line); background: var(--raised); color: var(--text);
  padding: 8px 14px; display: inline-flex; align-items: center; gap: 7px;
}
.inv-btn:hover:not(:disabled) { border-color: var(--marigold); }
.inv-btn:disabled { opacity: .45; cursor: not-allowed; }
.inv-btn-primary { background: var(--marigold); border-color: var(--marigold); color: #1a1205; font-weight: 600; }
.inv-btn-primary:hover:not(:disabled) { filter: brightness(1.07); }
.inv-btn-row { display: flex; flex-wrap: wrap; gap: 8px; }

.inv-input, .inv-textarea {
  font: inherit; width: 100%; color: var(--text);
  background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius); padding: 9px 11px;
}
.inv-textarea { min-height: 76px; resize: vertical; }
.inv-input:focus, .inv-textarea:focus { outline: 2px solid var(--marigold); outline-offset: -1px; border-color: transparent; }
.inv-num { max-width: 130px; font-family: var(--mono); font-size: 17px; }

.inv-card { background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius); padding: 13px; }

.inv-note { font-size: 12.5px; color: var(--text-dim); margin-top: 9px; }
.inv-error { background: var(--red-soft); border: 1px solid var(--red);
  border-radius: var(--radius); padding: 9px 11px; font-size: 13px; margin-bottom: 12px; }

/* ---------------------------------------------------------------- *
 * Samjho — the retelling, sentence by sentence
 * ---------------------------------------------------------------- */

.inv-sentences p {
  margin: 0 0 9px; padding: 5px 9px; border-radius: 7px;
  border-inline-start: 2px solid transparent; transition: background .18s ease, border-color .18s ease;
}
.inv-sentences p[data-current="true"] {
  background: var(--marigold-soft); border-inline-start-color: var(--marigold);
}
.inv-sentences p[data-done="true"]:not([data-current="true"]) { color: var(--text-dim); }

.inv-controls { display: flex; flex-wrap: wrap; gap: 6px; margin: 14px 0 0;
  padding-top: 13px; border-top: 1px solid var(--line); }
.inv-controls .inv-btn { padding: 6px 11px; font-size: 13px; }
.inv-pace { color: var(--text-dim); font-size: 12px; align-self: center;
  font-family: var(--mono); margin-inline-start: 4px; }

/* ---------------------------------------------------------------- *
 * Parkho — the verdict
 * ---------------------------------------------------------------- */

.inv-verdict { border-radius: 12px; padding: 17px; text-align: center; margin-bottom: 15px; }
.inv-verdict-fail { background: var(--red-soft); border: 1px solid var(--red); }
.inv-verdict-pass { background: var(--green-soft); border: 1px solid var(--green); }
.inv-verdict-slow { background: var(--marigold-soft); border: 1px solid var(--marigold); }

.inv-verdict h3 { margin: 0; font-size: 31px; line-height: 1.1; letter-spacing: -0.02em; }
.inv-verdict-fail h3 { color: var(--red); }
.inv-verdict-pass h3 { color: var(--green); }
.inv-verdict-slow h3 { color: var(--marigold); font-size: 23px; }
.inv-verdict p { margin: 5px 0 0; font-size: 14px; }
.inv-verdict small { display: block; margin-top: 7px; color: var(--text-dim); font-size: 12px; }

.inv-grid { display: grid; gap: 9px; margin-bottom: 15px; }
.inv-kv { background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius); padding: 9px 11px; }
.inv-kv dt { color: var(--text-dim); font-size: 11px; letter-spacing: .07em;
  text-transform: uppercase; margin: 0 0 3px; }
.inv-kv dd { margin: 0; font-family: var(--mono); font-size: 14.5px; word-break: break-word; }
.inv-kv-bad dd { color: var(--red); }
.inv-kv-good dd { color: var(--green); }

/* side by side */
.inv-race { display: grid; grid-template-columns: 1fr 1fr; gap: 11px; }
.inv-race-col h4 { margin: 0 0 8px; font-size: 12px; letter-spacing: .07em;
  text-transform: uppercase; color: var(--text-dim); }
.inv-race-col[data-side="yours"] h4 { color: var(--red); }
.inv-race-col[data-side="best"] h4 { color: var(--green); }

.inv-step {
  display: flex; align-items: baseline; gap: 8px; font-family: var(--mono); font-size: 13px;
  padding: 6px 9px; border-radius: 7px; background: var(--surface);
  border: 1px solid var(--line); margin-bottom: 5px;
  opacity: 0; transform: translateY(4px);
  animation: inv-in .26s ease forwards;
}
@keyframes inv-in { to { opacity: 1; transform: none } }
.inv-step[data-kept="false"] { opacity: .55; }
.inv-step[data-kept="false"] .inv-step-label { text-decoration: line-through; }
.inv-step-label { font-weight: 600; }
.inv-step-note { font-family: var(--sans); font-size: 11.5px; color: var(--text-dim); }
.inv-step[data-kept="true"] { border-inline-start: 2px solid var(--green); }
.inv-step[data-kept="false"] { border-inline-start: 2px solid var(--red); }

.inv-score { margin-top: 9px; font-family: var(--mono); font-size: 13px; color: var(--text-dim); }
.inv-score b { color: var(--text); font-size: 17px; }

/* ---------------------------------------------------------------- *
 * Socho — rule card and transcript
 * ---------------------------------------------------------------- */

.inv-rule-card {
  background: var(--marigold-soft); border: 1px solid var(--marigold);
  border-radius: var(--radius); padding: 13px; margin: 13px 0;
}
.inv-rule-card b { font-size: 16px; }
.inv-mic {
  width: 100%; justify-content: center; padding: 15px; font-size: 15px;
}
.inv-mic[data-recording="true"] { background: var(--red); border-color: var(--red); color: #fff; }
.inv-transcripts { display: grid; gap: 8px; margin: 12px 0; }
.inv-transcript-tag { font-size: 11px; color: var(--text-dim); font-family: var(--mono); }

/* ---------------------------------------------------------------- *
 * chat
 * ---------------------------------------------------------------- */

.inv-chat { display: flex; flex-direction: column; gap: 9px; }
.inv-msg { padding: 9px 12px; border-radius: 12px; max-width: 88%; font-size: 14px; }
.inv-msg-user { background: var(--marigold-soft); align-self: flex-end; border-bottom-right-radius: 3px; }
.inv-msg-bot { background: var(--surface); border: 1px solid var(--line);
  align-self: flex-start; border-bottom-left-radius: 3px; }
.inv-chat-form { display: flex; gap: 7px; margin-top: 12px; }

/* ---------------------------------------------------------------- *
 * narrow screens — readable at 360px
 * ---------------------------------------------------------------- */

@media (max-width: 420px) {
  .inv { font-size: 14px; }
  .inv-body { padding: 12px; }
  .inv-race { grid-template-columns: 1fr; }
  .inv-verdict h3 { font-size: 25px; }
  .inv-tab span { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .inv *, .inv *::before, .inv *::after {
    animation-duration: .001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .001ms !important;
  }
  .inv-step { opacity: 1; transform: none; }
}

.inv-sr {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;
}
`;
