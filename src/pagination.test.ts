import { expect, test } from "vitest";
import { pageLinks, parsePage } from "./pagination";

test("parsePage accepts only pages that exist", () => {
  expect(parsePage(undefined, 3)).toBe(1);
  expect(parsePage("3", 3)).toBe(3);
  for (const text of ["0", "4", "-1", "1.5", "two", ""]) expect(parsePage(text, 3)).toBeUndefined();
});

test("pageLinks shows the ends and the pages near the current page", () => {
  expect(pageLinks(1, 1)).toEqual([1]);
  expect(pageLinks(1, 21)).toEqual([1, 2, "gap", 21]);
  expect(pageLinks(10, 21)).toEqual([1, "gap", 9, 10, 11, "gap", 21]);
  expect(pageLinks(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
});
