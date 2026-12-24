/** Shows the phonetic text and a button that plays the word. src/client/audio.ts handles the click. */
export function Pronunciation({ word, pronunciation }: { word: string; pronunciation: string }) {
  return (
    <p class="flex items-center gap-2 text-lg text-soft">
      <span lang="en-fonipa">/{pronunciation}/</span>
      <button
        type="button"
        data-audio={`/audio/${word}.mp3`}
        aria-label={`Listen to ${word}`}
        class="flex size-11 items-center justify-center rounded-full text-accent hover:bg-line"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
          <path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />
        </svg>
      </button>
    </p>
  );
}
