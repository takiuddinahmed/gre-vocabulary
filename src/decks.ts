import { parseSentence, type Level } from "./vocab";
import { findWord, words, type Word } from "./words";

const DECK_SIZE = 50;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const deckLevels: Level[] = ["Common", "Basic", "Advanced"];

export type Deck = { id: string; name: string; level: Level; words: Word[] };

/** The deck data that the browser needs. `meanings` holds the easy meaning of each linked word. */
export type DeckData = {
  words: Omit<Word, "level">[];
  meanings: Record<string, string>;
};

/** Makes decks of about 50 words. Each deck takes words from the whole alphabet, so similar words are apart. */
function makeDecks(level: Level): Deck[] {
  const levelWords = words.filter((word) => word.level === level);
  const count = Math.max(1, Math.round(levelWords.length / DECK_SIZE));
  return Array.from({ length: count }, (_, deck) => ({
    id: `${level.toLowerCase()}-${deck + 1}`,
    name: `${level} Words ${ROMAN[deck]}`,
    level,
    words: levelWords.filter((_, index) => index % count === deck),
  }));
}

export const decks = deckLevels.flatMap(makeDecks);

export function deckData(deck: Deck): DeckData {
  const meanings: Record<string, string> = {};
  for (const { examples } of deck.words) {
    for (const { word } of examples.flatMap(parseSentence)) {
      const entry = word && findWord(word);
      if (entry) meanings[entry.word] = entry.easy.text;
    }
  }
  return { words: deck.words.map(({ level: _, ...word }) => word), meanings };
}
