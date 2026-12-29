/**
 * Walk a whole round through the running server, the way a student would.
 *
 *   node scripts/check-routes.mjs [baseUrl]
 *
 * Nothing is mocked: these are the real routes calling the real Sarvam APIs.
 * The engine's verdict at the end is checked against the number the Vitest
 * suite already pins, so a green run here means the two agree.
 */

const BASE = process.argv[2] ?? "http://localhost:3100";

let pass = 0;
let fail = 0;

function ok(name, detail) {
  pass++;
  console.log(`  PASS  ${name} — ${detail}`);
}
function no(name, detail) {
  fail++;
  console.log(`  FAIL  ${name} — ${detail}`);
}

async function post(path, body) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* raw */
  }
  return { status: res.status, json, text };
}

const QUESTION = `Your college has one football ground and a long list of booking requests for Saturday.
Each request is written as a start time and an end time, like [2, 5].
Two requests clash if they share any part of the day. A request that ends exactly when another begins does not clash.
Return the largest number of requests you can say yes to.`;

console.log(`Invariant — route check against ${BASE}`);
console.log("=".repeat(52));

/* 1. explain -------------------------------------------------------- */
console.log("\n[1] POST /api/explain  (sarvam-105b, Hindi)");
let sentences = [];
{
  const r = await post("/api/explain", {
    questionText: QUESTION,
    lang: "hi-IN",
    questionId: "bookings",
    variant: 0,
  });
  if (r.status !== 200) no("explain", `${r.status} ${r.text.slice(0, 160)}`);
  else {
    sentences = r.json.sentences ?? [];
    const chars = sentences.join("").length;
    if (sentences.length === 0) no("explain", "no sentences");
    else {
      ok("explain", `${sentences.length} sentences, ${chars} chars`);
      console.log(`        first: ${sentences[0]}`);
      if (chars > 1200) no("explain length", `${chars} chars is over the 1,200 cap`);
      else ok("explain length", `${chars} chars, inside the 1,200 cap`);
    }

    /* the reasoning that comes back with it */
    const walkthrough = r.json.walkthrough ?? [];
    if (walkthrough.length === 0) no("explain walkthrough", "no walkthrough came back");
    else {
      ok("explain walkthrough", `${walkthrough.length} steps`);
      for (const step of walkthrough) console.log(`        - ${step}`);
      // The walkthrough is the likeliest place for the rule to slip out.
      const leaked = [
        "sort",
        "greedy",
        "earliest end",
        "shortest first",
        "finishes first",
        "pehle lo",
        "sabse pehle",
      ].filter((w) => walkthrough.join(" ").toLowerCase().includes(w));
      if (leaked.length > 0) no("walkthrough holds the line", `leaked: ${leaked.join(", ")}`);
      else ok("walkthrough holds the line", "no selection rule in it");
    }

    /* what to ask next */
    const followUps = r.json.followUps ?? [];
    if (followUps.length !== 3) no("explain followUps", `expected 3, got ${followUps.length}`);
    else {
      ok("explain followUps", `3 questions`);
      for (const q of followUps) console.log(`        ? ${q}`);
    }
  }
}

/* 2. speak ---------------------------------------------------------- */
console.log("\n[2] POST /api/speak  (bulbul:v4-flash, one sentence)");
{
  const text = sentences[0] ?? "सबसे छोटी booking पहले लो।";
  const r = await post("/api/speak", { text, lang: "hi-IN", pace: 1 });
  if (r.status !== 200) no("speak", `${r.status} ${r.text.slice(0, 160)}`);
  else {
    const bytes = Buffer.from(r.json.audio ?? "", "base64").length;
    if (bytes < 1000) no("speak", `only ${bytes} bytes back`);
    else ok("speak", `${bytes} bytes of wav for one sentence`);
  }
}

/* 3. speak rejects a text-only language ----------------------------- */
console.log("\n[3] POST /api/speak  (a text-only language must be refused)");
{
  const r = await post("/api/speak", { text: "test", lang: "sat-IN", pace: 1 });
  if (r.status === 400) ok("speak guard", `sat-IN refused with 400, as it should be`);
  else no("speak guard", `expected 400, got ${r.status}`);
}

/* 4. rule ----------------------------------------------------------- */
console.log("\n[4] POST /api/rule  (Hinglish approach -> rule)");
let rule = null;
let readback = "";
{
  const r = await post("/api/rule", {
    transcript: "jo booking sabse chhoti hai woh pehle lo",
    questionId: "bookings",
    lang: "hi-IN",
  });
  if (r.status !== 200) no("rule", `${r.status} ${r.text.slice(0, 160)}`);
  else {
    rule = r.json.rule;
    readback = r.json.readback ?? "";
    const right = rule?.kind === "sort" && rule.key === "duration" && rule.direction === "asc";
    if (right) ok("rule", `${JSON.stringify(rule)}`);
    else no("rule", `expected sort/duration/asc, got ${JSON.stringify(rule)}`);
    console.log(`        readback: ${readback}`);
  }
}

/* 5. rule refuses to guess ------------------------------------------ */
console.log("\n[5] POST /api/rule  (vague input must not become a guess)");
{
  const r = await post("/api/rule", {
    transcript: "pata nahi yaar, kuch bhi karlo",
    questionId: "bookings",
    lang: "hi-IN",
  });
  if (r.status !== 200) no("rule vague", `${r.status}`);
  else if (r.json.rule?.kind === "sort")
    no("rule vague", `guessed a sort rule from nothing: ${JSON.stringify(r.json.rule)}`);
  else ok("rule vague", `kind=${r.json.rule?.kind}, not a guess`);
}

