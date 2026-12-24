# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A public GRE vocabulary site with 1011 words: a word list with search, word pages, groups of similar words, flashcards, and reading passages. Hono renders the pages on a Cloudflare Worker. There is no database and no login. A login is planned for later.

## Commands

```sh
npm run dev                                          # wrangler dev, builds again after a change in src/ or data/
npm run build                                        # words, CSS, and browser scripts
npm test                                             # builds the words, then runs Vitest
npx vitest run src/similar.test.ts -t "main words"   # one test. Run npm run build:words first
npm run typecheck
npm run report:reading                               # numbers for the reading data, as Markdown
npx wrangler deploy --dry-run                        # builds the Worker without a deploy
```

There is no linter. A push to `main` is meant to publish the site at gre-vocab.takiuddin.me, through a Cloudflare build that is connected to the GitHub repository. Do not push untested work.

## Data flow

`scripts/build-words.ts` joins the files in `data/` and writes `.generated/words.json`, which `src/words.ts` imports into the Worker. It also joins `data/reading/` into `.generated/reading.json`. The script stops the build if the data breaks a rule, so read its `ERROR` lines first when a build fails. These files are generated and not in git: `.generated/`, `public/styles.css`, `public/flashcards.js`, `public/word.js`, and `public/reading.js`.

- `data/words.csv` sets the word list and the level of each word.
- `data/entries/*.json` holds the entries (type `Entry` in `src/vocab.ts`). The split into files has no meaning.
- `data/synonym-groups.txt` has one group of synonyms on each line. A word can be in more than one group.
- `data/pronunciations.json` holds American IPA without slashes.

`checkEntries` in `src/vocab.ts` enforces the rules for entries:

- Each sentence marks its headword as `[[word]]` or `[[form in the sentence|word]]`.
- Each sentence also marks every other list word in it, including the usual inflected forms. The page shows the easy meaning of those words.
- Each entry has at least three sentences of 25 words or more, one advanced meaning, and one synonym.

A mark links to one sense of a word. If a sentence uses a list word in a different sense, write the sentence again without that word.

Write the meanings and sentences for this site. Do not copy them from other vocabulary products.

## Synonyms and similar words

`linkSynonyms` in `src/synonyms.ts` joins the groups with the `synonyms` of the entries, and makes every pair work in both directions. The result is `listSynonyms` on each word. `NOT_LINKED` holds the pairs that must stay apart.

`src/similar.ts` selects the main words for `/similar` from those links. No two main words are synonyms of each other, and every word with a synonym is a main word or is under one. Do not write these groups by hand. Change `data/synonym-groups.txt`.

## Server and browser code

The same JSX components run in two places. The Worker uses `hono/jsx`. The files in `src/client/` are bundled by esbuild with `hono/jsx/dom`, which the `build:client` script sets, not `tsconfig.json`. Shared components such as `src/example.tsx` and `src/pronunciation.tsx` must work in both, and must not import `src/words.ts`, because that puts all the words in the browser bundle. For the same reason, `src/client/` imports only types from `src/decks.ts`.

The server puts the data of one deck in the page as JSON (`PageData` in `src/pages.tsx`), and `src/client/flashcards.tsx` reads it. Every other page works without JavaScript, except the listen button and the answer check on the reading pages.

## Flashcards

- `src/study.ts` holds the review logic with ts-fsrs, without browser code, so that tests can run it.
- `src/client/storage.ts` is the only file that uses `localStorage`. The key `gre-vocabulary:progress:v1` holds the progress of real users, so a change of its format needs a migration.
- Progress belongs to the word, not to the deck. `src/decks.ts` calculates the decks from the word order and the level, so a new word can move words between decks.
- `shown` selects the next sentence, so that a word shows a different sentence each time.

## Reading passages

`data/reading/<deck id>.json` holds the passages of one deck (type `DeckReading` in `src/reading.ts`). `checkReading` enforces the structure during the build, and `src/reading.test.ts` makes sure that the passages use every word of the deck. If a new word moves words between decks, that test can fail.

- The passage text has no marks. `vocabulary` holds a note for every list word in it, and the note names the exact form and the sentence id.
- The `options` of a `sentence` question are all the wrong sentences. The correct one is only in `correct`.
- Do not name a choice by its letter or position in an explanation, because the order of the choices can change.
- Do not make the correct choice the longest one as a habit. The report shows how often that occurs.
- The build cannot judge quality. For each new deck, give the questions without the answers to an independent reader, and check the facts in the passages. `docs/reading-validation.md` describes the first deck.

## Audio

Each word needs `public/audio/<word>.mp3`. These files are in git. A missing file is only a warning in the build, but a test fails. `scripts/build-audio.py` creates them from `data/pronunciations.json` with the Kokoro voice model. Its header explains how to get the model files. If you change a pronunciation, name the word to create its file again:

```sh
uv run scripts/build-audio.py <model folder> <word>
```

The script skips words that have a file, unless you name them. Kokoro needs the stress mark directly before the vowel, and `to_kokoro` moves it there. Without that step, the words sound wrong.
