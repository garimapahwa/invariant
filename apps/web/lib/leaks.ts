/**
 * Would this suggested question give the answer away?
 *
 * The chips under a reply are written by the model too, and one of them once
 * asked "What does shortest job first mean here?" on the chai question, which
 * is the answer. They are always written in English before they are translated,
 * so plain code can check them, every time, without asking a model.
 *
 * Strict on purpose: losing a harmless chip costs nothing, showing the wrong
 * one ends the exercise.
 */

const METHODS =
  /\b(greedy|greedily|sort(?:s|ed|ing)?|arrang(?:e|es|ed|ing)|heap|priority queue|dynamic programming|two pointers?|binary search|brute force|scheduling|sjf|edf|algorithms?|optimal(?:ly)?)\b/i;

const EXTREMES =
  /\b(earliest|latest|shortest|longest|smallest|largest|biggest|quickest|fastest|slowest|soonest|fewest|least|lowest|highest|minimum|maximum|ascending|descending)\b/i;

const PICK = "(?:pick|choose|select|serve|do|take|make|start|finish|keep|accept|go|goes|come|comes|end|ends|process|handle)";
const ORDERING = new RegExp(`\\b${PICK}\\w*\\b.*\\b(?:first|last)\\b|\\b(?:first|last)\\b.*\\b${PICK}\\w*\\b`, "i");

export function givesItAway(question: string): boolean {
  return METHODS.test(question) || EXTREMES.test(question) || ORDERING.test(question);
}
