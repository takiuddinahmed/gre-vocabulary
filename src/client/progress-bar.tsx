import { summarize, type Progress } from "../study";

export function ProgressBar({ words, progress }: { words: string[]; progress: Progress }) {
  const { mastered, reviewing, learning, new: fresh, due } = summarize(words, progress, new Date());
  const parts = [
    { count: mastered, color: "bg-accent" },
    { count: reviewing, color: "bg-accent/60" },
    { count: learning, color: "bg-accent/30" },
  ];
  return (
    <div>
      <div aria-hidden="true" class="flex h-2 overflow-hidden rounded-full bg-line">
        {parts.map(({ count, color }) => <div class={color} style={{ width: `${(100 * count) / words.length}%` }} />)}
      </div>
      <p class="mt-1 text-sm text-soft">
        {fresh === words.length
          ? `${words.length} new words`
          : `${mastered} mastered, ${reviewing} reviewing, ${learning} learning, ${fresh} new`}
        {due > 0 && <strong class="text-accent">{` (${due} to review now)`}</strong>}
      </p>
    </div>
  );
}
