import { expect, test } from "vitest";
import app from "./index";
import { searchWords } from "./search";
import { words } from "./words";

const search = (text: string) => searchWords(words, text).map(({ word }) => word);

test("a spelling match comes before a meaning match", () => {
  expect(search("  LACONIC ")[0]).toBe("laconic");
  expect(search("ab").slice(0, 3)).toEqual(["aberrant", "aberration", "abjure"]);
});

test("a search finds easy meanings and synonyms", () => {
  expect(search("friendly")).toContain("affable");
  expect(search("terse")).toContain("laconic");
});

test("an empty search returns all the words", () => {
  expect(search("   ")).toHaveLength(words.length);
});

test("the page keeps the search in its level links and page links", async () => {
  const html = await (await app.request("/?q=a&level=Common")).text();
  expect(html).toContain('value="a"');
  expect(html).toContain('href="/?q=a&amp;level=Common&amp;page=2"');
  expect(html).toContain('href="/?q=a&amp;level=Basic"');
});

test("a search with no match shows a message, and the page escapes the text", async () => {
  const response = await app.request(`/?q=${encodeURIComponent('"><script>x</script>')}`);
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(html).toContain("No word matches");
  expect(html).not.toContain("<script>");
});
