/**
 * Translate the fixed interface text once and save it as JSON per language.
 *
 *   node scripts/gen-ui-strings.mjs --langs hi-IN,ta-IN
 *   node scripts/gen-ui-strings.mjs --all
 *   node scripts/gen-ui-strings.mjs --all --estimate     (cost only, no calls)
 *
 * mayura:v1 with mode=modern-colloquial for the 11 languages Bulbul speaks,
 * sarvam-translate:v1 for the other 12. en-IN is the source and is copied.
 *
 * Runtime never translates. If a language has no JSON file, the panel falls
 * back to English rather than calling out mid-render.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const OUT_DIR = join(ROOT, "packages/panel/src/strings/generated");

const { SOURCE } = await import(join(ROOT, "packages/panel/src/strings/source.ts"));
const { LANGUAGES, SARVAM, KEEP_IN_ENGLISH } = await import(
  join(ROOT, "packages/config/invariant.config.ts")
);

/* ------------------------------------------------------------------ */

const args = process.argv.slice(2);
const estimateOnly = args.includes("--estimate");
const wantAll = args.includes("--all");
/** Re-translate only the keys with {placeholders}, merging into existing JSON. */
const onlyPlaceholders = args.includes("--only-placeholders");
/**
 * Translate only keys the file does not have yet, merging into existing JSON.
 *
 * This is what to use after adding strings to source.ts: the languages already
 * done keep their text, and only the new keys are paid for.
 */
const onlyNew = args.includes("--only-new");
const langArg = args.find((a) => a.startsWith("--langs"));
const explicit = langArg
  ? (langArg.includes("=") ? langArg.split("=")[1] : args[args.indexOf(langArg) + 1])
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

const targets = LANGUAGES.filter((l) => {
  if (l.code === "en-IN") return false; // the source
  if (explicit) return explicit.includes(l.code);
  return wantAll;
});

if (targets.length === 0 && !estimateOnly) {
  console.error("Nothing to do. Pass --langs hi-IN,ta-IN or --all.");
  process.exit(1);
}

function loadKey() {
  const text = readFileSync(join(ROOT, ".env.local"), "utf8");
  const m = text.match(/^SARVAM_API_KEY=(.*)$/m);
  const key = m ? m[1].trim() : "";
  if (!key && !estimateOnly) {
    console.error("SARVAM_API_KEY is empty in .env.local");
    process.exit(1);
  }
  return key;
}
const KEY = loadKey();

const allEntries = Object.entries(SOURCE);
const baseEntries = onlyPlaceholders
  ? allEntries.filter(([, v]) => /\{\w+\}/.test(v))
  : allEntries;

/** The keys this language still needs. Only --only-new narrows per language. */
function entriesFor(lang) {
  if (!onlyNew) return baseEntries;
  const path = join(OUT_DIR, `${lang.code}.json`);
  if (!existsSync(path)) return baseEntries;
  const have = JSON.parse(readFileSync(path, "utf8"));
  return baseEntries.filter(([key]) => !(key in have));
}

const merging = onlyPlaceholders || onlyNew;
const charsPerLanguage = baseEntries.reduce((n, [, v]) => n + v.length, 0);

/* ---------------------------- cost ---------------------------- */

console.log(`${baseEntries.length} strings, ${charsPerLanguage} characters per language at most.`);
const planned = wantAll || explicit ? targets.length : LANGUAGES.length - 1;
const totalChars = charsPerLanguage * planned;
console.log(
  `${planned} languages -> ${totalChars} characters -> about Rs ${((totalChars / 1000) * 2).toFixed(2)} at Rs 2 per 1,000.`,
);
if (estimateOnly) process.exit(0);

/* ------------------------- translation ------------------------- */

/**
 * Placeholders like {passed} must survive. If they do not, we keep English.
 *
 * Mayura recases them — {passed} comes back as {Passed} or {TOTAL} — and
 * reorders them into the target language's word order, which is exactly what
 * we want. So fold the case before putting the braces back, and compare the
 * sets rather than the sequence.
 */
function normalisePlaceholders(s) {
  return s.replace(/\{(\w+)\}/g, (_, name) => `{${name.toLowerCase()}}`);
}

