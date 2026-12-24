// Prints a Markdown report with the numbers of the reading data. "npm run report:reading" runs it.
import { passageLength } from "../src/reading";
import { readingDecks } from "../src/readings";

function count(values: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return new Map([...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
}

function table(name: string, values: string[]) {
  const rows = [...count(values)].map(([value, n]) => `| ${value} | ${n} | ${Math.round((100 * n) / values.length)}% |`);
  return `### ${name}\n\n| ${name} | Count | Share |\n| --- | --- | --- |\n${rows.join("\n")}\n`;
}

for (const { name, words, passages, references } of readingDecks) {
  const questions = passages.flatMap((passage) => passage.questions);
  const single = questions.filter(({ format }) => format === "single");
  // Count a word once for each passage, although a passage can use it two times.
  const uses = count(passages.flatMap(({ vocabulary }) => [...new Set(vocabulary.map(({ word }) => word))]));
  const covered = words.filter((word) => uses.has(word));
  const lengths = passages.map(passageLength);
  const longest = single.filter(({ options, correct }) => {
    const size = (id: string) => options.find((option) => option.id === id)!.text!.length;
    return options.every(({ id }) => id === correct[0] || size(id) < size(correct[0]));
  });

  console.log(`## ${name}\n`);
  console.log(`- Passages: ${passages.length}, with ${Math.min(...lengths)} to ${Math.max(...lengths)} words`);
  console.log(`- Questions: ${questions.length}`);
  console.log(`- Vocabulary coverage: ${covered.length} of ${words.length} words (${Math.round((100 * covered.length) / words.length)}%)`);
  console.log(`- The correct choice is the longest one in ${longest.length} of ${single.length} single-answer questions\n`);
  console.log("### Word frequency\n");
  for (const n of [...new Set(covered.map((word) => uses.get(word)!))].sort((a, b) => b - a)) {
    console.log(`- In ${n} ${n === 1 ? "passage" : "passages"}: ${covered.filter((word) => uses.get(word) === n).join(", ")}`);
  }
  console.log(`- From other decks: ${[...uses.keys()].filter((word) => !words.includes(word)).join(", ")}\n`);
  console.log(table("Topic", passages.map(({ topic }) => topic)));
  console.log(table("Passage length", lengths.map((n) => (n <= 150 ? "Short (90 to 150)" : n <= 200 ? "Medium (151 to 200)" : "Long (201 to 250)"))));
  console.log(table("Passage difficulty", passages.map(({ difficulty }) => difficulty)));
  console.log(table("Question difficulty", questions.map(({ difficulty }) => difficulty)));
  console.log(table("Question format", questions.map(({ format }) => format)));
  console.log(table("Correct answers in a multiple-answer question", questions.filter(({ format }) => format === "multiple").map(({ correct }) => String(correct.length))));
  console.log(table("Position of the correct single answer", single.map(({ correct }) => correct[0].toUpperCase())));
  console.log(table("Reasoning skill", questions.map(({ skill }) => skill)));
  console.log(`### Reference pages\n\n${references.map((url) => `- ${url}`).join("\n")}`);
}
