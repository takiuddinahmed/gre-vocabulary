import type { PropsWithChildren } from "hono/jsx";
import { raw } from "hono/html";
import { deckData, decks, type Deck } from "./decks";
import { Example } from "./example";
import { pageLinks } from "./pagination";
import type { SimilarGroup } from "./similar";
import { levels, type Level } from "./vocab";
import { Pronunciation } from "./pronunciation";
import { findWord, type Word } from "./words";

export function Layout({ title, description, children }: PropsWithChildren<{ title: string; description: string }>) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        <header class="border-b border-line">
          <nav aria-label="Main" class="mx-auto flex max-w-3xl flex-wrap items-center gap-x-5 px-4 max-[380px]:gap-x-3 max-[380px]:text-sm sm:gap-x-6 sm:px-5">
            <a href="/" class="w-full pt-3 font-semibold sm:mr-auto sm:w-auto sm:py-4">GRE Vocabulary</a>
            <a href="/" class="py-3 hover:text-accent sm:py-4">Words</a>
            <a href="/similar" class="py-3 hover:text-accent sm:py-4">Similar words</a>
            <a href="/flashcards" class="py-3 hover:text-accent sm:py-4">Flashcards</a>
            <a href="/reading" class="py-3 hover:text-accent sm:py-4">Reading</a>
          </nav>
        </header>
        <main class="mx-auto max-w-3xl px-4 py-6 sm:px-5 sm:py-10">{children}</main>
        <footer class="border-t border-line">
          <p class="mx-auto max-w-3xl px-4 py-6 text-sm text-soft sm:px-5">
            Pronunciations are adapted from the CMU Pronouncing Dictionary (<a href="/pronunciations-LICENSE.txt" class="underline">license</a>).
            A computer voice speaks the words.
          </p>
        </footer>
      </body>
    </html>
  );
}

type Filter = { level?: Level; search: string };

