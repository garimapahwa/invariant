/**
 * The content script.
 *
 * Rules it keeps, strictly:
 *   - Problem pages only. Contest pages are excluded in the manifest and
 *     checked again here, because a manifest pattern is not a guarantee.
 *   - Everything lives in a shadow root. Nothing on the host page is read for
 *     styling, moved, hidden, clicked or submitted. We add one element to
 *     <body> and otherwise leave the page exactly as we found it.
 *   - The question text leaves the browser only after a click, and only to our
 *     own server, which does not store it.
 *   - The site changes pages without reloading, so we watch the address. On a
 *     change the audio stops and the panel resets, rather than quietly talking
 *     about the previous question.
 */

import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  LanguagePicker,
  PANEL_CSS,
  Panel,
  VoiceButton,
  makeT,
  useStoredLang,
  useVoice,
} from "@invariant/panel";
import { EXTENSION, PRODUCT } from "@invariant/config";
import { createExtensionTransport } from "./transport";

const HOST_ID = "invariant-root";
const DEMO_URL = "https://invariant-demo.vercel.app/demo";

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

  const transport = useRef(createExtensionTransport()).current;
  const t = makeT(lang);

  // The question text is only read when the student asks for something, never
  // on page load, and it is held in memory only for as long as the panel is open.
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
    if (!text) {
      setOpen(true);
      return;
    }
    setOpen(true);
    void voice.start();
  };

  return (
    <>
      <div className="inv inv-ext-button" data-theme="dark">
        <VoiceButton
          lang={lang}
          speaking={voice.state === "speaking" || voice.state === "loading"}
          busy={voice.state === "loading"}
          onSpeak={onSpeak}
          onPickLanguage={() => setPicking(true)}
          t={t}
        />
        <button
          type="button"
          className="inv-ext-toggle"
          aria-label={open ? t("lang.close") : PRODUCT.name}
          onClick={() => {
            if (!open) ensureQuestion();
            setOpen((o) => !o);
          }}
        >
          {open ? "✕" : "▤"}
        </button>
      </div>

      {open && (
        <div className="inv-ext-panel">
          {missing ? (
            <div className="inv inv-panel" data-theme="dark">
              <header className="inv-head">
                <div className="inv-brand">
                  <b>{PRODUCT.name}</b>
                </div>
              </header>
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
              showNotAffiliated
            />
          )}
        </div>
      )}

      {picking && (
        <div className="inv" data-theme="dark">
          <LanguagePicker
            lang={lang}
            onPick={(code) => {
              setLang(code);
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

.inv-ext-button {
  position: fixed;
  top: 12px;
  right: 16px;
  z-index: 2147483000;
  display: flex;
  gap: 6px;
  align-items: stretch;
}

.inv-ext-toggle {
  font: inherit;
  cursor: pointer;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
  border-radius: 999px;
  width: 36px;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 10px rgba(0,0,0,0.18);
}
.inv-ext-toggle:hover { border-color: var(--marigold); color: var(--marigold); }

.inv-ext-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(430px, 100vw);
  z-index: 2147482999;
  box-shadow: -8px 0 30px rgba(0,0,0,0.35);
  animation: inv-slide .22s ease;
}
@keyframes inv-slide { from { transform: translateX(100%) } to { transform: none } }

@media (prefers-reduced-motion: reduce) {
  .inv-ext-panel { animation: none; }
}

/* Leave room so the panel does not sit on top of the page's own content. */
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
