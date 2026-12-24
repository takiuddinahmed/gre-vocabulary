import { expect, test } from "vitest";
import app from "./index";
import { similarGroups, singleWords } from "./similar";
import { findWord, words } from "./words";

const get = async (path: string) => (await app.request(path)).text();
const wordLinks = (html: string) => [...html.matchAll(/href="\/word\/([a-z]+)"/g)].map((match) => match[1]);

test("no two main words are similar to each other", () => {
  const mains = new Set(similarGroups.map(({ main }) => main));
  for (const { main, similar } of similarGroups) {
    expect(similar.filter((word) => mains.has(word))).toEqual([]);
    expect(similar).toEqual(findWord(main)?.listSynonyms);
  }
});

test("the two tabs together show every word", async () => {
  const listed = new Set<string>();
  for (const [show, count, size] of [["", similarGroups.length, 25], ["&show=single", singleWords.length, 50]] as const) {
    for (let page = 1; page <= Math.ceil(count / size); page++) {
      for (const word of wordLinks(await get(`/similar?page=${page}${show}`))) listed.add(word);
    }
  }
  expect([...listed].sort()).toEqual(words.map(({ word }) => word).sort());
});

test("a search finds the group of a word that is not a main word", async () => {
  const links = wordLinks(await get("/similar?q=frugal"));
  expect(links).toEqual(expect.arrayContaining(["economical", "frugal", "thrifty", "parsimonious", "provident"]));
});

test("a wrong page or tab returns the not-found page", async () => {
  for (const path of ["/similar?page=99", "/similar?page=x", "/similar?show=other"]) {
    expect((await app.request(path)).status).toBe(404);
  }
});
