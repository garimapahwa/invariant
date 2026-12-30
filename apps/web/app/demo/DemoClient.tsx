"use client";

/**
 * The working app.
 *
 * Our question on the left with the language pills and the Explain button at
 * its top right, the panel on the right. On a phone the two become tabs.
 * Sample answers sit under the question so somebody with no microphone, and a
 * minute, can still get all the way to a broken rule.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  LanguagePicker,
  PANEL_CSS,
  Panel,
  VoiceButton,
  makeT,
  usePickLanguage,
  useStoredLang,
  useVoice,
} from "@invariant/panel";
import { PRODUCT, htmlLang } from "@invariant/config";
import { createWebTransport } from "@/lib/transport";
import type { DemoQuestion } from "@/lib/questions";

/** Typed approaches, so a judge without a mic can still finish the round. */
const SAMPLES: Record<string, { lang: string; label: string; text: string; hint: string }[]> = {
  bookings: [
    { lang: "hi-IN", label: "हिन्दी", text: "jo booking sabse chhoti hai woh pehle lo", hint: "shortest first" },
    { lang: "ta-IN", label: "தமிழ்", text: "எந்த booking முதல்ல ஆரம்பிக்குதோ அத முதல்ல எடு", hint: "earliest start" },
    { lang: "bn-IN", label: "বাংলা", text: "যে booking সবচেয়ে তাড়াতাড়ি শেষ হয় সেটা আগে নাও", hint: "earliest end" },
    { lang: "mr-IN", label: "मराठी", text: "ज्या booking चे clashes सगळ्यात कमी आहेत ती आधी घे", hint: "fewest clashes" },
    { lang: "te-IN", label: "తెలుగు", text: "అన్ని combinations try చేసి best దాన్ని తీసుకో", hint: "try everything" },
    { lang: "en-IN", label: "English", text: "take the longest booking first", hint: "longest first" },
  ],
  chai: [
    { lang: "hi-IN", label: "हिन्दी", text: "jo pehle aaya usko pehle chai do", hint: "first come first served" },
    { lang: "ta-IN", label: "தமிழ்", text: "எந்த order சீக்கிரம் முடியுமோ அத முதல்ல பண்ணு", hint: "quickest first" },
    { lang: "bn-IN", label: "বাংলা", text: "যেটা সবচেয়ে বেশি সময় নেয় সেটা আগে বানাও", hint: "longest first" },
    { lang: "gu-IN", label: "ગુજરાતી", text: "જે સૌથી ઓછો time લે એ પહેલા બનાવ", hint: "quickest first" },
    { lang: "en-IN", label: "English", text: "serve them in the order they arrived", hint: "arrival order" },
  ],
  deadlines: [
    { lang: "hi-IN", label: "हिन्दी", text: "jo assignment sabse chhota hai woh pehle karo", hint: "shortest first" },
    { lang: "ta-IN", label: "தமிழ்", text: "எந்த deadline முதல்ல வருதோ அத முதல்ல பண்ணு", hint: "earliest deadline" },
    { lang: "kn-IN", label: "ಕನ್ನಡ", text: "ಯಾವುದರ slack ಕಡಿಮೆ ಇದೆಯೋ ಅದನ್ನು ಮೊದಲು ಮಾಡು", hint: "least slack" },
    { lang: "ml-IN", label: "മലയാളം", text: "ഏറ്റവും കൂടുതൽ time എടുക്കുന്നത് ആദ്യം ചെയ്യൂ", hint: "longest first" },
    { lang: "en-IN", label: "English", text: "do the one with the earliest deadline first", hint: "earliest deadline" },
  ],
};

type MobileTab = "question" | "speak";

