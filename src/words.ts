import data from "../.generated/words.json";
import type { Entry, Level } from "./vocab";

export type Word = Entry & {
  level: Level;
  /** American English in the International Phonetic Alphabet, without slashes. */
  pronunciation: string;
  /** The synonyms that are also words in our list. */
  listSynonyms: string[];
};

export const words = data as Word[];

const byName = new Map(words.map((word) => [word.word, word]));

export const findWord = (name: string) => byName.get(name);
