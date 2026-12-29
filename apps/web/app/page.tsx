import Link from "next/link";
import { PRODUCT, LANGUAGES } from "@invariant/config";

export default function Home() {
  const voice = LANGUAGES.filter((l) => l.voice).length;
  return (
    <main className="landing">
      <h1>{PRODUCT.name}</h1>
      <p className="tag">{PRODUCT.tagline}</p>

      <p>
        Plenty of students are not stuck on the algorithm. They are stuck on the English.
      </p>
      <p>
        Invariant sits on a coding question and leaves it in English — that is the thing they
        are learning to read. A voice button retells it aloud in their own language. A chatbot
        answers doubts one hint at a time. Then the student says their <strong>own</strong>{" "}
        approach out loud, and we run it against every case and show them the smallest one that
        breaks it.
      </p>
      <p>
        No solution is ever revealed and no algorithm is ever named. They get a counterexample
        and another go.
      </p>
      <p>
        <strong>{LANGUAGES.length} languages</strong> — {voice} you can speak and hear, {LANGUAGES.length - voice}{" "}
        where you speak and the reply comes back as text. And the verdict is never the AI&apos;s:
        every pass or fail comes from an exhaustive engine in plain TypeScript.
      </p>

      <div className="cta">
        <Link href="/demo">Try it — no install</Link>
        <a className="ghost" href={PRODUCT.repo} target="_blank" rel="noreferrer">
          Source
        </a>
      </div>

      <p style={{ marginTop: 40, fontSize: 12 }}>{PRODUCT.disclaimer}</p>
    </main>
  );
}
