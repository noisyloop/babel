import { PUNCTUATION, SUFFIXES, VOCABULARY } from "./wordlist.ts";

export type ModeId = "classic" | "full" | "words";

/** Result of turning user text into a mode's symbols. */
export interface Tokenized {
  tokens: number[];
  /** Pieces of the input this mode has no symbol for (they were left out). */
  unknown: string[];
}

/**
 * A "mode" is one library: an alphabet of symbols and a page length.
 * Every possible page is every possible sequence of `pageLength` symbols.
 */
export interface Mode {
  readonly id: ModeId;
  readonly name: string;
  readonly description: string;
  readonly symbols: readonly string[];
  readonly pageLength: number;
  /** Symbol used to pad an "exact" page (a space, or the empty word). */
  readonly blank: number;
  /** Whether symbols are words (joined with spaces) or characters. */
  readonly kind: "chars" | "words";
  tokenize(text: string): Tokenized;
  render(tokens: readonly number[]): string;
  /**
   * Renders a page split into [before, marked, after], where `marked` is the
   * text of symbols start..start+length (for highlighting a search result).
   */
  renderMarked(tokens: readonly number[], start: number, length: number): [string, string, string];
}

function charMode(
  id: ModeId,
  name: string,
  description: string,
  symbols: string[],
  pageLength: number,
  normalize: (text: string) => string,
): Mode {
  if (new Set(symbols).size !== symbols.length) throw new Error(`duplicate symbol in ${id}`);
  const lookup = new Map(symbols.map((s, i) => [s, i]));
  return {
    id,
    name,
    description,
    symbols,
    pageLength,
    blank: lookup.get(" ")!,
    kind: "chars",
    tokenize(text) {
      const tokens: number[] = [];
      const unknown = new Set<string>();
      for (const ch of normalize(text)) {
        const t = lookup.get(ch);
        if (t === undefined) unknown.add(ch);
        else tokens.push(t);
      }
      return { tokens, unknown: [...unknown] };
    },
    render: (tokens) => tokens.map((t) => symbols[t]).join(""),
    renderMarked(tokens, start, length) {
      const r = (part: readonly number[]) => part.map((t) => symbols[t]).join("");
      return [r(tokens.slice(0, start)), r(tokens.slice(start, start + length)), r(tokens.slice(start + length))];
    },
  };
}

// ---------------------------------------------------------------- classic

const CLASSIC_SYMBOLS = "abcdefghijklmnopqrstuvwxyz ,.".split("");

/** The original Borges / libraryofbabel.info alphabet: 29 symbols, 3200 per page. */
export const classic: Mode = charMode(
  "classic",
  "Classic",
  "Lowercase letters, space, comma and period. 3,200 characters a page, like the original.",
  CLASSIC_SYMBOLS,
  3200,
  (text) => text.toLowerCase().replace(/\s+/g, " "),
);

// ---------------------------------------------------------------- full

function range(from: number, to: number): string[] {
  const out: string[] = [];
  for (let c = from; c <= to; c++) out.push(String.fromCodePoint(c));
  return out;
}

const FULL_SYMBOLS: string[] = [
  ...range(0x20, 0x7e), // printable ASCII: letters, digits, punctuation, space
  "\n",
  ..."áàâäãåæçéèêëíìîïñóòôöõøœúùûüýÿß",
  ..."ÁÀÂÄÃÅÆÇÉÈÊËÍÌÎÏÑÓÒÔÖÕØŒÚÙÛÜÝ",
  ..."¡¿€£¥©°±×÷“”‘’…–—•",
  ..."αβγδεζηθικλμνξοπρσςτυφχψω",
  ..."ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ",
  ..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
  ..."АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",
  // Single-code-point emoji only, so each one is exactly one symbol.
  ..."😀😂😍😢😡😱🤔😴👍👎👋🙏👀💪❤💔🔥⭐🌙☀🌈⚡❄🌊🌹🌵🍀🍎🍕☕🎉🎵📚✏💡🔑⌛🚀🐱🐶🦋🐍👻💀👑💎🎲🗝🕯",
];

/**
 * Capitals, numbers, all keyboard punctuation, line breaks, accented letters,
 * Greek, Cyrillic and a set of emoji.
 */
export const full: Mode = charMode(
  "full",
  "Full",
  "Capitals, numbers, punctuation, line breaks, accents, Greek, Cyrillic and emoji. 3,200 characters a page.",
  FULL_SYMBOLS,
  3200,
  (text) =>
    text
      .normalize("NFC")
      .replace(/\r\n?/g, "\n")
      .replace(/\t/g, " ")
      // Emoji presentation selectors and joiners carry no meaning on their own here.
      .replace(/[︎️‍]/g, ""),
);

// ---------------------------------------------------------------- words

/** Index 0 is the empty word, used to pad pages; it renders as nothing. */
const WORD_SYMBOLS: string[] = ["", ...VOCABULARY];
const WORD_LOOKUP = new Map(WORD_SYMBOLS.map((w, i) => [w, i]));
const PUNCT = new Set<string>(PUNCTUATION);
const SUFFIX_SET = new Set<string>(SUFFIXES);
const SENTENCE_END = new Set([".", "!", "?"]);
const VOWEL = /[aeiou]/;

