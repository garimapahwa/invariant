import Link from "next/link";
import { PRODUCT, EXTENSION } from "@invariant/config";

export const metadata = {
  title: "Invariant — add it to Chrome",
};

export default function Setup() {
  return (
    <>
      <div className="wrap setup">
        <h1>Add it to Chrome</h1>
        <p className="sub">
          Four steps, about a minute. Chrome only loads unpacked extensions in Developer mode,
          which is why there is a little more to it than a single click.
        </p>

        <div className="setup-note">
          <b>Not on the Chrome Web Store.</b> Review takes days and this was built for a
          hackathon, so you load the folder yourself. The code is all on{" "}
          <a href={PRODUCT.repo} target="_blank" rel="noreferrer">
            GitHub
          </a>{" "}
          if you want to read it before you run it.
        </div>

        <div className="hero-cta" style={{ justifyContent: "flex-start", marginBottom: 34 }}>
          <a className="btn btn-primary" href="/invariant-extension.zip" download>
            Download the extension
          </a>
          <Link className="btn" href="/demo">
            Or just try the demo
          </Link>
        </div>

        <div className="steps">
          <div className="step">
            <div className="step-n">1</div>
            <div>
              <h3>Unzip the download</h3>
              <p>
                You will get a folder called <code>invariant-extension</code>. Keep it somewhere you
                will not delete by accident — Chrome loads it from where it sits, so moving it later
                breaks the extension.
              </p>
              <div className="step-mock">
                invariant-extension.zip &nbsp;·&nbsp; <b>Done</b>
              </div>
            </div>
          </div>

          <div className="step">
            <div className="step-n">2</div>
            <div>
              <h3>Turn on Developer mode</h3>
              <p>
                Open <b>chrome://extensions</b> in a new tab. The switch is in the top-right corner
                of that page.
              </p>
              <div className="step-mock">
                chrome://extensions &nbsp;·&nbsp; Developer mode <b>on</b>
              </div>
            </div>
          </div>

          <div className="step">
            <div className="step-n">3</div>
            <div>
              <h3>Load the folder</h3>
              <p>
                Click <b>Load unpacked</b> on the left, then choose the folder you unzipped. Pick the
                folder itself, not a file inside it. Invariant should appear in the list.
              </p>
              <div className="step-mock">
                Load unpacked → <b>invariant-extension/</b>
              </div>
            </div>
          </div>

          <div className="step">
            <div className="step-n">4</div>
            <div>
              <h3>Open a question and press ⌘K</h3>
              <p>
                Go to any problem page and press <b>⌘K</b> — <b>Ctrl K</b> on Windows and Linux. If
                the page was already open, refresh it once first. A
                bar drops into the middle of the page, the way Spotlight does. Type a doubt, or hold
                the mic and say it out loud in your own language. <b>Esc</b> closes it again.
              </p>
              <p style={{ marginTop: 9 }}>
                There is a small <b>Invariant</b> pill in the bottom-right corner too, if you would
                rather click. The shortcut is ignored while you are typing in the site&apos;s own
                editor, so it never eats a keypress meant for the page.
              </p>
              <p style={{ marginTop: 9 }}>
                Testing your own idea works on{" "}
                <b>question {EXTENSION.testableNumber}, Non-overlapping Intervals</b>, which uses the
                same engine as the ground bookings question. On anything else the voice and the
                chatbot still work, and it tells you plainly that it cannot test ideas there yet.
              </p>
              <div className="step-mock">
                leetcode.com/problems/{EXTENSION.testableSlug} &nbsp;·&nbsp; <b>⌘K</b>
              </div>
              <p style={{ marginTop: 9 }}>
                The extension talks to one server and nothing else:{" "}
                <code>{PRODUCT.site}</code>. That is this site. If you built the extension
                yourself from a fork, that origin has to match{" "}
                <code>host_permissions</code> in its manifest or every request will fail.
              </p>
            </div>
          </div>
        </div>

        <section style={{ borderTop: "1px solid var(--line)", marginTop: 20 }}>
          <div className="sec-head">
            <h2>What it does to the page</h2>
            <p>Nothing.</p>
          </div>
          <div className="plain">
            <p>
              It adds one element and keeps everything inside a shadow root.{" "}
              <span>Nothing on the page is moved, hidden, clicked or submitted.</span>
            </p>
            <p>
              It runs on problem pages only. <span>Never on contests, never on submissions.</span>
            </p>
            <p>
              The question text is read only when you press a button.{" "}
              <span>It goes to our server, then to Sarvam, and is never stored.</span>
            </p>
            <p>
              Requests go through the extension&apos;s service worker.{" "}
              <span>The page it is injected into cannot see or reach them.</span>
            </p>
          </div>
        </section>

        <section style={{ borderTop: "1px solid var(--line)", marginTop: 20 }}>
          <div className="sec-head">
            <h2>Share it</h2>
            <p>One link, no install, nothing to sign into.</p>
          </div>
          <div className="step-mock" style={{ fontSize: 15 }}>
            <a href={PRODUCT.site}>{PRODUCT.site}</a>
          </div>
          <p className="fine" style={{ marginTop: 10 }}>
            Anyone can open that and try the whole round on our own questions — the retelling, the
            doubts, their own idea, and the smallest case that breaks it. The extension is only
            needed for using it on someone else&apos;s question page.
          </p>
        </section>

        <p style={{ marginTop: 30 }}>
          <Link href="/">← Back to the site</Link>
          {" · "}
          <a href={PRODUCT.repo} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </p>
      </div>

      <footer>
        <div className="wrap">
          <p>{PRODUCT.disclaimer}</p>
        </div>
      </footer>
    </>
  );
}