function placeholders(s) {
  return (normalisePlaceholders(s).match(/\{\w+\}/g) ?? []).sort();
}

async function translateOne(text, lang) {
  const useMayura = lang.translator === "mayura:v1";
  const body = {
    input: text,
    source_language_code: "en-IN",
    target_language_code: lang.code,
    model: lang.translator,
    // Keep digits as digits so an engine number never comes back in a script
    // the student then has to decode.
    numerals_format: "international",
    ...(useMayura ? { mode: SARVAM.translateColloquial.mode } : {}),
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(SARVAM.baseUrl + "/translate", {
      method: "POST",
      headers: { [SARVAM.authHeader]: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.status === 429) {
      const wait = 2000 * attempt;
      console.log(`      rate limited, waiting ${wait}ms`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }

    const text_ = await res.text();
    if (!res.ok) {
      let msg = text_.slice(0, 200);
      try {
        msg = JSON.parse(text_).error?.message ?? msg;
      } catch {
        /* raw */
      }
      throw new Error(`${res.status} ${msg}`);
    }

    const json = JSON.parse(text_);
    const out = json.translated_text;
    if (typeof out !== "string") throw new Error(`no translated_text in response`);
    return out;
  }
  throw new Error("rate limited three times");
}

/* --------------------------- the run --------------------------- */

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

const report = [];

for (const lang of targets) {
  console.log(`\n${lang.code}  ${lang.endonym}  (${lang.translator})`);
  const path = join(OUT_DIR, `${lang.code}.json`);

  // In merge mode keep everything already paid for and replace only these keys.
  const out = merging && existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
  const entries = entriesFor(lang);
  let kept = 0;
  let failed = 0;

  if (entries.length === 0) {
    console.log("      nothing missing — left as it is");
    report.push({ code: lang.code, endonym: lang.endonym, kept: 0, failed: 0, lostTerms: [] });
    continue;
  }
  console.log(`      ${entries.length} key${entries.length === 1 ? "" : "s"} to translate`);

  // A small pool: fast enough to finish 23 languages in minutes, gentle enough
  // not to trip the per-minute rate limit.
  const CONCURRENCY = 6;
  const queue = [...entries];

  async function worker() {
    for (;;) {
      const next = queue.shift();
      if (!next) return;
      const [key, english] = next;
      try {
        const translated = await translateOne(english, lang);
        const before = placeholders(english).join(",");
        const after = placeholders(translated).join(",");

        if (before !== after) {
          // A number would have gone missing. English is better than a lie.
          out[key] = english;
          kept++;
          console.log(`      ${key}: placeholders lost, kept English`);
        } else {
          out[key] = normalisePlaceholders(translated);
        }
      } catch (err) {
        out[key] = english;
        failed++;
        console.log(`      ${key}: ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  // If every single call failed this is a dead network, not a translation.
  // Writing here would replace good work with English — which is exactly what
  // happened once, so now it refuses.
  if (failed === entries.length) {
    console.log(`      every call failed — leaving ${lang.code}.json untouched`);
    report.push({ code: lang.code, endonym: lang.endonym, kept, failed, lostTerms: ["SKIPPED"] });
    continue;
  }

  // Technical words stay in English everywhere; flag any that got translated
  // away so we can see it rather than discover it in the demo.
  const lostTerms = new Set();
  for (const [key, english] of entries) {
    for (const term of KEEP_IN_ENGLISH) {
      const re = new RegExp(`\\b${term}\\b`, "i");
      if (re.test(english) && !re.test(out[key])) lostTerms.add(term);
    }
  }

  writeFileSync(path, JSON.stringify(out, null, 2) + "\n", "utf8");
  report.push({ code: lang.code, endonym: lang.endonym, kept, failed, lostTerms: [...lostTerms] });
  console.log(`      wrote ${path}`);
}

console.log("\n  language        kept English   failed   English terms lost");
for (const r of report) {
  console.log(
    `  ${r.code.padEnd(14)} ${String(r.kept).padEnd(14)} ${String(r.failed).padEnd(8)} ${
      r.lostTerms.join(", ") || "-"
    }`,
  );
}

const anyFailed = report.some((r) => r.failed > 0);
process.exit(anyFailed ? 1 : 0);
