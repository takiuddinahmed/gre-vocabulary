import type { Entry } from "./vocab.ts";

/** Pairs that an entry lists as synonyms, but that do not fit the main meanings of both words. */
const NOT_LINKED = ["chauvinist misogynist", "complicit involved"];

export function parseGroups(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line) => line.trim().split(/\s+/));
}

/**
 * Finds the synonyms of each word that are also words in our list. The pairs come from the groups
 * and from the synonyms in the entries, and every pair works in both directions.
 */
export function linkSynonyms(entries: Pick<Entry, "word" | "synonyms">[], groups: string[][]): Map<string, string[]> {
  const links = new Map(entries.map(({ word }) => [word, new Set<string>()]));
  const link = (a: string, b: string) => {
    if (a === b || NOT_LINKED.includes([a, b].sort().join(" "))) return;
    links.get(a)?.add(b);
    links.get(b)?.add(a);
  };
  for (const group of groups) for (const a of group) for (const b of group) link(a, b);
  for (const { word, synonyms } of entries) {
    for (const synonym of synonyms) if (links.has(synonym.toLowerCase())) link(word, synonym.toLowerCase());
  }
  return new Map([...links].map(([word, others]) => [word, [...others].sort()]));
}
