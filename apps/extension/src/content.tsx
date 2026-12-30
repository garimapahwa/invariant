/**
 * The content script.
 *
 * It opens like Spotlight: ⌘K (Ctrl+K on Windows and Linux) drops a bar into
 * the middle of the page. Type a doubt, or hold the mic and say it out loud.
 * Escape closes it again. There is also a small pill bottom-right for anyone
 * who would rather click than remember a shortcut.
 *
 * Rules it keeps, strictly:
 *   - Problem pages only. Contest pages are excluded in the manifest and
 *     checked again here, because a manifest pattern is not a guarantee.
 *   - Everything lives in a shadow root. Nothing on the host page is read for
 *     styling, moved, hidden, clicked or submitted. We add one element to
 *     <body> and otherwise leave the page exactly as we found it.
 *   - The page's own keystrokes are left alone. The shortcut is ignored while
 *     the student is typing in the site's editor or any other field, so we
 *     never eat a keypress meant for the page.
 *   - The question text leaves the browser only after a press, and only to our
 *     own server, which does not store it.
 *   - The site changes pages without reloading, so we watch the address. On a
 *     change the audio stops and the palette closes, rather than quietly
 *     talking about the previous question.
 */

import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  LanguagePicker,
  PANEL_CSS,
  Panel,
  VoiceButton,
  makeT,
  scriptOf,
  useMic,
  usePickLanguage,
  useStoredLang,
  useVoice,
} from "@invariant/panel";
import { EXTENSION, PRODUCT, getLanguage, htmlLang } from "@invariant/config";
import { createExtensionTransport } from "./transport";

const HOST_ID = "invariant-root";
const DEMO_URL = `${PRODUCT.site}/demo`;

/* ------------------------------------------------------------------ *
 * reading the page
 * ------------------------------------------------------------------ */

function isProblemPage(): boolean {
  const { hostname, pathname } = location;
  if (hostname !== "leetcode.com") return false;
  if (!pathname.startsWith("/problems/")) return false;
  // Never on contests, and never on somebody's submission view.
  if (pathname.includes("/contest/")) return false;
  if (pathname.includes("/submissions/")) return false;
  return true;
}

function slugOf(): string {
  return location.pathname.split("/")[2] ?? "";
}

/**
 * The question text.
 *
 * The documented selector is checked first and then sanity-checked: a selector
 * that still matches but returns six characters has stopped working, and we
 * would rather say so than send rubbish to a model.
 */
function readQuestion(): { text: string; from: "page" | "selection" } | null {
  const el = document.querySelector(EXTENSION.descriptionSelector);
  const text = el instanceof HTMLElement ? el.innerText.trim() : "";
  if (text.length >= 80) return { text, from: "page" };

  const selected = window.getSelection()?.toString().trim() ?? "";
  if (selected.length >= 80) return { text: selected, from: "selection" };

  return null;
}

/** Only this one question can have an idea tested, via Question A's engine. */
function engineIdFor(slug: string): string | null {
  return slug === EXTENSION.testableSlug ? "bookings" : null;
}

/**
 * Is the student typing into something of the site's own?
 *
 * If so the shortcut is not ours to take. The editor on a problem page is a
 * contenteditable, so `isContentEditable` matters as much as the tag name.
 */
function typingOnPage(): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/* ------------------------------------------------------------------ *
 * the app
 * ------------------------------------------------------------------ */

