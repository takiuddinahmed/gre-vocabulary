# GRE Vocabulary

A website to learn 1011 GRE words. Each word has an easy meaning, precise meanings, six GRE-level sentences, synonyms, and a pronunciation in text and sound.

- Word list with search, levels, and page numbers
- Groups of similar words for revision
- Flashcards in 20 decks, with a review schedule. The browser saves the progress, so no login is necessary.
- GRE-style reading passages with questions and explanations. One deck is ready. These are not official ETS questions.

The site uses [Hono](https://hono.dev) on Cloudflare Workers.

## Run the site

You need Node.js 24 or later.

```sh
npm install
npm run dev
```

Run `npm run build` and then `npm test` to test the site. Run `npm run deploy` to put it on your Cloudflare account.

## Change the words

- `data/words.csv` is the word list with levels.
- `data/entries/` holds the meanings, sentences, and synonyms. The mark `[[form|word]]` shows a list word in a sentence.
- `data/synonym-groups.txt` holds the groups of similar words.
- `data/pronunciations.json` holds the phonetic text.
- `data/reading/` holds the reading passages, one file for each deck. Run `npm run report:reading` to see the numbers.

If you change a pronunciation, run `scripts/build-audio.py` for that word. The file explains how to get the voice model.

## Credits

The pronunciations are adapted from the CMU Pronouncing Dictionary. Its license is in `data/pronunciations-LICENSE.txt`. The sound files come from the [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) voice model.
