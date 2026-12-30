/**
 * The panel. Opens from the right on both surfaces.
 *
 * The voice button is deliberately not rendered here — it belongs at the top
 * right of the question, which sits in a different place on the demo page than
 * it does over a live problem page. The host renders it and hands the same
 * `voice` object to this component, so the two stay in step.
 */

import { useEffect, useState } from "react";
import { PRODUCT, getLanguage } from "@invariant/config";
import type { Rule } from "@invariant/engine";
import { makeT } from "./strings/index";
import type { PanelProps, TabId } from "./types";
import type { Voice } from "./useVoice";
import { ruleWords } from "./engineText";
import { Samjho } from "./components/Samjho";
import { Check } from "./components/Check";
import { Socho } from "./components/Socho";
import { Parkho } from "./components/Parkho";
import { Chat } from "./components/Chat";

/** Which Noto face this language needs, for the data-script hook in the CSS. */
export function scriptOf(lang: string): string {
  const font = getLanguage(lang)?.font ?? "Inter";
  if (font.includes("Nastaliq") || font.includes("Naskh")) return "Arabic";
  if (font.includes("Ol Chiki")) return "OlChiki";
  if (font.includes("Meetei")) return "MeeteiMayek";
  const m = font.match(/Noto Sans (\w+)/);
  return m ? (m[1] as string) : "Latin";
}

export function Panel({
  question,
  transport,
  lang,
  voice,
  demoUrl,
  showNotAffiliated,
  prefill,
  chatPrefill,
  onTab,
  theme = "light",
}: PanelProps & { voice: Voice; theme?: "dark" | "light" }) {
  const t = makeT(lang);
  const [tab, setTab] = useState<TabId>("samjho");
  const [confirmed, setConfirmed] = useState<{
    rule: Rule;
    said: { text: string; lang: string };
  } | null>(null);
  // A follow-up tapped in Samjho, or typed into the palette bar. Either way it
  // is a doubt, so it goes to the doubts tab and is asked there.
  const [doubt, setDoubt] = useState<{ text: string; nonce: number } | undefined>();

  const canTest = question.engineId !== null;
  const language = getLanguage(lang);

  useEffect(() => onTab?.(tab), [onTab, tab]);

  // A sample answer picked on the demo page lands in Socho, ready to run.
  useEffect(() => {
    if (prefill && canTest) setTab("socho");
  }, [prefill, canTest]);

  // Anything typed into the palette bar is a doubt.
  useEffect(() => {
    if (!chatPrefill) return;
    setDoubt(chatPrefill);
    setTab("chat");
  }, [chatPrefill]);

  // The voice button sits outside the panel, so it can be pressed from any tab.
  // Go to the words it is reading, and to the error if there is one.
  useEffect(() => {
    if (voice.state === "loading") setTab("samjho");
  }, [voice.state]);

  const ask = (question: string) => {
    setDoubt({ text: question, nonce: Date.now() });
    setTab("chat");
  };

  const onConfirmed = (rule: Rule, said: { text: string; lang: string }) => {
    setConfirmed({ rule, said });
    setTab("parkho");
  };

  const tabs: { id: TabId; enabled: boolean }[] = [
    { id: "samjho", enabled: true },
    { id: "check", enabled: canTest },
    { id: "socho", enabled: canTest },
    { id: "parkho", enabled: canTest && confirmed !== null },
    { id: "chat", enabled: true },
  ];

  return (
    <div
      className="inv inv-panel"
      data-theme={theme === "dark" ? "dark" : undefined}
      data-script={scriptOf(lang)}
      dir={language?.dir ?? "ltr"}
    >
      <header className="inv-head">
        <div className="inv-brand">
          <b>{PRODUCT.name}</b>
          <span>{PRODUCT.tagline}</span>
        </div>
      </header>

      <nav className="inv-tabs" role="tablist">
        {tabs.map(({ id, enabled }) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="inv-tab"
            aria-selected={tab === id}
            disabled={!enabled}
            onClick={() => setTab(id)}
          >
            <b>{t(`tab.${id}` as never)}</b>
            <span>{t(`tab.${id}.sub` as never)}</span>
          </button>
        ))}
      </nav>

      <div className="inv-body" role="tabpanel">
        {voice.error && tab === "samjho" && <div className="inv-error">{t(voice.error === "rate_limit" ? "error.rateLimit" : "error.sarvam")}</div>}

        {tab === "samjho" && <Samjho voice={voice} lang={lang} onAsk={ask} t={t} />}

        {tab === "check" &&
          (canTest ? (
            <Check
              engineId={question.engineId as string}
              onExplainDifferently={() => {
                setTab("samjho");
                voice.unlock();
                void voice.start(Date.now() % 1000);
              }}
              t={t}
            />
          ) : (
            <CannotTest demoUrl={demoUrl} t={t} />
          ))}

        {tab === "socho" &&
          (canTest ? (
            <Socho
              transport={transport}
              engineId={question.engineId as string}
              lang={lang}
              onConfirmed={onConfirmed}
              prefill={prefill}
              t={t}
            />
          ) : (
            <CannotTest demoUrl={demoUrl} t={t} />
          ))}

        {tab === "parkho" &&
          (canTest && confirmed ? (
            <Parkho
              engineId={question.engineId as string}
              rule={confirmed.rule}
              readback={ruleWords(question.engineId as string, confirmed.rule, lang, confirmed.said)}
              onAgain={() => {
                setConfirmed(null);
                setTab("socho");
              }}
              t={t}
            />
          ) : (
            <CannotTest demoUrl={demoUrl} t={t} />
          ))}

        {/* Kept open behind the other tabs, so looking away does not lose the
            conversation or ask the last question again. */}
        <div hidden={tab !== "chat"}>
          <Chat
            key={question.text}
            transport={transport}
            questionText={question.text}
            lang={lang}
            prefill={doubt}
            t={t}
          />
        </div>
      </div>

      {showNotAffiliated && <footer className="inv-foot">{t("ext.notAffiliated")}</footer>}
    </div>
  );
}

function CannotTest({ demoUrl, t }: { demoUrl?: string; t: ReturnType<typeof makeT> }) {
  return (
    <div className="inv-card">
      <p style={{ margin: 0 }}>{t("ext.cantTest")}</p>
      {demoUrl && (
        <div className="inv-btn-row" style={{ marginTop: 11 }}>
          <a className="inv-btn inv-btn-primary" href={demoUrl} target="_blank" rel="noreferrer">
            {t("ext.demoLink")}
          </a>
        </div>
      )}
    </div>
  );
}