function App() {
  const [lang, setLang] = useStoredLang();
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [slug, setSlug] = useState(slugOf());
  const [question, setQuestion] = useState<{ text: string; from: string } | null>(null);
  const [missing, setMissing] = useState(false);
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<{ text: string; nonce: number } | undefined>();

  const transport = useRef(createExtensionTransport()).current;
  const t = makeT(lang);
  const inputRef = useRef<HTMLInputElement>(null);
  const dir = getLanguage(lang)?.dir ?? "ltr";

  // The question text is only read when the student asks for something, never
  // on page load, and it is held in memory only for as long as the palette is open.
  const ensureQuestion = useCallback((): string | null => {
    const found = readQuestion();
    if (!found) {
      setMissing(true);
      return null;
    }
    setMissing(false);
    setQuestion(found);
    return found.text;
  }, []);

  const voice = useVoice(transport, question?.text ?? "", lang);
  const { pick, explain, onTab } = usePickLanguage(lang, setLang, voice);

  /** Send whatever is in the bar to the doubts tab. */
  const ask = useCallback(
    (text: string) => {
      const message = text.trim();
      if (!message) return;
      if (!ensureQuestion()) return;
      setDraft("");
      setAsked({ text: message, nonce: Date.now() });
    },
    [ensureQuestion],
  );

  // A spoken doubt goes the same way a typed one does: into the bar first, so
  // the student can see what was heard and fix it before it is sent.
  const mic = useMic(transport, lang, (text) => {
    setDraft(text);
    requestAnimationFrame(() => inputRef.current?.focus());
  });

  const show = useCallback(() => {
    setOpen(true);
    ensureQuestion();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [ensureQuestion]);

  /*
   * However it was closed, closed means quiet: no voice carrying on with nothing
   * on screen to stop it, no open microphone, and no old doubt left behind to be
   * asked a second time when the palette next opens.
   */
  const stopVoice = voice.stop;
  const stopMic = mic.cancel;
  useEffect(() => {
    if (open) return;
    stopVoice();
    stopMic();
    setAsked(undefined);
  }, [open, stopVoice, stopMic]);

  /*
   * The pill, by position.
   *
   * Other extensions and the page itself can lay something invisible over the
   * corner, or swallow the click before React sees it. So a press anywhere
   * inside the pill's own box opens the palette, whatever is on top of it.
   */
  const pillRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) return;
    const onDown = (e: PointerEvent) => {
      const box = pillRef.current?.getBoundingClientRect();
      if (!box || e.button !== 0) return;
      const { clientX: x, clientY: y } = e;
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) return;
      e.preventDefault();
      e.stopPropagation();
      show();
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [open, show]);

  /* ---- ⌘K to open, Escape to close ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && picking) {
        e.preventDefault();
        setPicking(false);
        return;
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
        voice.stop();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        // Only steal the shortcut when the student is not typing on the page.
        if (!open && typingOnPage()) return;
        e.preventDefault();
        e.stopPropagation();
        if (open) setOpen(false);
        else show();
      }
    };
    // Capture, so the site's own handler does not get there first.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, picking, show, voice]);

  /* ---- the site navigates without reloading ---- */
  useEffect(() => {
    let last = location.href;
    const check = () => {
      if (location.href === last) return;
      last = location.href;
      voice.stop();
      setQuestion(null);
      setMissing(false);
      setOpen(false);
      setDraft("");
      setAsked(undefined);
      setSlug(slugOf());
    };

    // Covers both the back button and the site's own pushState navigation.
    window.addEventListener("popstate", check);
    const id = window.setInterval(check, 500);
    return () => {
      window.removeEventListener("popstate", check);
      window.clearInterval(id);
    };
  }, [voice]);

  const engineId = engineIdFor(slug);

  const onSpeak = () => {
    const text = ensureQuestion();
    setOpen(true);
    if (text) explain();
  };

  const micLabel =
    mic.state === "recording"
      ? t("spot.listening")
      : mic.state === "working"
        ? t("spot.working")
        : t("spot.mic");

  return (
    <>
      {!open && (
        <button ref={pillRef} type="button" className="inv inv-ext-launcher" onClick={show}>
          {PRODUCT.name}
          <kbd>{navigator.platform.includes("Mac") ? "⌘K" : "Ctrl K"}</kbd>
        </button>
      )}

      {open && (
        <div
          className="inv inv-spot-backdrop"
          data-script={scriptOf(lang)}
          onPointerDown={(e) => {
            // Only a press on the backdrop itself closes it.
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="inv-spot" role="dialog" aria-label={PRODUCT.name}>
            <form
              className="inv-spot-ask"
              onSubmit={(e) => {
                e.preventDefault();
                ask(draft);
              }}
            >
              <input
                ref={inputRef}
                value={draft}
                lang={htmlLang(lang)}
                dir={dir}
                placeholder={t("spot.placeholder")}
                aria-label={t("spot.placeholder")}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button
                type="button"
                className="inv-spot-mic"
                data-recording={mic.state === "recording" ? "true" : "false"}
                aria-label={micLabel}
                title={micLabel}
                disabled={mic.state === "working"}
                onPointerDown={() => void mic.start()}
                onPointerUp={() => mic.stop()}
                onPointerLeave={() => mic.stop()}
                onPointerCancel={() => mic.stop()}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
              <span className="inv-spot-hint">esc</span>
            </form>

            {mic.error && <div className="inv-error">{t(mic.error)}</div>}

            <div className="inv-spot-body">
              {missing ? (
                <div className="inv inv-panel">
                  <div className="inv-body">
                    <div className="inv-card">
                      <p style={{ margin: 0 }}>{t("error.noQuestion")}</p>
                      <div className="inv-btn-row" style={{ marginTop: 11 }}>
                        <button
                          type="button"
                          className="inv-btn inv-btn-primary"
                          onClick={() => ensureQuestion()}
                        >
                          {t("check.retry")}
                        </button>
                      </div>
                    </div>
                  </div>
                  <footer className="inv-foot">{t("ext.notAffiliated")}</footer>
                </div>
              ) : (
                <>
                  <div className="inv-spot-voice">
                    <VoiceButton
                      lang={lang}
                      speaking={voice.state === "speaking" || voice.state === "loading"}
                      busy={voice.state === "loading"}
                      onSpeak={onSpeak}
                      onPick={pick}
                      onPickLanguage={() => setPicking(true)}
                      t={t}
                    />
                  </div>
                  <Panel
                    question={{
                      engineId,
                      text: question?.text ?? "",
                      title: slug,
                    }}
                    transport={transport}
                    lang={lang}
                    onLangChange={setLang}
                    voice={voice}
                    demoUrl={DEMO_URL}
                    chatPrefill={asked}
                    onTab={onTab}
                    showNotAffiliated
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {picking && (
        <div className="inv">
          <LanguagePicker
            lang={lang}
            onPick={(code) => {
              pick(code);
              setPicking(false);
            }}
            onClose={() => setPicking(false)}
            t={t}
          />
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ *
 * mounting — one element on the page, everything else inside a shadow root
 * ------------------------------------------------------------------ */

const EXTENSION_CSS = `
:host { all: initial; }

/* The voice button sits just above the tabs inside the palette. */
.inv-spot-voice {
  flex: none;
  padding: 12px 16px 0;
  display: flex;
  justify-content: flex-end;
}

@media (prefers-reduced-motion: reduce) {
  .inv-spot { animation: none; }
}
`;

let root: Root | null = null;

function mount() {
  if (!isProblemPage()) return;
  if (document.getElementById(HOST_ID)) return;

  const host = document.createElement("div");
  host.id = HOST_ID;
  // The host element itself carries no layout, so the page cannot shift.
  host.style.all = "initial";
  document.body.appendChild(host);

  // Seen from the page, a key pressed in our box comes from a plain <div>, so
  // the site's own shortcuts would fire while the student types a doubt.
  for (const type of ["keydown", "keyup", "keypress"]) {
    host.addEventListener(type, (e) => e.stopPropagation());
  }

  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = PANEL_CSS + EXTENSION_CSS;
  shadow.appendChild(style);

  // Noto faces have to be linked inside the shadow root to apply there.
  const fonts = document.createElement("link");
  fonts.rel = "stylesheet";
  fonts.href =
    "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700" +
    "&family=Noto+Sans+Devanagari:wght@400;600&family=Noto+Sans+Bengali:wght@400;600" +
    "&family=Noto+Sans+Tamil:wght@400;600&family=Noto+Sans+Telugu:wght@400;600" +
    "&family=Noto+Sans+Kannada:wght@400;600&family=Noto+Sans+Malayalam:wght@400;600" +
    "&family=Noto+Sans+Gujarati:wght@400;600&family=Noto+Sans+Gurmukhi:wght@400;600" +
    "&family=Noto+Sans+Oriya:wght@400;600&family=Noto+Nastaliq+Urdu:wght@400;600" +
    "&family=Noto+Naskh+Arabic:wght@400;600&family=Noto+Sans+Ol+Chiki" +
    "&family=Noto+Sans+Meetei+Mayek&display=swap";
  shadow.appendChild(fonts);

  const mountPoint = document.createElement("div");
  shadow.appendChild(mountPoint);

  root = createRoot(mountPoint);
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

function unmount() {
  root?.unmount();
  root = null;
  document.getElementById(HOST_ID)?.remove();
}

/**
 * The site swaps between problem and non-problem pages without reloading, so
 * mounting once at document_idle is not enough.
 */
function sync() {
  if (isProblemPage()) mount();
  else unmount();
}

sync();
window.addEventListener("popstate", sync);
window.setInterval(sync, 1000);
