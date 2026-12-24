import data from "../.generated/reading.json";
import { decks, type Deck } from "./decks";
import type { DeckReading } from "./reading";

const readings = data as DeckReading[];

export type ReadingDeck = DeckReading & { name: string; words: string[] };

/** The decks that have passages, in the same order as the flashcard decks. */
export const readingDecks: ReadingDeck[] = decks.flatMap(({ id, name, words }: Deck) => {
  const reading = readings.find(({ deck }) => deck === id);
  return reading ? [{ ...reading, name, words: words.map(({ word }) => word) }] : [];
});
