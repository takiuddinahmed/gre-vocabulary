import type { Progress, WordProgress } from "../study";

const KEY = "gre-vocabulary:progress:v1";

/** Holds the progress in this browser. A later login can replace this file with one that uses the server. */
export function loadProgress(): Progress {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Progress;
  } catch {
    return {};
  }
}

/** Saves one word. It reads the stored data first, so that two open tabs do not erase each other's work. */
export function saveWord(word: string, value: WordProgress): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadProgress(), [word]: value }));
    return true;
  } catch {
    return false;
  }
}
