import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import app from "./index";
import { checkReading, splitSentence, type DeckReading } from "./reading";
import { readingDecks } from "./readings";
import { parseWordList, wordsByForm } from "./vocab";

const wordList = parseWordList(readFileSync("data/words.csv", "utf8"));
const forms = wordsByForm(wordList.keys());
const files = ["common-1"].map((name) => JSON.parse(readFileSync(`data/reading/${name}.json`, "utf8")) as DeckReading);

/** Returns the errors after one change to a copy of the correct data. */
function errorsAfter(change: (reading: DeckReading) => void) {
  const copy = structuredClone(files[0]);
  change(copy);
  return checkReading([copy], wordList, forms).join("\n");
}

test("the reading data follows the rules", () => {
  expect(checkReading(files, wordList, forms)).toEqual([]);
});

test("the passages of a deck use every word of that deck", () => {
  for (const { deck, words, passages } of readingDecks) {
    const used = new Set(passages.flatMap(({ vocabulary }) => vocabulary.map(({ word }) => word)));
    expect(words.filter((word) => !used.has(word)), deck).toEqual([]);
  }
});

test("each passage uses four to eight words of its deck", () => {
  for (const { words, passages } of readingDecks) {
    for (const { id, vocabulary } of passages) {
      const count = new Set(vocabulary.map(({ word }) => word).filter((word) => words.includes(word))).size;
      expect(count, id).toBeGreaterThanOrEqual(4);
      expect(count, id).toBeLessThanOrEqual(8);
    }
  }
});

test("the check finds damaged questions and notes", () => {
  expect(errorsAfter(({ passages }) => passages[0].questions[0].correct.push("a", "b"))).toContain("needs one correct answer");
  expect(errorsAfter(({ passages }) => passages[0].questions[0].options.pop())).toContain("needs 5 options");
  expect(errorsAfter(({ passages }) => (passages[0].questions[0].evidence = ["s99"]))).toContain("the evidence must name sentences");
  expect(errorsAfter(({ passages }) => passages[0].vocabulary.shift())).toContain("is a list word without a note");
  expect(errorsAfter(({ passages }) => (passages[0].vocabulary[0].sentence = "s1"))).toContain("is not in sentence s1");
  expect(errorsAfter(({ passages }) => passages.push(passages[0]))).toContain("the id is a duplicate");
});

test("a sentence splits at whole words only", () => {
  const note = { word: "register", form: "register", sentence: "s1", partOfSpeech: "noun", meaning: "m", clue: "c" };
  const parts = splitSentence("It registers a formal register.", [note]);
  expect(parts.map(({ text }) => text)).toEqual(["It registers a formal ", "register", "."]);
  expect(parts[1].note).toBe(note);
});

test("the reading pages show the passages, the questions, and the origin", async () => {
  const get = async (path: string) => (await app.request(path)).text();
  expect(await get("/reading")).toContain('href="/reading/common-1"');
  expect(await get("/reading/common-1")).toContain('href="/reading/common-1/13"');
  const html = await get("/reading/common-1/1");
  expect(html).toContain("not official ETS questions");
  expect(html.match(/<form [^>]*data-correct/g)).toHaveLength(files[0].passages[0].questions.length);
  for (const path of ["/reading/common-9", "/reading/common-1/0", "/reading/common-1/14", "/reading/common-1/x"]) {
    expect((await app.request(path)).status).toBe(404);
  }
});