function listUrl({ level, search }: Filter, page = 1): string {
  const query = new URLSearchParams();
  if (search) query.set("q", search);
  if (level) query.set("level", level);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/?${query}` : "/";
}

type PaginationProps = { urlOf: (page: number) => string; page: number; pageCount: number };

function Pagination({ urlOf, page, pageCount }: PaginationProps) {
  const box = "flex h-11 min-w-11 items-center justify-center rounded px-2";
  const link = `${box} text-accent hover:underline`;
  return (
    <nav aria-label="Pages" class="mt-8 flex flex-wrap items-center justify-center gap-1">
      {page > 1 && <a href={urlOf(page - 1)} rel="prev" class={link}>Previous</a>}
      {pageLinks(page, pageCount).map((n) => {
        if (n === "gap") return <span aria-hidden="true" class="px-1 text-soft">…</span>;
        if (n === page) return <span aria-current="page" class={`${box} bg-accent font-semibold text-page`}>{n}</span>;
        return <a href={urlOf(n)} aria-label={`Page ${n}`} class={link}>{n}</a>;
      })}
      {page < pageCount && <a href={urlOf(page + 1)} rel="next" class={link}>Next</a>}
    </nav>
  );
}

type SearchFormProps = { action: string; search: string; hidden?: { name: string; value: string } };

function SearchForm({ action, search, hidden }: SearchFormProps) {
  return (
    <form action={action} role="search" class="mt-6 flex gap-2 sm:mt-8">
      {hidden && <input type="hidden" name={hidden.name} value={hidden.value} />}
      <input
        type="search"
        name="q"
        value={search}
        maxlength={50}
        aria-label="Search for a word or meaning"
        placeholder="Search for a word or meaning"
        autocomplete="off"
        autocapitalize="none"
        enterkeyhint="search"
        class="h-12 min-w-0 flex-1 rounded border border-soft bg-page px-3 text-base placeholder:text-soft"
      />
      <button type="submit" class="h-12 rounded bg-accent px-5 font-semibold text-page">Search</button>
    </form>
  );
}

const wordsOf = (names: string[]) => names.map(findWord).filter((word) => word !== undefined);

function WordGrid({ words }: { words: Word[] }) {
  return (
    <ul class="mt-2 grid gap-x-8 sm:grid-cols-2">
      {words.map(({ word, easy }) => (
        <li class="border-b border-line">
          <a href={`/word/${word}`} class="group block py-3">
            <span class="font-word text-lg font-bold group-hover:text-accent">{word}</span>
            <span class="block text-sm text-soft">{easy.text}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const tabClass = (selected: boolean) =>
  `-mb-px border-b-2 py-3 ${selected ? "border-accent font-semibold" : "border-transparent text-soft hover:text-accent"}`;

type HomeProps = { words: Word[]; total: number; filter: Filter; page: number; pageCount: number };

export function HomePage({ words, total, filter, page, pageCount }: HomeProps) {
  const { level, search } = filter;
  const listName = level ? `${level} GRE words` : "GRE Vocabulary";
  const name = search ? `Search for "${search}" | ${listName}` : listName;
  return (
    <Layout
      title={page > 1 ? `${name}, page ${page}` : name}
      description="Learn GRE words with an easy meaning, precise meanings, and GRE-level sentences."
    >
      <h1 class="font-word text-3xl font-bold sm:text-4xl text-balance">Learn the words that the GRE uses</h1>
      <p class="mt-3 max-w-prose text-soft">Each word has an easy meaning, precise meanings, and GRE-level sentences.</p>

      <SearchForm action="/" search={search} hidden={level && { name: "level", value: level }} />

      <nav aria-label="Levels" class="mt-6 flex flex-wrap gap-x-6 border-b border-line">
        {[undefined, ...levels].map((option) => (
          <a
            href={listUrl({ level: option, search })}
            aria-current={option === level ? "true" : undefined}
            class={tabClass(option === level)}
          >
            {option ?? "All"}
          </a>
        ))}
      </nav>

      <p class="mt-4 text-sm text-soft">
        {total} {total === 1 ? "word" : "words"}
        {search && ` for "${search}"`}
        {pageCount > 1 && `, page ${page} of ${pageCount}`}
        {search && <> (<a href={listUrl({ level, search: "" })} class="-my-3 inline-block py-3 text-accent underline">clear the search</a>)</>}
      </p>
      {total === 0 && <p class="mt-6">No word matches. Look at the spelling, or search for a simple meaning such as "friendly".</p>}
      <WordGrid words={words} />
      {pageCount > 1 && <Pagination urlOf={(n) => listUrl(filter, n)} page={page} pageCount={pageCount} />}
    </Layout>
  );
}

const sectionTitle = "mt-8 text-sm font-semibold text-accent";

export function WordPage({ entry }: { entry: Word }) {
  const { word, level, pronunciation, easy, advanced, examples, synonyms, listSynonyms } = entry;
  const otherSynonyms = synonyms.filter((synonym) => !listSynonyms.includes(synonym.toLowerCase()));
  return (
    <Layout title={`${word}: meaning and GRE sentences | GRE Vocabulary`} description={`${word}: ${easy.text}`}>
      <h1 class="font-word text-4xl font-bold sm:text-5xl">{word}</h1>
      <Pronunciation word={word} pronunciation={pronunciation} />
      <p class="text-soft">{easy.partOfSpeech}, {level} level</p>

      <h2 class={sectionTitle}>Easy meaning</h2>
      <p class="mt-1 text-2xl">{easy.text}</p>

      <h2 class={sectionTitle}>{advanced.length > 1 ? "Advanced meanings" : "Advanced meaning"}</h2>
      <ol class="mt-1 list-decimal space-y-1 pl-5">
        {advanced.map(({ partOfSpeech, text }) => (
          <li><i class="text-soft">{partOfSpeech}</i> {text}</li>
        ))}
      </ol>

      <h2 class={sectionTitle}>Sentences</h2>
      <ul>
        {examples.map((sentence) => (
          <li class="border-b border-line py-5 last:border-0">
            <Example sentence={sentence} headword={word} meaningOf={(other) => findWord(other)?.easy.text} />
          </li>
        ))}
      </ul>

      <h2 class={sectionTitle}>Synonyms</h2>
      {listSynonyms.length > 0 && <WordGrid words={wordsOf(listSynonyms)} />}
      {otherSynonyms.length > 0 && (
        <p class="mt-3">{listSynonyms.length > 0 && "Other synonyms: "}{otherSynonyms.join(", ")}</p>
      )}
      <script type="module" src="/word.js"></script>
    </Layout>
  );
}

type SimilarProps = {
  /** The groups or the single words on this page. The other list is empty. */
  groups: SimilarGroup[];
  singles: Word[];
  total: number;
  single: boolean;
  search: string;
  page: number;
  pageCount: number;
};

export function SimilarPage({ groups, singles, total, single, search, page, pageCount }: SimilarProps) {
  const urlOf = (options: { single: boolean; search: string; page?: number }) => {
    const query = new URLSearchParams();
    if (options.search) query.set("q", options.search);
    if (options.single) query.set("show", "single");
    if (options.page && options.page > 1) query.set("page", String(options.page));
    return query.size > 0 ? `/similar?${query}` : "/similar";
  };
  const unit = single ? "word" : "main word";
  return (
    <Layout
      title={`Similar GRE words${page > 1 ? `, page ${page}` : ""} | GRE Vocabulary`}
      description="Revise GRE words by meaning. Each main word shows all the similar words in the list."
    >
      <h1 class="font-word text-3xl font-bold sm:text-4xl">Similar words</h1>
      <p class="mt-3 max-w-prose text-soft">
        Each main word has a different meaning. The words under it have a similar meaning, so you can revise them together.
      </p>
      <SearchForm action="/similar" search={search} hidden={single ? { name: "show", value: "single" } : undefined} />
      <nav aria-label="Word groups" class="mt-6 flex flex-wrap gap-x-6 border-b border-line">
        {[false, true].map((option) => (
          <a href={urlOf({ single: option, search })} aria-current={option === single ? "true" : undefined} class={tabClass(option === single)}>
            {option ? "No similar words" : "With similar words"}
          </a>
        ))}
      </nav>
      <p class="mt-4 text-sm text-soft">
        {total} {total === 1 ? unit : `${unit}s`}
        {search && ` for "${search}"`}
        {pageCount > 1 && `, page ${page} of ${pageCount}`}
        {search && <> (<a href={urlOf({ single, search: "" })} class="-my-3 inline-block py-3 text-accent underline">clear the search</a>)</>}
      </p>
      {total === 0 && <p class="mt-6">No word matches here. Look at the spelling, or open the other tab.</p>}
      {groups.map(({ main, similar }) => (
        <section class="mt-6">
          <h2 class="font-word text-2xl font-bold"><a href={`/word/${main}`} class="inline-block py-2 hover:text-accent">{main}</a></h2>
          <p>{findWord(main)?.easy.text}</p>
          <div class="mt-3 border-l-2 border-accent pl-4"><WordGrid words={wordsOf(similar)} /></div>
        </section>
      ))}
      {singles.length > 0 && <WordGrid words={singles} />}
      {pageCount > 1 && <Pagination urlOf={(n) => urlOf({ single, search, page: n })} page={page} pageCount={pageCount} />}
    </Layout>
  );
}

/** Puts data in the page for the browser script. The replacement keeps "</script>" out of the data. */
function PageData({ id, data }: { id: string; data: unknown }) {
  return <script type="application/json" id={id}>{raw(JSON.stringify(data).replaceAll("<", "\\u003c"))}</script>;
}

function FlashcardScript() {
  return (
    <>
      <noscript><p class="mt-6">Flashcards need JavaScript. Turn it on in your browser, and load the page again.</p></noscript>
      <script type="module" src="/flashcards.js"></script>
    </>
  );
}

export function DecksPage() {
  const deckWords = Object.fromEntries(decks.map((deck) => [deck.id, deck.words.map(({ word }) => word)]));
  return (
    <Layout title="GRE flashcards | GRE Vocabulary" description="Study 1000 GRE words in decks of about 50 words, with a review schedule.">
      <h1 class="font-word text-3xl font-bold sm:text-4xl">Flashcards</h1>
      <p class="mt-3 max-w-prose text-soft">
        Select a deck of about 50 words. Words that you find hard come back sooner. This browser saves your progress.
      </p>
      <ul class="mt-6">
        {decks.map(({ id, name, words }) => (
          <li class="border-b border-line py-3">
            <a href={`/flashcards/${id}`} class="block py-2 font-word text-xl font-bold hover:text-accent">{name}</a>
            <div id={`progress-${id}`} class="min-h-8 text-sm text-soft">{words.length} words</div>
          </li>
        ))}
      </ul>
      <PageData id="deck-words" data={deckWords} />
      <FlashcardScript />
    </Layout>
  );
}

export function StudyPage({ deck }: { deck: Deck }) {
  return (
    <Layout title={`${deck.name} flashcards | GRE Vocabulary`} description={`Study ${deck.words.length} GRE words with flashcards.`}>
      <p><a href="/flashcards" class="-mt-3 inline-block py-3 text-accent underline">All decks</a></p>
      <h1 class="mb-3 text-2xl font-semibold">{deck.name}</h1>
      <div id="study" class="min-h-96"></div>
      <PageData id="deck-data" data={deckData(deck)} />
      <FlashcardScript />
    </Layout>
  );
}

export function NotFoundPage() {
  return (
    <Layout title="Page not found | GRE Vocabulary" description="This page does not exist.">
      <h1 class="font-word text-3xl font-bold sm:text-4xl">This page does not exist</h1>
      <p class="mt-3">The address is wrong, or the word is not on the site. <a href="/" class="text-accent underline">Open the word list</a></p>
    </Layout>
  );
}
