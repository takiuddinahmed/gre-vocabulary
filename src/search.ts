import type { Word } from "./words";

/** Finds words by spelling, easy meaning, or synonym. The best matches come first. */
export function searchWords(words: Word[], text: string): Word[] {
  const query = text.trim().toLowerCase();
  if (!query) return words;

  const rank = ({ word, easy, synonyms }: Word): number => {
    if (word === query) return 0;
    if (word.startsWith(query)) return 1;
    if (word.includes(query)) return 2;
    if (synonyms.some((synonym) => synonym.toLowerCase().startsWith(query))) return 3;
    // Match from the first letter of a word, so that "art" does not find "start".
    if (` ${easy.text.toLowerCase().replace(/[^a-z]+/g, " ")}`.includes(` ${query}`)) return 4;
    return -1;
  };

  return words
    .map((word) => ({ word, rank: rank(word) }))
    .filter((match) => match.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map((match) => match.word);
}
