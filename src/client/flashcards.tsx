import { useEffect, useRef, useState } from "hono/jsx";
import { render } from "hono/jsx/dom";
import type { DeckData } from "../decks";
import { Example } from "../example";
import { Pronunciation } from "../pronunciation";
import { formatWait, gradeOptions, nextDue, nextWord, sentenceFor, type Progress } from "../study";
import { listenForAudioButtons } from "./audio";
import { ProgressBar } from "./progress-bar";
import { loadProgress, saveWord } from "./storage";

type Current = { word: string; sentence: string } | undefined;

const button = "min-h-12 rounded px-1 py-2 font-semibold";
/** On a phone, the buttons stay at the bottom of the screen while a long card scrolls. */
const actions = "sticky bottom-0 -mx-4 bg-page px-4 py-3 sm:static sm:mx-0 sm:px-0";

function Study({ deck }: { deck: DeckData }) {
  const names = deck.words.map(({ word }) => word);
  const progress = useRef<Progress>(null);
  const [saved, setSaved] = useState(true);
  const [answer, setAnswer] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  progress.current ??= loadProgress();
  const records = progress.current;

  const save = (word: string, value: Progress[string]) => {
    records[word] = value;
    if (!saveWord(word, value)) setSaved(false);
  };

  const select = (): Current => {
    const word = nextWord(names, records, new Date());
    if (!word) return undefined;
    const { examples } = deck.words[names.indexOf(word)];
    return { word, sentence: sentenceFor(examples, records[word]?.shown ?? 0) };
  };

  const [current, setCurrent] = useState<Current>(select);
  const options = current && answer ? gradeOptions(records[current.word], new Date()) : [];

  /** Shows the meaning and counts this view, so that the next view uses the next sentence. */
  const reveal = () => {
    if (!current || answer) return;
    const record = records[current.word];
    save(current.word, { ...record, shown: (record?.shown ?? 0) + 1 });
    setAnswer(true);
  };

  const grade = (index: number) => {
    if (!current || !options[index]) return;
    save(current.word, { ...records[current.word], card: options[index].card });
    setAnswer(false);
    setCurrent(select());
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key.toLowerCase() === "p") panel.current?.querySelector<HTMLElement>("[data-audio]")?.click();
      if (answer && /^[1-4]$/.test(event.key)) grade(Number(event.key) - 1);
      const onControl = event.target instanceof Element && event.target.closest("a, button");
      if (!answer && current && event.key === " " && !onControl) {
        event.preventDefault();
        reveal();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  // Move the focus with the content, so that a screen reader reads the new text.
  useEffect(() => panel.current?.focus({ preventScroll: true }), [current, answer]);

  const entry = current && deck.words[names.indexOf(current.word)];
  const due = nextDue(names, records);

  return (
    <>
      <ProgressBar words={names} progress={records} />
      {!saved && (
        <p role="alert" class="mt-4 rounded border border-line p-3">
          This browser cannot save your progress. Your progress disappears when you close this page.
        </p>
      )}
      <div ref={panel} tabindex={-1} class="mt-4 rounded-lg border border-line p-4 outline-none sm:mt-6 sm:p-8">
        {!entry && (
          <>
            <h2 class="text-2xl font-semibold">You finished this deck for now</h2>
            {due && <p class="mt-2">The next word is ready for review in {formatWait(new Date(), due)}.</p>}
            <a href="/flashcards" class="mt-2 inline-block py-3 text-accent underline">Select another deck</a>
          </>
        )}
        {entry && (
          <>
            <div class={answer ? "" : "flex flex-col items-center py-14"}>
              <h2 class="font-word text-4xl font-bold sm:text-5xl">{entry.word}</h2>
              <Pronunciation word={entry.word} pronunciation={entry.pronunciation} />
            </div>
            {answer && (
              <>
                <p class="mt-4 text-xl"><i class="text-soft">{entry.easy.partOfSpeech}</i> {entry.easy.text}</p>
                <ul class="mt-3 list-disc space-y-1 pl-5 text-soft">
                  {entry.advanced.map(({ partOfSpeech, text }) => <li><i>{partOfSpeech}</i> {text}</li>)}
                </ul>
                <div class="mt-6 border-t border-line pt-6">
                  <Example sentence={current.sentence} headword={entry.word} meaningOf={(word) => deck.meanings[word]} />
                </div>
              </>
            )}
          </>
        )}
      </div>
      {entry && !answer && (
        <div class={actions}>
          <button type="button" onClick={reveal} class={`${button} w-full bg-accent text-page`}>
            Show the meaning
          </button>
        </div>
      )}
      {entry && answer && (
        <div class={actions}>
          <p class="text-sm text-soft">How well did you know this word?</p>
          <div class="mt-2 grid grid-cols-4 gap-2">
            {options.map(({ name, card }, index) => (
              <button type="button" onClick={() => grade(index)} class={`${button} border border-accent text-accent hover:bg-accent hover:text-page`}>
                {name}
                <span class="block text-sm font-normal">{formatWait(new Date(), card.due)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {entry && (
        <p class="mt-4 hidden text-sm text-soft sm:block">Keyboard: press P to listen, Space to show the meaning, and 1 to 4 to grade the word.</p>
      )}
    </>
  );
}

const readData = <T,>(id: string): T | undefined => {
  const text = document.getElementById(id)?.textContent;
  return text ? (JSON.parse(text) as T) : undefined;
};

listenForAudioButtons();

const deck = readData<DeckData>("deck-data");
const study = document.getElementById("study");
if (deck && study) render(<Study deck={deck} />, study);

function showDeckProgress() {
  const progress = loadProgress();
  for (const [id, words] of Object.entries(readData<Record<string, string[]>>("deck-words") ?? {})) {
    const place = document.getElementById(`progress-${id}`);
    if (place) render(<ProgressBar words={words} progress={progress} />, place);
  }
}
showDeckProgress();
// The browser can restore this page from memory after a study session, so read the progress again.
addEventListener("pageshow", (event) => event.persisted && showDeckProgress());
