import { searchWords } from "./search";
import { words, type Word } from "./words";

/** A main word and all the list words that are similar to it. */
export type SimilarGroup = { main: string; similar: string[] };

/**
 * Selects main words with different meanings: no two main words are similar to each other, and
 * each word that has a similar word is a main word or is under one. A word can be under more
 * than one main word. Words whose similar words are also similar to one another come first,
 * because their groups have one clear meaning.
 */
export function selectGroups(links: Map<string, string[]>): SimilarGroup[] {
  const score = (word: string): number => {
    const others = links.get(word) ?? [];
    if (others.length < 2) return others.length;
    const pairs = others.flatMap((a, i) => others.slice(i + 1).map((b) => links.get(a)?.includes(b)));
    return others.length * (0.2 + pairs.filter(Boolean).length / pairs.length);
  };
  const candidates = [...links]
    .filter(([, others]) => others.length > 0)
    .map(([main, similar]) => ({ main, similar, score: score(main) }))
    .sort((a, b) => b.score - a.score || a.main.localeCompare(b.main));

  const covered = new Set<string>();
  const groups: SimilarGroup[] = [];
  for (const { main, similar } of candidates) {
    if (covered.has(main)) continue;
    groups.push({ main, similar });
    for (const word of [main, ...similar]) covered.add(word);
  }
  return groups.sort((a, b) => a.main.localeCompare(b.main));
}

export const similarGroups = selectGroups(new Map(words.map(({ word, listSynonyms }) => [word, listSynonyms])));

export const singleWords: Word[] = words.filter(({ listSynonyms }) => listSynonyms.length === 0);

/** Finds the groups that contain a matching word. The groups with the best matches come first. */
export function searchGroups(search: string): SimilarGroup[] {
  if (!search) return similarGroups;
  const position = new Map(searchWords(words, search).map(({ word }, index) => [word, index]));
  const best = ({ main, similar }: SimilarGroup) =>
    Math.min(...[main, ...similar].map((word) => position.get(word) ?? Infinity));
  return similarGroups
    .map((group) => ({ group, best: best(group) }))
    .filter((match) => match.best < Infinity)
    .sort((a, b) => a.best - b.best)
    .map((match) => match.group);
}
