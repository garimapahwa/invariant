/** Which script a reply came back in. */

/** The script each language should come back in. */
const SCRIPT: Record<string, RegExp> = {
  "hi-IN": /\p{Script=Devanagari}/gu,
  "mr-IN": /\p{Script=Devanagari}/gu,
  "bn-IN": /\p{Script=Bengali}/gu,
  "ta-IN": /\p{Script=Tamil}/gu,
  "te-IN": /\p{Script=Telugu}/gu,
  "kn-IN": /\p{Script=Kannada}/gu,
  "ml-IN": /\p{Script=Malayalam}/gu,
  "gu-IN": /\p{Script=Gujarati}/gu,
  "pa-IN": /\p{Script=Gurmukhi}/gu,
  "od-IN": /\p{Script=Oriya}/gu,
  "en-IN": /\p{Script=Latin}/gu,
  "as-IN": /\p{Script=Bengali}/gu,
  "ur-IN": /\p{Script=Arabic}/gu,
  "ks-IN": /\p{Script=Arabic}/gu,
  "ne-IN": /\p{Script=Devanagari}/gu,
  "kok-IN": /\p{Script=Devanagari}/gu,
  "sd-IN": /\p{Script=Devanagari}/gu,
  "sa-IN": /\p{Script=Devanagari}/gu,
  "brx-IN": /\p{Script=Devanagari}/gu,
  "mai-IN": /\p{Script=Devanagari}/gu,
  "doi-IN": /\p{Script=Devanagari}/gu,
  "sat-IN": /\p{Script=Ol_Chiki}/gu,
  "mni-IN": /\p{Script=Meetei_Mayek}/gu,
};

/** How much of the text, from 0 to 1, is written in this script. */
function share(text: string, script: RegExp): number {
  const all = text.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  return all === 0 ? 0 : Math.min(1, (text.match(script)?.length ?? 0) / all);
}

/**
 * Is this written in the language's own script?
 *
 * 105B sometimes hands the English question back word for word, sometimes
 * writes Hindi in English letters, and after a language change can carry on in
 * the language before. All three pass every other check, so without this the
 * student presses Hindi and gets something they cannot read. English words
 * mixed in are fine: only text with almost none of the script fails.
 */
export function inOwnScript(text: string, lang: string): boolean {
  const script = SCRIPT[lang];
  return script ? share(text, script) >= 0.2 : true;
}

/** Written in English letters, whether or not it is English. */
export function inEnglishLetters(text: string): boolean {
  return share(text, /\p{Script=Latin}/gu) > 0.8;
}

const ENGLISH = new Set(
  "the a an is are of to and that you your can each any with for from this it if when only not at one two".split(" "),
);

/** English, as opposed to Hindi typed in English letters. */
export function isEnglish(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  if (words.length < 3 || !inEnglishLetters(text)) return false;
  return words.filter((w) => ENGLISH.has(w)).length / words.length >= 0.2;
}

/**
 * A stretch of plain English left inside a sentence in another language.
 *
 * Single English words are how students talk ("deadline", "worst lateness").
 * Five in a row with "of", "the" or "is" among them is the question's own
 * English copied across, which is the part the student could not read.
 */
export function hasEnglishStretch(text: string): boolean {
  const runs = text.match(/[A-Za-z']+(?:[ ,]+[A-Za-z']+){4,}/g) ?? [];
  return runs.some((run) => (run.toLowerCase().match(/[a-z']+/g) ?? []).filter((w) => ENGLISH.has(w)).length >= 2);
}
