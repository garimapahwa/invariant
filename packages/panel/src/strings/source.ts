/**
 * The fixed interface text, in English, as the source of truth.
 *
 * Everything here is translated once by scripts/gen-ui-strings.mjs and saved as
 * JSON per language — never translated at runtime. Anything with a number in it
 * takes that number from the engine at render time, through {braces}, so the
 * translator never sees a figure it could reword.
 */

export const SOURCE = {
  // --- the voice button ---
  "voice.explain": "Explain this to me",
  "voice.explaining": "Reading it out…",
  "voice.again": "Explain it differently",
  "voice.pause": "Pause",
  "voice.resume": "Resume",
  "voice.replay": "Replay",
  "voice.slower": "Slower",
  "voice.faster": "Faster",
  "voice.stop": "Stop",
  "voice.speed": "Speed",

  // --- language picker ---
  "lang.choose": "Choose your language",
  "lang.textOnly": "text only for now",
  "lang.speaks": "speaks and listens",
  "lang.close": "Close",

  // --- tabs ---
  "tab.samjho": "Samjho",
  "tab.samjho.sub": "Understand",
  "tab.check": "Check",
  "tab.check.sub": "One small question",
  "tab.socho": "Socho",
  "tab.socho.sub": "Your plan",
  "tab.parkho": "Parkho",
  "tab.parkho.sub": "Test it",
  "tab.chat": "Doubts",
  "tab.chat.sub": "Ask anything",

  // --- Samjho ---
  "samjho.lead": "Here is the same question, in your words.",
  "samjho.press": "Tap your language above and the question comes in it.",

  // --- Check ---
  "check.lead": "Small check before you plan. For this example:",
  "check.asks": "What is the answer?",
  "check.placeholder": "a number",
  "check.submit": "Check",
  "check.right": "That is it. You have understood the question.",
  "check.wrong": "Not that. Let me tell it a different way.",
  "check.retry": "Try once more",

  // --- Socho ---
  "socho.lead": "Now your plan. Say it out loud, or type it.",
  "socho.hold": "Hold to speak",
  "socho.release": "Release to stop",
  "socho.listening": "Listening…",
  "socho.thinking": "Thinking…",
  "socho.type": "or type it here",
  "socho.typePlaceholder": "take the shortest booking first…",
  "socho.heard": "This is what I heard. Fix it if I got it wrong.",
  "socho.confirmLead": "So your rule is",
  "socho.confirmTail": "right?",
  "socho.yes": "Yes, test it",
  "socho.no": "No, let me say it again",
  "socho.unclear": "I did not catch the rule in that.",
  "socho.unsupported":
    "That is a real idea. I just cannot run this one yet — I will not pretend it is something else.",
  "socho.otherLanguage": "Say the same idea in another language",
  "socho.sameRule": "Both of those gave the same rule.",
  "socho.differentRule": "Those two gave different rules. Which did you mean?",

  // --- Parkho ---
  "parkho.lead": "Running your rule against every case.",
  "parkho.yours": "Your rule",
  "parkho.best": "Best possible",
  "parkho.wrongSub": "Wrong Answer",
  "parkho.passed": "{passed} of {total} cases passed",
  "parkho.input": "Input",
  "parkho.yourOutput": "Your Output",
  "parkho.expected": "Expected",
  "parkho.smallest": "This is the smallest case that breaks it.",
  "parkho.survived": "Not broken yet",
  "parkho.survivedSub": "{total} cases, none of them broke it",
  "parkho.survivedNote": "That is not a proof. It only means we have not found the case yet.",
  "parkho.slow": "It works. It just gets slow.",
  "parkho.again": "Try another idea",
  "parkho.kindWord": "Good. A broken rule tells you more than a lucky one.",

  // --- chatbot ---
  "chat.placeholder": "Ask me anything about this question",
  "chat.send": "Ask",
  "chat.oneHint": "One hint at a time. I will not hand you the answer.",
  "chat.thinking": "Thinking…",

  // --- errors and footer ---
  "error.sarvam": "Sarvam did not answer just now. Typing and testing still work.",
  "error.mic": "I could not reach the microphone. You can type instead.",
  "error.tooLong": "That clip was too long. Keep it under 30 seconds.",
  "error.rateLimit": "That is a lot of questions very fast. Give it a minute.",
  "error.noQuestion":
    "I cannot find the question text on this page. Select the question and press the button again.",

  // --- the palette ---
  "spot.open": "Ask about this question",
  "spot.placeholder": "Ask about this question…",
  "spot.listening": "Listening… release to send",
  "spot.working": "Working on it…",
  "spot.close": "Close",
  "spot.mic": "Hold to speak",

  // --- reasoning and follow-ups ---
  "samjho.walkthrough": "How to think about it",
  "samjho.followUps": "You could ask next",
  "chat.followUps": "Ask next",

  // --- the engine's figures, in words ---
  "score.bookings": "bookings kept",
  "score.chai": "total waiting time",
  "score.deadlines": "worst lateness",
  "note.first": "served first, waited 0",
  "note.waited": "waited {n}",
  "note.onTime": "done at {at}, due {due}, on time",
  "note.late": "done at {at}, due {due}, late by {n}",
  "note.kept": "kept",
  "note.skipped": "skipped, clashes with {x}",
  "note.cost": "With only {n} of them there are already {m} ways to check.",

  // --- the rule, read back. One line for every rule the engine can run. ---
  "rule.bookings.duration.asc": "the shortest booking first",
  "rule.bookings.duration.desc": "the longest booking first",
  "rule.bookings.start.asc": "the booking that starts earliest, first",
  "rule.bookings.start.desc": "the booking that starts last, first",
  "rule.bookings.end.asc": "the booking that ends earliest, first",
  "rule.bookings.end.desc": "the booking that ends last, first",
  "rule.bookings.clashes.asc": "the booking with the fewest clashes first",
  "rule.bookings.clashes.desc": "the booking with the most clashes first",
  "rule.chai.time.asc": "the quickest order first",
  "rule.chai.time.desc": "the order that takes longest, first",
  "rule.chai.arrival.asc": "whoever came first is served first",
  "rule.chai.arrival.desc": "whoever came last is served first",
  "rule.deadlines.time.asc": "the shortest assignment first",
  "rule.deadlines.time.desc": "the longest assignment first",
  "rule.deadlines.deadline.asc": "the assignment with the earliest deadline first",
  "rule.deadlines.deadline.desc": "the assignment with the latest deadline first",
  "rule.deadlines.slack.asc": "the assignment with the least spare time first",
  "rule.deadlines.slack.desc": "the assignment with the most spare time first",
  "rule.all": "try every possibility and keep the best one",

  // --- sample ideas on the demo page ---
  "samples.title": "No microphone? Pick an idea",
  "samples.note": "Each is something a student might really say. Tap one and it goes into the panel.",

  // --- extension ---
  "ext.cantTest": "I cannot test ideas on this question yet.",
  "ext.demoLink": "Try it on our own question instead",
  "ext.notAffiliated": "Not affiliated with LeetCode.",

  // --- mobile tabs ---
  "m.question": "Question",
  "m.speak": "Speak",
  "m.result": "Result",
} as const;

export type StringKey = keyof typeof SOURCE;
export type Strings = Record<StringKey, string>;

/** Fill {braces} with engine numbers. The only way a figure enters UI text. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole,
  );
}

export const STRING_KEYS = Object.keys(SOURCE) as StringKey[];
