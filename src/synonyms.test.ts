import { expect, test } from "vitest";
import app from "./index";
import { linkSynonyms, parseGroups } from "./synonyms";
import { words } from "./words";

test("a synonym pair works in both directions", () => {
  const entries = [
    { word: "a", synonyms: ["B", "outside"] },
    { word: "b", synonyms: [] },
    { word: "c", synonyms: [] },
  ];
  const links = linkSynonyms(entries, parseGroups("# note\nb c\n"));
  expect(Object.fromEntries(links)).toEqual({ a: ["b"], b: ["a", "c"], c: ["b"] });
});

test("every list word in the synonyms of an entry is linked, except the two pairs that do not fit", () => {
  const names = new Set(words.map(({ word }) => word));
  const missed = words.flatMap(({ word, synonyms, listSynonyms }) =>
    synonyms.filter((s) => names.has(s.toLowerCase()) && !listSynonyms.includes(s.toLowerCase())).map((s) => `${word} ${s}`),
  );
  for (const pair of missed) expect(["chauvinist misogynist", "misogynist chauvinist", "complicit involved", "involved complicit"]).toContain(pair);
});

test("a word page links our synonyms and shows their easy meanings", async () => {
  const html = await (await app.request("/word/laconic")).text();
  const section = html.slice(html.indexOf("Synonyms"));
  for (const word of ["taciturn", "reticent", "pithy"]) expect(section).toContain(`href="/word/${word}"`);
  expect(section).toContain("quiet and not saying much");
  expect(section).toContain("Other synonyms: terse");
});
