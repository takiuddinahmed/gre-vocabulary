import { Hono } from "hono";
import { jsxRenderer } from "hono/jsx-renderer";
import { decks } from "./decks";
import { DecksPage, HomePage, NotFoundPage, SimilarPage, StudyPage, WordPage } from "./pages";
import { PAGE_SIZE, parsePage } from "./pagination";
import { PassagePage, ReadingDeckPage, ReadingDecksPage } from "./reading-pages";
import { readingDecks } from "./readings";
import { searchWords } from "./search";
import { searchGroups, singleWords } from "./similar";
import { levels } from "./vocab";
import { findWord, words } from "./words";

const app = new Hono();

// The renderer adds the doctype. Each page supplies its own layout.
app.use(jsxRenderer(({ children }) => <>{children}</>));

const GROUPS_PER_PAGE = 25;

const searchText = (text: string | undefined) => (text ?? "").trim().slice(0, 50);

app.get("/", (c) => {
  const levelText = c.req.query("level");
  const level = levels.find((name) => name === levelText);
  if (levelText !== undefined && !level) return c.notFound();

  const search = searchText(c.req.query("q"));
  const matches = searchWords(level ? words.filter((word) => word.level === level) : words, search);
  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = parsePage(c.req.query("page"), pageCount);
  if (!page) return c.notFound();

  const start = (page - 1) * PAGE_SIZE;
  return c.render(
    <HomePage
      words={matches.slice(start, start + PAGE_SIZE)}
      total={matches.length}
      filter={{ level, search }}
      page={page}
      pageCount={pageCount}
    />,
  );
});

app.get("/word/:word", (c) => {
  const entry = findWord(c.req.param("word"));
  return entry ? c.render(<WordPage entry={entry} />) : c.notFound();
});

app.get("/similar", (c) => {
  const show = c.req.query("show");
  if (show !== undefined && show !== "single") return c.notFound();

  const single = show === "single";
  const search = searchText(c.req.query("q"));
  const groups = single ? [] : searchGroups(search);
  const singles = single ? searchWords(singleWords, search) : [];
  const total = groups.length + singles.length;
  const size = single ? PAGE_SIZE : GROUPS_PER_PAGE;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const page = parsePage(c.req.query("page"), pageCount);
  if (!page) return c.notFound();

  const start = (page - 1) * size;
  return c.render(
    <SimilarPage
      groups={groups.slice(start, start + size)}
      singles={singles.slice(start, start + size)}
      total={total}
      single={single}
      search={search}
      page={page}
      pageCount={pageCount}
    />,
  );
});

app.get("/flashcards", (c) => c.render(<DecksPage />));

app.get("/flashcards/:deck", (c) => {
  const deck = decks.find(({ id }) => id === c.req.param("deck"));
  return deck ? c.render(<StudyPage deck={deck} />) : c.notFound();
});

app.get("/reading", (c) => c.render(<ReadingDecksPage />));

app.get("/reading/:deck", (c) => {
  const reading = readingDecks.find(({ deck }) => deck === c.req.param("deck"));
  return reading ? c.render(<ReadingDeckPage reading={reading} />) : c.notFound();
});

app.get("/reading/:deck/:number", (c) => {
  const reading = readingDecks.find(({ deck }) => deck === c.req.param("deck"));
  const number = reading && parsePage(c.req.param("number"), reading.passages.length);
  return number ? c.render(<PassagePage reading={reading} number={number} />) : c.notFound();
});

app.notFound((c) => {
  c.status(404);
  return c.render(<NotFoundPage />);
});

export default app;
