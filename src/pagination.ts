export const PAGE_SIZE = 50;

/** Returns the page number, or undefined if the text is not a page from 1 to `pageCount`. */
export function parsePage(text: string | undefined, pageCount: number): number | undefined {
  if (text === undefined) return 1;
  if (!/^[1-9]\d*$/.test(text)) return undefined;
  const page = Number(text);
  return page <= pageCount ? page : undefined;
}

/** Returns the first page, the last page, and the pages near the current one. "gap" marks skipped pages. */
export function pageLinks(page: number, pageCount: number): (number | "gap")[] {
  const links: (number | "gap")[] = [];
  let previous = 0;
  for (let n = 1; n <= pageCount; n++) {
    if (n !== 1 && n !== pageCount && Math.abs(n - page) > 1) continue;
    if (n - previous === 2) links.push(n - 1);
    else if (n - previous > 2) links.push("gap");
    links.push(n);
    previous = n;
  }
  return links;
}