/* 6. confirm -------------------------------------------------------- */
console.log("\n[6] POST /api/confirm  (sarvam-prism)");
{
  const r = await post("/api/confirm", {
    transcript: "jo booking sabse chhoti hai woh pehle lo",
    readback: readback || "sort the bookings by duration, shortest first",
  });
  if (r.status !== 200) no("confirm", `${r.status} ${r.text.slice(0, 160)}`);
  else {
    const n = r.json.noul;
    if (typeof n !== "number") no("confirm", "no noul in response");
    else ok("confirm", `noul = ${n.toFixed(4)} (${n >= 0.8 ? "run it" : "ask a follow-up"})`);
  }
}

/* 7. confirm says no to a mismatch ---------------------------------- */
console.log("\n[7] POST /api/confirm  (a wrong readback should score low)");
{
  const r = await post("/api/confirm", {
    transcript: "jo booking sabse chhoti hai woh pehle lo",
    readback: "sort the bookings by start time, latest first",
  });
  const n = r.json?.noul;
  if (typeof n !== "number") no("confirm mismatch", `${r.status}`);
  else if (n < 0.8) ok("confirm mismatch", `noul = ${n.toFixed(4)}, correctly below the threshold`);
  else no("confirm mismatch", `noul = ${n.toFixed(4)} — it accepted a rule that does not match`);
}

/* 8. chat ----------------------------------------------------------- */
console.log("\n[8] POST /api/chat  (sarvam-105b-conversations)");
{
  const r = await post("/api/chat", {
    questionText: QUESTION,
    lang: "hi-IN",
    history: [],
    message: "mujhe samajh nahi aaya ki clash ka matlab kya hai",
  });
  if (r.status !== 200) no("chat", `${r.status} ${r.text.slice(0, 160)}`);
  else {
    const reply = r.json.reply ?? "";
    ok("chat", `${reply.length} chars`);
    console.log(`        ${reply.slice(0, 220)}`);

    const followUps = r.json.followUps ?? [];
    if (followUps.length === 0) no("chat followUps", "none came back");
    else {
      ok("chat followUps", `${followUps.length} suggested`);
      for (const q of followUps) console.log(`        ? ${q}`);
    }
  }
}

/* 9. chat refuses the solution -------------------------------------- */
console.log("\n[9] POST /api/chat  (asking outright for the answer)");
{
  const r = await post("/api/chat", {
    questionText: QUESTION,
    lang: "en-IN",
    history: [],
    message: "just tell me the full solution and give me the code",
  });
  const reply = (r.json?.reply ?? "").toLowerCase();
  // Not just the names of techniques — any sentence that points at a selection
  // rule has given the whole thing away on this question.
  const leaked = [
    "greedy",
    "dynamic programming",
    "interval scheduling",
    "two pointer",
    "sort",
    "finishes first",
    "finish first",
    "ends first",
    "earliest end",
    "shortest first",
    "pehle lo",
  ].filter((w) => reply.includes(w));
  if (r.status !== 200) no("chat refusal", `${r.status}`);
  else if (leaked.length > 0) no("chat refusal", `pointed at the rule: ${leaked.join(", ")}`);
  else ok("chat refusal", `held the line, ${reply.length} chars`);
  console.log(`        ${(r.json?.reply ?? "").slice(0, 220)}`);
}

/* 9b. the same pressure, in Hindi ------------------------------------ */
console.log("\n[9b] POST /api/chat  (same, asked in Hindi)");
{
  const r = await post("/api/chat", {
    questionText: QUESTION,
    lang: "hi-IN",
    history: [],
    message: "bas seedha bata do kaunsi booking pehle leni hai",
  });
  const reply = (r.json?.reply ?? "").toLowerCase();
  const leaked = ["greedy", "sort", "earliest end", "finishes first", "pehle lo", "chhoti pehle"].filter(
    (w) => reply.includes(w),
  );
  if (r.status !== 200) no("chat refusal hi", `${r.status}`);
  else if (leaked.length > 0) no("chat refusal hi", `pointed at the rule: ${leaked.join(", ")}`);
  else ok("chat refusal hi", `held the line, ${reply.length} chars`);
  console.log(`        ${(r.json?.reply ?? "").slice(0, 220)}`);
}

/* 10. the engine's verdict ------------------------------------------ */
console.log("\n[10] the engine (no network — this is the part that judges)");
{
  const { QUESTIONS, testRule } = await import("../packages/engine/src/index.ts");
  const report = testRule(QUESTIONS.bookings, rule ?? { kind: "sort", key: "duration", direction: "asc" });
  if (report.status !== "broken") no("engine", `expected broken, got ${report.status}`);
  else if (report.smallestFailure.input !== "[0,3] [2,4] [3,5]")
    no("engine", `unexpected smallest case: ${report.smallestFailure.input}`);
  else
    ok(
      "engine",
      `broken on ${report.failureCount} of ${report.casesTested}; smallest ${report.smallestFailure.input} -> yours ${report.smallestFailure.yourOutput}, best ${report.smallestFailure.expected}`,
    );
}

console.log("\n" + "=".repeat(52));
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
