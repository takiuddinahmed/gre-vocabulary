let player: HTMLAudioElement | undefined;

/** Plays one word. A new word stops the word that is playing. */
function play(url: string) {
  player ??= new Audio();
  player.src = url;
  player.play().catch((error: DOMException) => {
    // A second click stops the first request. That is not a fault.
    if (error.name !== "AbortError") console.error(`The browser cannot play ${url}`, error);
  });
}

/** Handles every pronunciation button on the page, including the buttons that a script adds later. */
export function listenForAudioButtons() {
  document.addEventListener("click", (event) => {
    const button = event.target instanceof Element && event.target.closest<HTMLElement>("[data-audio]");
    if (button) play(button.dataset.audio!);
  });
}
