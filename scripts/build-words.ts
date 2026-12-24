// Checks the word data and the reading data, and writes the JSON files that the Worker imports.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkReading, type DeckReading } from "../src/reading.ts";
import { linkSynonyms, parseGroups } from "../src/synonyms.ts";
import { checkEntries, parseWordList, wordsByForm, type Entry } from "../src/vocab.ts";

const wordList = parseWordList(readFileSync("data/words.csv", "utf8"));
const entries = readdirSync("data/entries")
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(readFileSync(`data/entries/${file}`, "utf8")) as Entry[])
  .sort((a, b) => a.word.localeCompare(b.word));

const pronunciations = JSON.parse(readFileSync("data/pronunciations.json", "utf8")) as Record<string, string>;

const { errors, warnings } = checkEntries(entries, wordList);
for (const { word } of entries) {
  if (!pronunciations[word]) errors.push(`${word}: the word is not in data/pronunciations.json`);
}
const groups = parseGroups(readFileSync("data/synonym-groups.txt", "utf8"));
for (const word of new Set(groups.flat())) {
  if (!wordList.has(word)) errors.push(`${word}: the word is in data/synonym-groups.txt but not in data/words.csv`);
}
const readings = readdirSync("data/reading")
  .filter((file) => file.endsWith(".json"))
  .map((file) => JSON.parse(readFileSync(`data/reading/${file}`, "utf8")) as DeckReading);
errors.push(...checkReading(readings, wordList, wordsByForm(wordList.keys())));
const listSynonyms = linkSynonyms(entries, groups);
// A missing sound must not stop the site during development. src/index.test.ts makes sure that all the files exist.
const silent = entries.filter(({ word }) => !existsSync(`public/audio/${word}.mp3`)).length;
if (silent > 0) warnings.push(`${silent} words have no audio file. Run scripts/build-audio.py`);
for (const warning of warnings) console.warn(`WARNING ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);
console.log(`${entries.length} of ${wordList.size} words have an entry. Errors: ${errors.length}. Warnings: ${warnings.length}.`);

if (errors.length > 0) {
  process.exitCode = 1;
} else {
  mkdirSync(".generated", { recursive: true });
  const words = entries.map((entry) => ({
    ...entry,
    level: wordList.get(entry.word),
    pronunciation: pronunciations[entry.word],
    listSynonyms: listSynonyms.get(entry.word),
  }));
  writeFileSync(".generated/words.json", JSON.stringify(words));
  writeFileSync(".generated/reading.json", JSON.stringify(readings));
}