function capitalize(w: string): string {
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/** Short words like "run", "stop", "big": one vowel between consonants, so they double. */
function doublesFinal(base: string): boolean {
  return /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(base);
}

/** Joins a word and an ending with everyday English spelling rules. */
export function inflect(base: string, suffix: string): string {
  const end = suffix.slice(1); // drop the "+"
  if (!/^[a-z]+$/.test(base)) return base + end;
  const last = base.charAt(base.length - 1);
  const beforeLast = base.charAt(base.length - 2);
  if (last === "y" && beforeLast && !VOWEL.test(beforeLast) && end !== "ing") {
    // carry -> carries, carried, carrier; happy -> happily
    if (end === "s" || end === "es") return base.slice(0, -1) + "ies";
    return base.slice(0, -1) + "i" + end;
  }
  if (last === "e" && VOWEL.test(end.charAt(0)) && beforeLast && !VOWEL.test(beforeLast)) {
    // make -> making, maker; wide -> wider, widest
    return base.slice(0, -1) + end;
  }
  if (VOWEL.test(end.charAt(0)) && end !== "es" && doublesFinal(base)) {
    // run -> running, big -> bigger, stop -> stopped
    return base + last + end;
  }
  return base + end;
}

/** Finds a vocabulary word plus ending that spells `word` exactly. */
function splitInflection(word: string): [number, number] | null {
  for (const suffix of SUFFIXES) {
    const end = suffix.slice(1);
    if (!word.endsWith(end) || word.length <= end.length + 1) continue;
    const stem = word.slice(0, -end.length);
    const candidates = [stem, stem + "e", stem.slice(0, -1), stem.replace(/i$/, "y"), word.replace(/ies$/, "y")];
    for (const base of candidates) {
      const b = WORD_LOOKUP.get(base);
      if (b && !PUNCT.has(base) && !SUFFIX_SET.has(base) && inflect(base, suffix) === word) {
        return [b, WORD_LOOKUP.get(suffix)!];
      }
    }
  }
  return null;
}

export const words: Mode = {
  id: "words",
  name: "Words",
  description: `Every possible sequence of ${(VOCABULARY.length - PUNCTUATION.length - SUFFIXES.length).toLocaleString("en-US")} common English words, endings like -ing and -ed, and punctuation. 500 words a page.`,
  symbols: WORD_SYMBOLS,
  pageLength: 500,
  blank: 0,
  kind: "words",
  tokenize(text) {
    const tokens: number[] = [];
    const unknown = new Set<string>();
    const pieces =
      text
        .toLowerCase()
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\s+-{1,2}\s+|\u2013/g, " \u2014 ")
        .match(/[a-z]+(?:'[a-z]+)*|[.,!?;:\u2014]/g) ?? [];
    for (const p of pieces) {
      const t = WORD_LOOKUP.get(p);
      if (t !== undefined && t !== 0 && !SUFFIX_SET.has(p)) {
        tokens.push(t);
        continue;
      }
      const split = splitInflection(p);
      if (split) tokens.push(...split);
      else unknown.add(p);
    }
    return { tokens, unknown: [...unknown] };
  },
  render(tokens) {
    return renderWords(tokens, -1, -1).text;
  },
  renderMarked(tokens, start, length) {
    const { text, from, to } = renderWords(tokens, start, start + length);
    return [text.slice(0, from), text.slice(from, to), text.slice(to)];
  },
};

/** Renders words-mode tokens, also reporting where tokens markStart..markEnd landed in the text. */
function renderWords(tokens: readonly number[], markStart: number, markEnd: number): { text: string; from: number; to: number } {
  let out = "";
  let lastWord = ""; // the last plain word written, for attaching endings
  let startOfSentence = true;
  let from = -1;
  let to = -1;
  tokens.forEach((t, i) => {
    if (i === markEnd) to = out.length;
    const w = WORD_SYMBOLS[t];
    if (w === "") return;
    if (PUNCT.has(w)) {
      if (i === markStart) from = out.length + (w === "\u2014" ? 1 : 0);
      out += w === "\u2014" ? " \u2014" : w;
      if (SENTENCE_END.has(w)) startOfSentence = true;
      lastWord = "";
      return;
    }
    if (SUFFIX_SET.has(w)) {
      if (lastWord) {
        // Re-spell the previous word with its ending (keeping its capital).
        const wordStart = out.length - lastWord.length;
        if (i === markStart) from = wordStart;
        const inflected = inflect(lastWord, w);
        const cap = out.charAt(wordStart) !== lastWord.charAt(0);
        out = out.slice(0, wordStart) + (cap ? capitalize(inflected) : inflected);
        lastWord = inflected;
      } else {
        out += out ? " " : "";
        if (i === markStart) from = out.length;
        out += "-" + w.slice(1);
      }
      return;
    }
    let word = w === "i" || w.startsWith("i'") ? capitalize(w) : w;
    if (startOfSentence) word = capitalize(word);
    startOfSentence = false;
    out += out ? " " : "";
    if (i === markStart) from = out.length;
    out += word;
    lastWord = w;
  });
  if (from < 0) from = out.length;
  if (to < 0 || to < from) to = out.length;
  return { text: out, from, to };
}

export const MODES: Record<ModeId, Mode> = { classic, full, words };

export function isModeId(x: string): x is ModeId {
  return Object.prototype.hasOwnProperty.call(MODES, x);
}
