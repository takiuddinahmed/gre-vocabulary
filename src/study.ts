import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from "ts-fsrs";

/** `shown` counts how many times the learner saw the word. `card` is absent until the first grade. */
export type WordProgress = { shown: number; card?: Card };
export type Progress = Record<string, WordProgress>;
export type Status = "new" | "learning" | "reviewing" | "mastered";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** A word is mastered when FSRS expects the learner to remember it for this many days. */
const MASTERED_DAYS = 21;
/** At the end of a session, show a learning word early instead of making the learner wait. */
const SHOW_EARLY = 20 * MINUTE;

const scheduler = fsrs();

export const grades = [
  { rating: Rating.Again, name: "Again" },
  { rating: Rating.Hard, name: "Hard" },
  { rating: Rating.Good, name: "Good" },
  { rating: Rating.Easy, name: "Easy" },
] as const satisfies { rating: Grade; name: string }[];

const dueTime = (card: Card) => new Date(card.due).getTime();

export function statusOf(progress: WordProgress | undefined): Status {
  const card = progress?.card;
  if (!card) return "new";
  if (card.state !== State.Review) return "learning";
  return card.stability >= MASTERED_DAYS ? "mastered" : "reviewing";
}

export function summarize(words: string[], progress: Progress, now: Date) {
  const summary = { new: 0, learning: 0, reviewing: 0, mastered: 0, due: 0 };
  for (const word of words) {
    summary[statusOf(progress[word])]++;
    const card = progress[word]?.card;
    if (card && dueTime(card) <= now.getTime()) summary.due++;
  }
  return summary;
}

/** Selects the next word: due words first, then new words, then learning words that are due soon. */
export function nextWord(words: string[], progress: Progress, now: Date): string | undefined {
  const started = words
    .flatMap((word) => {
      const card = progress[word]?.card;
      return card ? [{ word, due: dueTime(card), learning: card.state !== State.Review }] : [];
    })
    .sort((a, b) => a.due - b.due);

  const due = started.find((item) => item.due <= now.getTime());
  if (due) return due.word;
  const fresh = words.find((word) => !progress[word]?.card);
  if (fresh) return fresh;
  return started.find((item) => item.learning && item.due <= now.getTime() + SHOW_EARLY)?.word;
}

export function nextDue(words: string[], progress: Progress): Date | undefined {
  const times = words.flatMap((word) => (progress[word]?.card ? [dueTime(progress[word].card)] : []));
  return times.length > 0 ? new Date(Math.min(...times)) : undefined;
}

/** Returns the new card for each grade, so that the buttons can show the time to the next review. */
export function gradeOptions(progress: WordProgress | undefined, now: Date) {
  const results = scheduler.repeat(progress?.card ?? createEmptyCard(now), now);
  return grades.map(({ rating, name }) => ({ name, card: results[rating].card }));
}

/** Uses the sentences in order, so the learner sees every sentence before one repeats. */
export function sentenceFor(sentences: string[], shown: number): string {
  return sentences[shown % sentences.length];
}

export function formatWait(from: Date, to: Date): string {
  const wait = Math.max(0, new Date(to).getTime() - from.getTime());
  const say = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;
  if (wait < 60 * MINUTE) return say(Math.max(1, Math.round(wait / MINUTE)), "minute");
  if (wait < DAY) return say(Math.round(wait / (60 * MINUTE)), "hour");
  if (wait < 60 * DAY) return say(Math.round(wait / DAY), "day");
  return say(Math.round(wait / (30 * DAY)), "month");
}
