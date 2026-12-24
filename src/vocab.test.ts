import assert from "node:assert/strict";
import { test } from "vitest";
import { checkEntries, formsOf, otherWords, parseSentence, type Entry, type Level } from "./vocab";

const list = new Map<string, Level>([["candid", "Basic"], ["refute", "Common"], ["trite", "Common"]]);
const entry = (word: string, examples: string[]): Entry => ({
  word,
  easy: { partOfSpeech: "verb", text: "easy" },
  advanced: [{ partOfSpeech: "verb", text: "advanced" }],
  examples: [...examples, ...Array(3).fill(`[[${word}]]${" plain".repeat(24)}`)],
  synonyms: ["other"],
});
const refute = entry("refute", ["They [[refute]] it.", "She [[refuted|refute]] it."]);

test("parseSentence splits marked words from plain text", () => {
  assert.deepEqual(parseSentence("A [[candid]] reply [[refuted|refute]] it."), [
    { text: "A " },
    { text: "candid", word: "candid" },
    { text: " reply " },
    { text: "refuted", word: "refute" },
    { text: " it." },
  ]);
});

test("otherWords leaves out the headword and duplicates", () => {
  assert.deepEqual(otherWords("[[Candid]] [[candid]] [[refuted|refute]]", "refute"), ["candid"]);
});

test("formsOf returns common inflections", () => {
  assert.ok(formsOf("refute").includes("refuting"));
  assert.ok(formsOf("anomaly").includes("anomalies"));
  assert.ok(formsOf("demur").includes("demurred"));
});

test("checkEntries accepts a correct entry", () => {
  assert.deepEqual(checkEntries([refute], list), { errors: [], warnings: [] });
});

test("checkEntries rejects a list word without a mark", () => {
  const { errors } = checkEntries([refute, entry("candid", ["[[Candid]] men refuted it.", "[[Candid]]."])], list);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /"refuted" is a list word without a mark/);
});

test("checkEntries rejects a marked word that has no meaning to show", () => {
  const { errors } = checkEntries([entry("candid", ["A [[candid]], [[trite]] note.", "[[Candid]]."])], list);
  assert.match(errors[0], /"trite" is marked but has no entry/);
});

test("checkEntries warns about a list word that has no entry yet", () => {
  const { errors, warnings } = checkEntries([entry("candid", ["A [[candid]], trite note.", "[[Candid]]."])], list);
  assert.equal(errors.length, 0);
  assert.equal(warnings.length, 1);
});

test("checkEntries rejects duplicates, unknown words, and missing advanced meanings", () => {
  const bad = { ...entry("zebra", ["[[zebra]]", "[[zebra]]"]), advanced: [] };
  const { errors } = checkEntries([refute, refute, bad], list);
  assert.equal(errors.length, 3);
});

test("checkEntries rejects an entry with too few long sentences", () => {
  const short = { ...refute, examples: ["They [[refute]] it."] };
  const { errors } = checkEntries([short], list);
  assert.deepEqual(errors, ["refute: the entry needs at least 3 sentences of 25 words or more"]);
});