export function DemoClient({ question }: { question: DemoQuestion }) {
  const [lang, setLang] = useStoredLang();
  const [picking, setPicking] = useState(false);
  const [mobile, setMobile] = useState<MobileTab>("question");
  const [prefill, setPrefill] = useState<{ text: string; lang: string; nonce: number }>();

  const transport = useMemo(() => createWebTransport(question.id), [question.id]);
  const voice = useVoice(transport, question.text, lang);
  const { pick, explain, onTab } = usePickLanguage(lang, setLang, voice);
  const t = makeT(lang);

  /** On a phone the answer is on the other side, so go there with it. */
  const choose = (code: string) => {
    pick(code);
    setMobile("speak");
  };

  const samples = SAMPLES[question.id] ?? [];

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PANEL_CSS }} />

      <div className="app-top">
        <div className="app-top-in">
          <Link className="app-brand" href="/">
            <i>I</i>
            <b>Invariant</b>
            <span>{PRODUCT.tagline}</span>
          </Link>
          <Link className="btn" href="/setup" style={{ padding: "6px 14px", fontSize: 13 }}>
            Add to Chrome
          </Link>
        </div>
      </div>

      <nav className="m-tabs" role="tablist">
        {(["question", "speak"] as MobileTab[]).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mobile === id}
            onClick={() => setMobile(id)}
          >
            {t(`m.${id}` as never)}
          </button>
        ))}
      </nav>

      <div className="page" data-m={mobile}>
        <main className="q-col">
          <div className="q-switch">
            {[
              { id: "bookings", n: 1 },
              { id: "chai", n: 2 },
              { id: "deadlines", n: 3 },
            ].map((q) => (
              <a
                key={q.id}
                href={`/demo?q=${q.id}`}
                aria-current={q.id === question.id ? "page" : undefined}
              >
                Question {q.n}
              </a>
            ))}
          </div>

          <div className="q-card">
            <div className="q-head">
              <div>
                <div className="q-number">Question {question.number}</div>
                <h1 className="q-title">{question.title}</h1>
              </div>
              <div className="inv">
                <VoiceButton
                  lang={lang}
                  speaking={voice.state === "speaking" || voice.state === "loading"}
                  busy={voice.state === "loading"}
                  onSpeak={() => {
                    setMobile("speak");
                    explain();
                  }}
                  onPick={choose}
                  onPickLanguage={() => setPicking(true)}
                  t={t}
                />
              </div>
            </div>

            {/* The question stays in English. That is the point. */}
            <div className="q-body" lang="en">
              {question.text.split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <dl className="q-example">
              <dt>Example</dt>
              <dd>{question.example.input}</dd>
              <dt>Answer</dt>
              <dd>
                {question.example.answer}{" "}
                <span style={{ color: "var(--dim)" }}>({question.example.asksFor})</span>
              </dd>
            </dl>

            <section className="q-constraints">
              <h2>Constraints</h2>
              <ul>
                {question.constraints.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </section>

            <section className="samples">
              <h2 lang={htmlLang(lang)} dir="auto">
                {t("samples.title")}
              </h2>
              <p className="samples-note" lang={htmlLang(lang)} dir="auto">
                {t("samples.note")}
              </p>
              {samples.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  className="sample"
                  onClick={() => {
                    setLang(s.lang);
                    setPrefill({ text: s.text, lang: s.lang, nonce: Date.now() });
                    setMobile("speak");
                  }}
                >
                  <b>{s.label}</b>
                  <span lang={htmlLang(s.lang)}>{s.text}</span>
                  <small>{s.hint}</small>
                </button>
              ))}
            </section>
          </div>

          <p className="fine" style={{ padding: "0 4px" }}>
            {PRODUCT.disclaimer} The questions here are our own.
          </p>
        </main>

        <aside className="panel-side">
          <Panel
            question={{ engineId: question.id, text: question.text, title: question.title }}
            transport={transport}
            lang={lang}
            onLangChange={setLang}
            voice={voice}
            prefill={prefill}
            onTab={onTab}
          />
        </aside>
      </div>

      {picking && (
        <div className="inv">
          <LanguagePicker
            lang={lang}
            onPick={(code) => {
              choose(code);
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
