import Link from "next/link";
import { PRODUCT, LANGUAGES, htmlLang } from "@invariant/config";
import { HeroMock } from "./HeroMock";

export default function Home() {
  const voice = LANGUAGES.filter((l) => l.voice);
  const textOnly = LANGUAGES.filter((l) => !l.voice);

  return (
    <>
      <header className="hero">
        <div className="wrap">
          <div className="hero-mark">I</div>
          <h1>Invariant</h1>
          <p className="tag">{PRODUCT.tagline}</p>
          <p className="sub">
            Plenty of students are not stuck on the algorithm. They are stuck on the English.
            Hear any coding question retold in your own language, then say your idea out loud and
            watch it break.
          </p>
          <div className="hero-cta">
            <Link className="btn btn-primary" href="/demo">
              Try it now
            </Link>
            <Link className="btn" href="/setup">
              Add to Chrome
            </Link>
            <a className="btn" href={PRODUCT.repo} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
          <p className="fine">
            Free and open source. {LANGUAGES.length} Indian languages. No login, no database.
          </p>
        </div>
      </header>

      <div className="mock-shell">
        <div className="wrap">
          <HeroMock />
        </div>
      </div>

      <section>
        <div className="wrap">
          <div className="sec-head">
            <h2>How it works</h2>
            <p>Hear the question. Say your idea. Watch it break.</p>
          </div>

          <div className="steps">
            <div className="step">
              <div className="step-n">1</div>
              <div>
                <h3>You press the speaker</h3>
                <p>
                  On a coding question, in whichever of the {LANGUAGES.length} languages you picked.
                  The question itself stays in English — that is the thing you are learning to read.
                </p>
              </div>
            </div>

            <div className="step">
              <div className="step-n">2</div>
              <div>
                <h3>It retells the question</h3>
                <p>
                  Not a word-for-word translation. A retelling: what you are given, what to find,
                  one worked example, then the limits in plain words. Read aloud sentence by
                  sentence, so sound starts straight away.
                </p>
                <div className="step-mock">
                  एक ground है, और Saturday के लिए बहुत सारी <b>booking</b> requests…
                </div>
              </div>
            </div>

            <div className="step">
              <div className="step-n">3</div>
              <div>
                <h3>You say your own idea</h3>
                <p>
                  Out loud, in your language. Mixing English in is fine — that is how people
                  actually talk. You see what was heard and can fix it, and nothing runs until you
                  say yes to the rule read back to you.
                </p>
                <div className="step-mock">
                  🎙 &ldquo;सबसे छोटी booking पहले लो&rdquo; → <b>shortest first</b>
                </div>
              </div>
            </div>

            <div className="step">
              <div className="step-n">4</div>
              <div>
                <h3>The engine tries to break it</h3>
                <p>
                  Your rule is run against every case, and compared against a brute-force search.
                  If it loses anywhere, you get the smallest case that defeats it — the fewest
                  items, the smallest numbers. No AI decides this. It is arithmetic.
                </p>
                <div className="step-mock">
                  <b>[0,3] [2,4] [3,5]</b> → yours 1, best 2
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="sec-head">
            <h2>What you&apos;ll see</h2>
            <p>A counterexample, not a score.</p>
          </div>

          <div className="feats">
            <div className="feat">
              <h3>Galat Jawab, with the proof</h3>
              <p>
                Not just that you are wrong — the exact smallest case, what your rule scored, and
                what was possible. Side by side, block by block.
              </p>
              <div className="feat-demo">
                <div
                  style={{
                    background: "var(--red-soft)",
                    border: "1px solid #f3cdcb",
                    borderRadius: 8,
                    padding: 10,
                    textAlign: "center",
                  }}
                >
                  <b style={{ color: "var(--red)", fontSize: 18 }}>Galat Jawab</b>
                  <div style={{ fontSize: 11, color: "var(--dim)" }}>Wrong Answer</div>
                </div>
              </div>
            </div>

            <div className="feat">
              <h3>Never &ldquo;Correct&rdquo;</h3>
              <p>
                A rule that survives gets <b>Not broken yet</b>, with the number of cases it
                survived. That is the honest word. We have not proved anything — we just have not
                found the case yet.
              </p>
              <div className="feat-demo">
                <div
                  style={{
                    background: "var(--green-soft)",
                    border: "1px solid #bfe3d0",
                    borderRadius: 8,
                    padding: 10,
                    textAlign: "center",
                  }}
                >
                  <b style={{ color: "var(--green)", fontSize: 18 }}>Not broken yet</b>
                  <div style={{ fontSize: 11, color: "var(--dim)" }}>7,547 cases</div>
                </div>
              </div>
            </div>

            <div className="feat">
              <h3>A chatbot that refuses</h3>
              <p>
                Ask it anything about the question and it gives one hint, then asks you something
                back. Ask it outright for the answer and it says no — every reply is checked before
                you see it, and one that gives the rule away is thrown out.
              </p>
            </div>

            <div className="feat">
              <h3>Say it again, differently</h3>
              <p>
                Did not land? Ask for the same question as a new everyday story. Or say your idea
                again in another language and watch both transcripts arrive at the same rule.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="sec-head">
            <h2>Where it works</h2>
            <p>Two places, the same panel in both.</p>
          </div>

          <div className="feats">
            <div className="feat">
              <h3>Here, on our own questions</h3>
              <p>
                Three questions we wrote ourselves, with the whole round working end to end — the
                retelling, the doubts, your idea, and the smallest case that breaks it. Nothing to
                install.
              </p>
              <p style={{ marginTop: 11 }}>
                <Link className="btn btn-primary" href="/demo">
                  Try it now
                </Link>
              </p>
            </div>

            <div className="feat">
              <h3>On LeetCode, as a Chrome extension</h3>
              <p>
                On a problem page, press <b>⌘K</b> — <b>Ctrl K</b> on Windows and Linux. A bar drops
                into the middle of the page like Spotlight. Type a doubt or hold the mic and say it
                in your language. <b>Esc</b> closes it.
              </p>
              <p style={{ marginTop: 9 }}>
                It adds one element inside a shadow root and changes nothing on the page. Problem
                pages only — never contests. Testing your own idea works on question 435, which runs
                on the same engine as our ground bookings question.
              </p>
              <p style={{ marginTop: 11 }}>
                <Link className="btn" href="/setup">
                  How to add it
                </Link>
              </p>
            </div>
          </div>

          <p className="fine">{PRODUCT.disclaimer} The questions on the demo are our own.</p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="sec-head">
            <h2>Languages</h2>
            <p>
              {voice.length} you can speak and hear. {textOnly.length} more where you speak and the
              reply comes back as text.
            </p>
          </div>
          <div className="langs">
            {voice.map((l) => (
              <span key={l.code} className="lang-chip" lang={htmlLang(l.code)} dir={l.dir} data-voice="true">
                {l.endonym}
              </span>
            ))}
            {textOnly.map((l) => (
              <span key={l.code} className="lang-chip" lang={htmlLang(l.code)} dir={l.dir} data-voice="false">
                {l.endonym}
              </span>
            ))}
          </div>
          <p className="fine">
            Dashed ones are text only for now — Sarvam&apos;s voice covers {voice.length} of the{" "}
            {LANGUAGES.length}.
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="sec-head">
            <h2>Privacy</h2>
            <p>There is nowhere for your work to go.</p>
          </div>
          <div className="plain">
            <p>
              The question text is sent only when you press a button, and only to Sarvam.{" "}
              <span>It is never written to a disk or a database.</span>
            </p>
            <p>
              There is no login and no database. <span>There is nothing to log in to.</span>
            </p>
            <p>
              The API key lives on the server.{" "}
              <span>It never reaches your browser or the extension.</span>
            </p>
            <p>
              The microphone is asked for only when you press and hold.{" "}
              <span>The clip goes straight to Sarvam and is dropped.</span>
            </p>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <p>
            Built for the {PRODUCT.hackathon}, track {PRODUCT.track}. Speech, translation, chat and
            the yes/no check are all Sarvam.{" "}
            <a href={PRODUCT.repo} target="_blank" rel="noreferrer">
              Source on GitHub
            </a>
            .
          </p>
          <p>{PRODUCT.disclaimer} The questions on the demo are our own.</p>
        </div>
      </footer>
    </>
  );
}
