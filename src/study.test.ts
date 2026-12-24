import { expect, test } from "vitest";
import { deckData, decks } from "./decks";
import { formatWait, gradeOptions, nextDue, nextWord, sentenceFor, statusOf, summarize, type Progress } from "./study";
import { words } from "./words";

const now = new Date("2026-01-01T10:00:00Z");
const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
const grade = (progress: Progress, word: string, name: string, at: Date): Progress => {
  const card = gradeOptions(progress[word], at).find((option) => option.name === name)!.card;
  // Storage changes the dates to text, so the tests do the same.
  return JSON.parse(JSON.stringify({ ...progress, [word]: { shown: (progress[word]?.shown ?? 0) + 1, card } }));
};

test("there are 20 decks of about 50 words, and each word is in one deck", () => {
  expect(decks.map((deck) => deck.name).slice(0, 7)).toEqual([
    "Common Words I", "Common Words II", "Common Words III", "Common Words IV", "Common Words V", "Common Words VI", "Basic Words I",
  ]);
  expect(decks).toHaveLength(20);
  for (const deck of decks) expect([50, 51, 52]).toContain(deck.words.length);
  const all = decks.flatMap((deck) => deck.words.map(({ word }) => word)).sort();
  expect(all).toEqual(words.map(({ word }) => word).sort());
});

test("the deck data has a meaning for every linked word", () => {
  for (const deck of decks) {
    const { words: cards, meanings } = deckData(deck);
    const marks = cards.flatMap(({ examples }) => examples).flatMap((s) => [...s.matchAll(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g)]);
    for (const [, word] of marks) expect(meanings[word.toLowerCase()]).toBeTruthy();
  }
});

test("each view of a word gives a different sentence until all are used", () => {
  const sentences = ["a", "b", "c"];
  expect([0, 1, 2, 3].map((shown) => sentenceFor(sentences, shown))).toEqual(["a", "b", "c", "a"]);
});

test("due words come first, then new words, then learning words that are due soon", () => {
  let progress = grade({}, "one", "Again", now);
  expect(nextWord(["one", "two"], progress, now)).toBe("two");
  expect(nextWord(["one", "two"], progress, later(5))).toBe("one");
  progress = grade(progress, "two", "Easy", now);
  expect(nextWord(["one", "two"], progress, now)).toBe("one");
  progress = grade(progress, "one", "Easy", now);
  expect(nextWord(["one", "two"], progress, now)).toBeUndefined();
  expect(nextDue(["one", "two"], progress)!.getTime()).toBeGreaterThan(later(60 * 12).getTime());
});

test("a word moves from new to learning, reviewing, and mastered", () => {
  let progress: Progress = {};
  expect(statusOf(progress.one)).toBe("new");
  progress = grade(progress, "one", "Good", now);
  expect(statusOf(progress.one)).toBe("learning");
  progress = grade(progress, "one", "Good", later(10));
  expect(statusOf(progress.one)).toBe("reviewing");
  for (let i = 0; i < 6; i++) progress = grade(progress, "one", "Good", nextDue(["one"], progress)!);
  expect(statusOf(progress.one)).toBe("mastered");
  expect(summarize(["one", "two"], progress, now)).toEqual({ new: 1, learning: 0, reviewing: 0, mastered: 1, due: 0 });
});

test("a word that the learner forgets goes back to learning", () => {
  let progress = grade({}, "one", "Easy", now);
  progress = grade(progress, "one", "Again", nextDue(["one"], progress)!);
  expect(statusOf(progress.one)).toBe("learning");
});

test("formatWait uses a suitable unit", () => {
  expect([0, 1, 10, 120, 60 * 24, 60 * 24 * 90].map((m) => formatWait(now, later(m)))).toEqual([
    "1 minute", "1 minute", "10 minutes", "2 hours", "1 day", "3 months",
  ]);
});
