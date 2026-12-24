import { otherWords, parseSentence } from "./vocab";

type Props = { sentence: string; headword: string; meaningOf: (word: string) => string | undefined };

/** Shows a sentence, and below it the easy meaning of each other list word in the sentence. */
export function Example({ sentence, headword, meaningOf }: Props) {
  const others = otherWords(sentence, headword);
  return (
    <>
      <p class="font-word text-lg leading-relaxed">
        {parseSentence(sentence).map(({ text, word }) => {
          if (!word) return text;
          if (word === headword) return <strong>{text}</strong>;
          return <a href={`/word/${word}`} class="text-accent underline decoration-dotted underline-offset-4">{text}</a>;
        })}
      </p>
      {others.length > 0 && (
        <dl class="mt-2 space-y-1 text-sm">
          {others.map((word) => (
            <div>
              <dt class="inline font-semibold text-accent">{word}: </dt>
              <dd class="inline text-soft">{meaningOf(word)}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
