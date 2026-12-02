import { LibraryError } from "./library.ts";
import type { Mode } from "./modes.ts";
import { createRng, type Rng } from "./prng.ts";
import { PUNCTUATION, SUFFIXES, VOCABULARY } from "./wordlist.ts";

/**
 * How the rest of the page around a search is filled:
 *   exact    - nothing else: the text, then blanks (one specific page)
 *   random   - random symbols, like the original library
 *   readable - random real words and sentences, so the text hides in plain sight
 */
export type Fill = "exact" | "random" | "readable";
export const FILLS: readonly Fill[] = ["exact", "random", "readable"];

export interface Found {
  tokens: number[];
  /** Where the searched text sits on the page, in symbols. */
  start: number;
  length: number;
}

const NOT_WORDS = new Set<string>([...PUNCTUATION, ...SUFFIXES]);
const WORDS_ONLY = VOCABULARY.filter((w) => !NOT_WORDS.has(w));

/** Random words with sentence punctuation, as plain text. */
function babble(rng: Rng, minChars: number, capitals: boolean): string {
  let out = "";
  let sentence = 0;
  let target = 5 + rng.int(12);
  while (out.length < minChars) {
    let w = WORDS_ONLY[rng.int(WORDS_ONLY.length)];
    if (capitals && (sentence === 0 || w === "i" || w.startsWith("i'"))) w = w.charAt(0).toUpperCase() + w.slice(1);
    out += (out ? " " : "") + w;
    sentence++;
    if (sentence >= target) {
      out += rng.next() < 0.8 ? "." : rng.next() < 0.5 ? "?" : "!";
      sentence = 0;
      target = 5 + rng.int(12);
    } else if (rng.next() < 0.08) {
      out += ",";
    }
  }
  return out;
}

/** Readable filler in this mode's symbols, at least `count` long. Unknown symbols are dropped. */
function readableTokens(mode: Mode, rng: Rng, count: number): number[] {
  if (mode.kind === "words") {
    // Babble is built from the same vocabulary, so every piece tokenizes.
    const tokens: number[] = [];
    while (tokens.length < count) tokens.push(...mode.tokenize(babble(rng, 2000, false)).tokens);
    return tokens.slice(0, count);
  }
  const tokens: number[] = [];
  while (tokens.length < count) {
    tokens.push(...mode.tokenize(babble(rng, count * 1.2 + 20, mode.id !== "classic")).tokens);
  }
  return tokens.slice(0, count);
}

/**
 * Builds the page that holds `query` under the given fill. The same
 * (mode, query, fill, seed) always gives the same page, which is what lets
 * short links work.
 */
export function buildPage(mode: Mode, query: readonly number[], fill: Fill, seed: string): Found {
  const n = mode.pageLength;
  if (query.length === 0) throw new LibraryError("Type something to search for.");
  if (query.length > n) {
    throw new LibraryError(`That's longer than one page (${n.toLocaleString("en-US")} ${mode.kind === "words" ? "words" : "characters"}).`);
  }
  if (fill === "exact") {
    return { tokens: [...query, ...new Array<number>(n - query.length).fill(mode.blank)], start: 0, length: query.length };
  }

  const rng = createRng(`${seed}|${mode.id}|${fill}`);
  const room = n - query.length;

  if (fill === "random") {
    const start = rng.int(room + 1);
    const tokens = new Array<number>(n);
    for (let i = 0; i < n; i++) tokens[i] = rng.int(mode.symbols.length);
    tokens.splice(start, query.length, ...query);
    return { tokens, start, length: query.length };
  }

  // Readable: drop the query between two words of a stream of babble.
  const filler = readableTokens(mode, rng, room);
  let start = rng.int(room + 1);
  if (mode.kind === "chars" && room > 0) {
    // Slide to just after a space so the query doesn't split a word.
    const space = mode.blank;
    let i = start;
    while (i > 0 && filler[i - 1] !== space) i--;
    start = i;
  }
  // In character modes, add a space after the query so it doesn't run into the next word.
  const gap = mode.kind === "chars" ? [mode.blank] : [];
  const tokens = [...filler.slice(0, start), ...query, ...gap, ...filler.slice(start)];
  return { tokens: tokens.slice(0, n), start, length: query.length };
}
