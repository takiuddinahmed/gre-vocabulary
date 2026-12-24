import type { Level } from "./vocab";

export const difficulties = ["Easy", "Medium", "Hard"] as const;

export type Difficulty = (typeof difficulties)[number];

/** `single`: five choices, one correct. `multiple`: three choices, one to three correct. `sentence`: select one sentence. */
export type QuestionFormat = "single" | "multiple" | "sentence";

export type Option = {
  /** A letter, or the id of a sentence if the format is `sentence`. */
  id: string;
  /** A `sentence` option has no text, because the passage holds it. */
  text?: string;
  /** Why this choice is wrong. In the `multiple` format, also why it is correct. */
  why?: string;
};

export type Question = {
  id: string;
  format: QuestionFormat;
  skill: string;
  difficulty: Difficulty;
  prompt: string;
  /** In the `sentence` format, this list holds every wrong sentence. */
  options: Option[];
  correct: string[];
  explanation: string;
  /** The ids of the sentences that support the answer. */
  evidence: string[];
};

/** A list word in a passage. The passage text has no marks, so that it can also show without help. */
export type VocabularyNote = {
  /** The dictionary form, which is also the id of the word on this site. */
  word: string;
  /** The form in the passage. */
  form: string;
  sentence: string;
  partOfSpeech: string;
  /** The meaning in this passage. */
  meaning: string;
  clue: string;
  otherMeaning?: string;
};

export type Passage = {
  id: string;
  title: string;
  topic: string;
  subject: string;
  difficulty: Difficulty;
  sentences: { id: string; text: string }[];
  vocabulary: VocabularyNote[];
  questions: Question[];
};

export type DeckReading = {
  deck: string;
  /** The pages that we read to learn the question formats and the style. No text comes from them. */
  references: string[];
  passages: Passage[];
};

export type SentencePart = { text: string; note?: VocabularyNote };

const MIN_WORDS = 90;
const MAX_WORDS = 250;

export const passageLength = ({ sentences }: Passage) =>
  sentences.reduce((sum, { text }) => sum + text.split(/\s+/).filter(Boolean).length, 0);

/** Finds a form as a whole word, so that "register" does not match a part of "registers". */
const findForm = (text: string, form: string) => text.search(new RegExp(`\\b${form}\\b`, "i"));

/** Splits a sentence at its list words. */
export function splitSentence(text: string, notes: VocabularyNote[]): SentencePart[] {
  const found = notes
    .map((note) => ({ note, start: findForm(text, note.form) }))
    .filter(({ start }) => start >= 0)
    .sort((a, b) => a.start - b.start);
  const parts: SentencePart[] = [];
  let end = 0;
  for (const { note, start } of found) {
    if (start > end) parts.push({ text: text.slice(end, start) });
    end = start + note.form.length;
    parts.push({ text: text.slice(start, end), note });
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}

/** Returns the errors in the reading data. The rules cover the structure only. A person must judge the quality. */
export function checkReading(readings: DeckReading[], wordList: Map<string, Level>, wordOfForm: Map<string, string>): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const unique = (id: string) => {
    if (ids.has(id)) errors.push(`${id}: the id is a duplicate`);
    ids.add(id);
  };

  for (const { deck, passages } of readings) {
    for (const passage of passages) {
      const fail = (message: string) => errors.push(`${passage.id}: ${message}`);
      unique(passage.id);
      if (!passage.id.startsWith(`${deck}-p`)) fail(`the id must start with "${deck}-p"`);
      if (!passage.title || !passage.topic || !passage.subject) fail("the title, topic, or subject is empty");
      if (!difficulties.includes(passage.difficulty)) fail(`"${passage.difficulty}" is not a difficulty`);
      const length = passageLength(passage);
      if (length < MIN_WORDS || length > MAX_WORDS) fail(`the passage has ${length} words, not ${MIN_WORDS} to ${MAX_WORDS}`);

      const sentences = new Map(passage.sentences.map(({ id, text }) => [id, text]));
      if (sentences.size !== passage.sentences.length) fail("two sentences have the same id");

      for (const { word, form, sentence, partOfSpeech, meaning, clue } of passage.vocabulary) {
        if (!wordList.has(word)) fail(`"${word}" is not in data/words.csv`);
        if (findForm(sentences.get(sentence) ?? "", form) < 0) fail(`"${form}" is not in sentence ${sentence}`);
        if (!partOfSpeech || !meaning || !clue) fail(`the note for "${word}" has an empty field`);
      }
      for (const [id, text] of sentences) {
        const noted = passage.vocabulary.filter(({ sentence }) => sentence === id).map(({ form }) => form.toLowerCase());
        for (const token of text.toLowerCase().match(/[a-z]+/g) ?? []) {
          if (wordOfForm.has(token) && !noted.includes(token)) fail(`"${token}" in sentence ${id} is a list word without a note`);
        }
      }

      if (passage.questions.length < 2 || passage.questions.length > 4) fail("the passage needs 2 to 4 questions");
      for (const question of passage.questions) {
        unique(question.id);
        for (const message of checkQuestion(question, [...sentences.keys()])) errors.push(`${question.id}: ${message}`);
      }
    }
  }
  return errors;
}

function checkQuestion({ format, skill, difficulty, prompt, options, correct, explanation, evidence }: Question, sentences: string[]) {
  const errors: string[] = [];
  if (!skill || !prompt || !explanation) errors.push("the skill, prompt, or explanation is empty");
  if (!difficulties.includes(difficulty)) errors.push(`"${difficulty}" is not a difficulty`);
  if (evidence.length === 0 || evidence.some((id) => !sentences.includes(id))) errors.push("the evidence must name sentences of the passage");

  const ids = options.map(({ id }) => id);
  const choices = format === "sentence" ? sentences : ids;
  if (new Set(ids).size !== ids.length) errors.push("two options have the same id");
  if (correct.length === 0 || new Set(correct).size !== correct.length || correct.some((id) => !choices.includes(id))) {
    errors.push("the correct answers must be different options of the question");
  }
  if (format !== "multiple" && correct.length !== 1) errors.push("the question needs one correct answer");

  if (format === "sentence") {
    const wrong = sentences.filter((id) => !correct.includes(id));
    if (wrong.join() !== ids.join()) errors.push("the options must be all the wrong sentences, in order");
  } else {
    const count = format === "single" ? 5 : 3;
    if (options.length !== count) errors.push(`the question needs ${count} options`);
    if (options.some(({ text }) => !text)) errors.push("an option has no text");
  }
  if (options.some(({ id, why }) => !why && (format === "multiple" || !correct.includes(id)))) errors.push("an option has no reason");
  return errors;
}
