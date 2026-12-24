const forms = [...document.querySelectorAll<HTMLFormElement>("form[data-correct]")];
const sentences = [...document.querySelectorAll<HTMLElement>("[data-sentence]")];
const selected = (form: HTMLFormElement) =>
  [...form.querySelectorAll<HTMLInputElement>("input:checked")].map(({ value }) => value);

const sentenceForm = forms.find((form) => form.dataset.format === "sentence");

/** Shows in the passage which sentence is selected. */
function markSentence() {
  const [id] = sentenceForm ? selected(sentenceForm) : [];
  for (const sentence of sentences) sentence.classList.toggle("selected-sentence", sentence.dataset.sentence === id);
}

for (const form of forms) {
  const status = form.querySelector<HTMLElement>("[role=status]")!;
  form.querySelector("button")!.hidden = false;

  form.addEventListener("change", () => {
    status.textContent = "";
    if (form === sentenceForm) markSentence();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const answer = selected(form);
    if (answer.length === 0) {
      status.textContent = "Select an answer first.";
    } else if (answer.join(" ") === form.dataset.correct) {
      status.textContent = "Correct.";
      form.querySelector("details")!.open = true;
    } else {
      status.textContent = form.dataset.format === "multiple"
        ? "Not correct. Select every correct choice and no other."
        : "Not correct. Read the passage again, or open the explanation.";
    }
  });
}

if (sentenceForm) {
  for (const sentence of sentences) {
    sentence.classList.add("cursor-pointer");
    sentence.addEventListener("click", () => {
      // A person who selects text to copy it does not answer the question.
      if (getSelection()?.toString()) return;
      const input = sentenceForm.querySelector<HTMLInputElement>(`input[value="${sentence.dataset.sentence}"]`)!;
      input.checked = true;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
}
