"use client";

/**
 * The hero mock.
 *
 * A staged replay of one round: pick a language, hear the question retold,
 * say an idea, watch the engine break it. Every number shown here is the real
 * one the engine produces for the smallest case that defeats "shortest first" —
 * nothing on this page is invented for the picture.
 */

import { useCallback, useEffect, useRef, useState } from "react";

const STAGES = 6;

export function HeroMock() {
  const [stage, setStage] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const play = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStage(0);

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setStage(STAGES);
      return;
    }

    const at = [500, 1400, 2300, 3200, 4100, 5000];
    at.forEach((ms, i) => {
      timers.current.push(setTimeout(() => setStage(i + 1), ms));
    });
  }, []);

  useEffect(() => {
    play();
    return () => timers.current.forEach(clearTimeout);
  }, [play]);

  const on = (n: number) => (stage >= n ? "true" : "false");

  return (
    <div className="mock">
      <div className="mock-bar">
        <div className="mock-dots">
          <i />
          <i />
          <i />
        </div>
        <div className="mock-url">invariant · ground bookings</div>
        <button type="button" className="mock-replay" onClick={play}>
          ↻ Replay
        </button>
      </div>

      <div className="mock-body">
        <div className="mock-q">
          <h4>Ground Bookings</h4>
          <p>
            One ground, a list of booking requests. Each is a start and an end,
            like <code>[2, 5]</code>. Two clash if they share any part of the day.
          </p>
          <p>
            A request that ends exactly when another begins does not clash.
            Return the largest number you can say yes to.
          </p>
          <div className="mock-pills">
            <span className="mock-pill" data-on={on(1)}>
              हिन्दी
            </span>
            <span className="mock-pill">தமிழ்</span>
            <span className="mock-pill">English</span>
          </div>
          <div className="mock-step" data-on={on(3)}>
            <div className="step-mock" style={{ marginTop: 4 }}>
              🎙 &ldquo;sabse chhoti booking pehle lo&rdquo;
            </div>
          </div>
        </div>

        <div className="mock-side">
          <div className="mock-step" data-on={on(2)}>
            <div className="mock-line" data-on={on(2)}>
              एक ground है, aur Saturday ke liye bahut saari booking requests.
            </div>
            <div className="mock-line" data-on={stage >= 3 ? "true" : "false"}>
              Do bookings clash karti hain agar unka time overlap ho.
            </div>
            <div className="mock-line">
              Jitni zyada bookings fit kar sako, utna achha.
            </div>
          </div>

          <div className="mock-step" data-on={on(4)}>
            <div className="mock-verdict">
              <b>Galat Jawab</b>
              <span>Wrong Answer · 7,508 of 7,547 cases passed</span>
            </div>
          </div>

          <div className="mock-step" data-on={on(5)}>
            <div className="mock-race">
              <div>
                <h5>Your rule</h5>
                <div className="mock-blk">[2,4]</div>
                <div className="mock-blk" data-skip="true">
                  [3,5]
                </div>
                <div className="mock-blk" data-skip="true">
                  [0,3]
                </div>
                <div className="mock-num" style={{ color: "var(--red)" }}>
                  1
                </div>
              </div>
              <div>
                <h5>Best possible</h5>
                <div className="mock-blk">[0,3]</div>
                <div className="mock-blk">[3,5]</div>
                <div className="mock-blk" style={{ visibility: "hidden" }}>
                  –
                </div>
                <div className="mock-num" style={{ color: "var(--green)" }}>
                  2
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
