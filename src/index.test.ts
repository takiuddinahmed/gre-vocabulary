import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import app from "./index";
import { words } from "./words";

const wordLinks = (html: string) => [...html.matchAll(/href="\/word\/([a-z]+)"/g)].map((match) => match[1]);
const get = async (path: string) => (await app.request(path)).text();

test("the home page lists words with their easy meanings", async () => {
  const response = await app.request("/");
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(html).toMatch(/^<!DOCTYPE html><html/);
  expect(wordLinks(html)).toHaveLength(50);
});

test("a word page shows both kinds of meanings and the meaning of other list words", async () => {
  const html = await (await app.request("/word/laconic")).text();
  expect(html).toContain("/ləˈkɑnɪk/");
  expect(html).toContain('data-audio="/audio/laconic.mp3"');
  expect(html).toContain("using very few words");
  expect(html).toContain("brief in speech or writing");
  expect(html).toContain('<a href="/word/garrulous"');
  expect(html).toContain("talking too much");
  expect(html).not.toContain("[[");
});

test("an unknown word returns the not-found page", async () => {
  const response = await app.request("/word/zebra");
  expect(response.status).toBe(404);
  expect(await response.text()).toContain("This page does not exist");
});

test("the pages together list every word once", async () => {
  const listed: string[] = [];
  for (let page = 1; page <= Math.ceil(words.length / 50); page++) listed.push(...wordLinks(await get(`/?page=${page}`)));
  expect(listed).toEqual(words.map(({ word }) => word));
});

test("a level has its own pages and keeps the level in the page links", async () => {
  const html = await get("/?level=Advanced&page=2");
  const advanced = words.filter(({ level }) => level === "Advanced").map(({ word }) => word);
  expect(wordLinks(html)).toEqual(advanced.slice(50, 100));
  expect(html).toContain('href="/?level=Advanced&amp;page=3"');
  expect(html).toContain('href="/?level=Advanced"');
});

test("a page or level that does not exist returns the not-found page", async () => {
  for (const path of ["/?page=0", "/?page=999", "/?page=x", "/?level=Hard"]) {
    expect((await app.request(path)).status).toBe(404);
  }
});

test("the flashcard pages list the decks and hold the data of one deck", async () => {
  expect(await get("/flashcards")).toContain('href="/flashcards/basic-7"');
  const html = await get("/flashcards/common-1");
  const data = JSON.parse(html.match(/id="deck-data">(.*?)<\/script>/)![1]);
  expect(data.words).toHaveLength(52);
  expect(data.words[0].examples).toHaveLength(6);
  expect((await app.request("/flashcards/common-9")).status).toBe(404);
});

test("every word has an audio file", () => {
  expect(words.filter(({ word }) => !existsSync(`public/audio/${word}.mp3`)).map(({ word }) => word)).toEqual([]);
});
