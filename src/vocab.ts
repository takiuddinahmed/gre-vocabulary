export const levels = ["Basic", "Common", "Advanced"] as const;

export type Level = (typeof levels)[number];

export type Meaning = { partOfSpeech: string; text: string };

export type Entry = {
  word: string;
  /** One short meaning in everyday English. */
  easy: Meaning;
  /** One or more precise meanings at GRE level. */
  advanced: Meaning[];
  /** Mark each list word as [[word]] or [[form in the sentence|word]]. */
  examples: string[];
  synonyms: string[];
};

export type Segment = { text: string; word?: string };

const LONG_SENTENCE_WORDS = 25;
const MIN_LONG_SENTENCES = 3;

const MARK = /\[\[([^\]|]+)(?:\|([^\]|]+))?\]\]/g;

export function parseSentence(sentence: string): Segment[] {
  const segments: Segment[] = [];
  let end = 0;
  for (const match of sentence.matchAll(MARK)) {
    if (match.index > end) segments.push({ text: sentence.slice(end, match.index) });
    segments.push({ text: match[1], word: (match[2] ?? match[1]).toLowerCase() });
    end = match.index + match[0].length;
  }
  if (end < sentence.length) segments.push({ text: sentence.slice(end) });
  return segments;
}

/** Returns the marked words in a sentence, without the headword and without duplicates. */
export function otherWords(sentence: string, headword: string): string[] {
  const words = parseSentence(sentence).flatMap((s) => (s.word ? [s.word] : []));
  return [...new Set(words)].filter((word) => word !== headword);
}

function countWords(sentence: string): number {
  const text = parseSentence(sentence).map((segment) => segment.text).join("");
  return text.split(/\s+/).filter(Boolean).length;
}

/** Returns the usual spellings of a word: plural, past, -ing, and -ly forms. */
export function formsOf(word: string): string[] {
  const forms = [word, `${word}s`, `${word}es`, `${word}ed`, `${word}ing`, `${word}ly`];
  if (word.endsWith("e")) forms.push(`${word}d`, `${word.slice(0, -1)}ing`);
  if (word.endsWith("le")) forms.push(`${word.slice(0, -1)}y`);
  if (word.endsWith("ic")) forms.push(`${word}ally`);
  if (word.endsWith("y")) {
    const stem = word.slice(0, -1);
    forms.push(`${stem}ies`, `${stem}ied`, `${stem}ily`);
  }
  if (/[^aeiou][aeiou][bdgklmnprt]$/.test(word)) {
    const last = word.at(-1);
    forms.push(`${word}${last}ed`, `${word}${last}ing`);
  }
  return forms;
}

export function parseWordList(csv: string): Map<string, Level> {
  const rows = csv.trim().split(/\r?\n/).slice(1);
  return new Map(rows.map((row) => row.split(",") as [string, Level]));
}

/** Maps each usual spelling to its list word. */
export function wordsByForm(wordList: Iterable<string>): Map<string, string> {
  const words = [...wordList];
  const wordByForm = new Map<string, string>();
  for (const word of words) {
    for (const form of formsOf(word)) if (!wordByForm.has(form)) wordByForm.set(form, word);
  }
  // An exact list word wins over an inflected form of a different word.
  for (const word of words) wordByForm.set(word, word);
  return wordByForm;
}

/** Pass `finished` to check one batch: it names the words that have an entry in a different batch. */
export function checkEntries(entries: Entry[], wordList: Map<string, Level>, finished: Iterable<string> = []) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const written = new Set<string>();

  for (const { word } of entries) {
    if (written.has(word)) errors.push(`${word}: the entry is a duplicate`);
    written.add(word);
  }

  for (const word of finished) written.add(word);

  const wordByForm = wordsByForm(wordList.keys());

  for (const entry of entries) {
    const fail = (message: string) => errors.push(`${entry.word}: ${message}`);
    if (!wordList.has(entry.word)) fail("the word is not in data/words.csv");
    if (!entry.advanced?.length) fail("the entry needs at least one advanced meaning");
    for (const meaning of [entry.easy, ...(entry.advanced ?? [])]) {
      if (!meaning?.text?.trim() || !meaning.partOfSpeech?.trim()) fail("a meaning has an empty field");
    }
    if (!entry.synonyms?.length) fail("the entry needs at least one synonym");
    const long = (entry.examples ?? []).filter((example) => countWords(example) >= LONG_SENTENCE_WORDS);
    if (long.length < MIN_LONG_SENTENCES) {
      fail(`the entry needs at least ${MIN_LONG_SENTENCES} sentences of ${LONG_SENTENCE_WORDS} words or more`);
    }

    for (const example of entry.examples ?? []) {
      const segments = parseSentence(example);
      if (!segments.some((s) => s.word === entry.word)) fail(`an example does not mark the headword: ${example}`);
      for (const { text, word } of segments) {
        if (word) {
          if (!written.has(word)) fail(`"${word}" is marked but has no entry`);
          continue;
        }
        if (/\[\[|\]\]/.test(text)) fail(`an example has a broken mark: ${example}`);
        for (const token of text.toLowerCase().match(/[a-z]+/g) ?? []) {
          const found = wordByForm.get(token);
          if (!found) continue;
          if (written.has(found)) fail(`"${token}" is a list word without a mark: ${example}`);
          else warnings.push(`${entry.word}: "${token}" is a list word without an entry yet: ${example}`);
        }
      }
    }
  }
  return { errors, warnings };
}
