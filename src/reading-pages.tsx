import type { PropsWithChildren } from "hono/jsx";
import { Layout } from "./pages";
import { passageLength, splitSentence, type Passage, type Question } from "./reading";
import { readingDecks, type ReadingDeck } from "./readings";

const title = "font-word text-3xl font-bold sm:text-4xl";
const back = "-mt-3 inline-block py-3 text-accent underline";

function Origin() {
  return (
    <p class="mt-10 text-sm text-soft">
      These passages and questions are independent GRE-style practice, written for this site. They are not official ETS questions,
      and the difficulty is our estimate.
    </p>
  );
}

export function ReadingDecksPage() {
  return (
    <Layout title="GRE-style reading passages | GRE Vocabulary" description="Read short GRE-style passages that use the words of each deck, and answer questions.">
      <h1 class={title}>Reading</h1>
      <p class="mt-3 max-w-prose text-soft">Each deck has passages that use its words, with questions and explanations.</p>
      <ul class="mt-6">
        {readingDecks.map(({ deck, name, passages }) => (
          <li class="border-b border-line">
            <a href={`/reading/${deck}`} class="group block py-4">
              <span class="font-word text-xl font-bold group-hover:text-accent">{name}</span>
              <span class="block text-sm text-soft">
                {passages.length} passages, {passages.flatMap(({ questions }) => questions).length} questions
              </span>
            </a>
          </li>
        ))}
      </ul>
      <Origin />
    </Layout>
  );
}

export function ReadingDeckPage({ reading }: { reading: ReadingDeck }) {
  const { deck, name, passages } = reading;
  return (
    <Layout title={`${name}: reading passages | GRE Vocabulary`} description={`${passages.length} GRE-style passages that use the words of ${name}.`}>
      <p><a href="/reading" class={back}>All decks</a></p>
      <h1 class={title}>{name}: reading</h1>
      <ol class="mt-6">
        {passages.map((passage, index) => (
          <li class="border-b border-line">
            <a href={`/reading/${deck}/${index + 1}`} class="group block py-4">
              <span class="font-word text-xl font-bold group-hover:text-accent">{index + 1}. {passage.title}</span>
              <span class="block text-sm text-soft">{details(passage)}, {passage.questions.length} questions</span>
            </a>
          </li>
        ))}
      </ol>
      <Origin />
    </Layout>
  );
}

const details = (passage: Passage) => `${passage.topic}, ${passage.difficulty}, ${passageLength(passage)} words`;

export function PassagePage({ reading, number }: { reading: ReadingDeck; number: number }) {
  const { deck, name, passages } = reading;
  const passage = passages[number - 1];
  const { sentences, vocabulary, questions } = passage;
  return (
    <Layout title={`${passage.title}: GRE-style passage | GRE Vocabulary`} description={`A GRE-style passage about ${passage.subject}, with ${questions.length} questions.`}>
      <p><a href={`/reading/${deck}`} class={back}>{name}: all passages</a></p>
      <article class="group">
        <h1 class={title}>{passage.title}</h1>
        <p class="mt-2 text-sm text-soft">{details(passage)}</p>
        <p class="mt-6 font-word text-lg leading-relaxed" id="passage">
          {sentences.map(({ id, text }) => (
            <>
              <span data-sentence={id}>
                {splitSentence(text, vocabulary.filter(({ sentence }) => sentence === id)).map(({ text, note }) =>
                  note ? <span class="group-has-[#help:checked]:font-bold group-has-[#help:checked]:text-accent">{text}</span> : text,
                )}
              </span>{" "}
            </>
          ))}
        </p>
        <label class="mt-4 flex min-h-11 w-fit cursor-pointer items-center gap-3">
          <input type="checkbox" id="help" autocomplete="off" class="size-5 accent-accent" />
          Show the vocabulary words
        </label>
        <dl class="hidden group-has-[#help:checked]:block">
          {vocabulary.map(({ word, form, partOfSpeech, meaning, clue, otherMeaning }) => (
            <div class="border-b border-line py-3">
              <dt>
                <a href={`/word/${word}`} class="font-word text-lg font-bold text-accent underline decoration-dotted underline-offset-4">{word}</a>{" "}
                <span class="text-sm text-soft">{partOfSpeech}{form.toLowerCase() !== word && `, here "${form}"`}</span>
              </dt>
              <dd>{meaning}</dd>
              <dd class="text-sm text-soft">Clue: {clue}</dd>
              {otherMeaning && <dd class="text-sm text-soft">Other meaning: {otherMeaning}</dd>}
            </div>
          ))}
        </dl>
      </article>

      <h2 class="mt-10 text-xl font-semibold">Questions</h2>
      {questions.map((question, index) => <QuestionForm question={question} number={index + 1} passage={passage} />)}

      <nav aria-label="Passages" class="mt-8 flex justify-between gap-4">
        {number > 1 ? <a href={`/reading/${deck}/${number - 1}`} rel="prev" class="py-3 text-accent underline">Previous passage</a> : <span />}
        {number < passages.length && <a href={`/reading/${deck}/${number + 1}`} rel="next" class="py-3 text-accent underline">Next passage</a>}
      </nav>
      <Origin />
      <script type="module" src="/reading.js"></script>
    </Layout>
  );
}

const sentenceNumber = (id: string) => `Sentence ${id.slice(1)}`;

function QuestionForm({ question, number, passage }: { question: Question; number: number; passage: Passage }) {
  const { id, format, prompt, options, correct } = question;
  const choices = format === "sentence"
    ? passage.sentences.map(({ id, text }) => ({ id, name: sentenceNumber(id), text: `${text.split(" ").slice(0, 7).join(" ")}…` }))
    : options.map(({ id, text }) => ({ id, name: id.toUpperCase(), text }));
  return (
    <form class="border-b border-line py-6" data-format={format} data-correct={correct.join(" ")}>
      <fieldset>
        <legend class="font-semibold">{number}. {prompt}</legend>
        {format === "sentence" && <p class="mt-1 text-sm text-soft">You can also select the sentence in the passage.</p>}
        <div class="mt-3">
          {choices.map((choice) => (
            <label class="flex min-h-11 cursor-pointer items-start gap-3 rounded px-2 py-2.5 hover:bg-line/50 has-checked:bg-line/60">
              <input type={format === "multiple" ? "checkbox" : "radio"} name={id} value={choice.id} autocomplete="off" class="mt-0.5 size-5 shrink-0 accent-accent" />
              <span><span class="font-semibold">{choice.name}.</span> {choice.text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" hidden class="min-h-12 rounded bg-accent px-5 font-semibold text-page">Check the answer</button>
        <p role="status" class="font-semibold"></p>
      </div>
      <Explanation question={question} passage={passage} />
    </form>
  );
}

function Part({ name, children }: PropsWithChildren<{ name: string }>) {
  return (
    <>
      <h3 class="mt-4 text-sm font-semibold text-accent">{name}</h3>
      {children}
    </>
  );
}

function Explanation({ question, passage }: { question: Question; passage: Passage }) {
  const { format, options, correct, explanation, evidence, skill, difficulty } = question;
  const nameOf = (id: string) => (format === "sentence" ? sentenceNumber(id) : id.toUpperCase());
  return (
    <details class="mt-3">
      <summary class="min-h-11 cursor-pointer py-2.5 text-accent">Show the answer and the explanation</summary>
      <p class="mt-1 font-semibold">{correct.length > 1 ? "Correct answers" : "Correct answer"}: {correct.map(nameOf).join(", ")}</p>
      <p class="mt-1">{explanation}</p>
      <Part name="Evidence in the passage">
        {passage.sentences.filter(({ id }) => evidence.includes(id)).map(({ id, text }) => (
          <p class="mt-1 font-word"><span class="font-sans text-sm text-soft">{sentenceNumber(id)}:</span> {text}</p>
        ))}
      </Part>
      <Part name={format === "multiple" ? "Each choice" : "Why the other choices are wrong"}>
        <ul class="mt-1 space-y-1">
          {options.map(({ id, why }) => why && <li><span class="font-semibold">{nameOf(id)}.</span> {why}</li>)}
        </ul>
      </Part>
      <p class="mt-4 text-sm text-soft">Skill: {skill}. Difficulty: {difficulty}.</p>
    </details>
  );
}
