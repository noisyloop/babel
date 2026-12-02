import { fromDigits, toDigits } from "./digits.ts";
import { MODES, type Mode, type ModeId } from "./modes.ts";
import { createPermutation, type Permutation } from "./permutation.ts";

/**
 * Changing this moves every page in every mode to a new address, which
 * breaks all previously shared links. Only bump it on purpose.
 */
export const LIBRARY_VERSION = "v1";

/** The library's architecture, as in Borges' story. */
export const WALLS = 4;
export const SHELVES = 5;
export const VOLUMES = 32;
export const PAGES = 410;
const PAGES_PER_HEXAGON = BigInt(WALLS * SHELVES * VOLUMES * PAGES);

/** Where a page lives. wall/shelf/volume/page are 1-based, as shown to people. */
export interface Location {
  hexagon: string;
  wall: number;
  shelf: number;
  volume: number;
  page: number;
}

/** Hexagon names are written in base 62 (0-9, a-z, A-Z). */
const HEX_CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const HEX_LOOKUP = new Map([...HEX_CHARS].map((c, i) => [c, i]));

function hexToString(n: bigint): string {
  if (n === 0n) return "0";
  // Over-allocate digits, then trim leading zeros.
  const digits = toDigits(n, 62, Math.ceil(n.toString(2).length / 5.9) + 1);
  let i = 0;
  while (i < digits.length - 1 && digits[i] === 0) i++;
  let s = "";
  for (; i < digits.length; i++) s += HEX_CHARS[digits[i]];
  return s;
}

function hexFromString(s: string): bigint {
  if (!s) throw new LibraryError("The hexagon name is empty.");
  const digits: number[] = [];
  for (const c of s) {
    const d = HEX_LOOKUP.get(c);
    if (d === undefined) throw new LibraryError(`"${c}" can't appear in a hexagon name (use 0-9, a-z, A-Z).`);
    digits.push(d);
  }
  return fromDigits(digits, 62);
}

/** An error worth showing to a person as-is. */
export class LibraryError extends Error {}

export class Library {
  readonly mode: Mode;
  /** Total number of pages in this library. */
  readonly size: bigint;
  private readonly perm: Permutation;

  constructor(mode: Mode) {
    this.mode = mode;
    this.perm = createPermutation(mode.symbols.length, mode.pageLength, `noisyloop/babel|${LIBRARY_VERSION}|${mode.id}`);
    this.size = this.perm.modulus;
  }

  /** Page index -> the page's symbols. */
  page(index: bigint): number[] {
    return this.perm.inverse(index);
  }

  /** A page's symbols -> its index. Pages shorter than a full page are padded with blanks. */
  indexOf(tokens: readonly number[]): bigint {
    if (tokens.length > this.mode.pageLength) {
      throw new LibraryError(`That's longer than a page (${this.mode.pageLength.toLocaleString("en-US")} symbols).`);
    }
    const full = tokens.length === this.mode.pageLength ? tokens : [...tokens, ...new Array(this.mode.pageLength - tokens.length).fill(this.mode.blank)];
    return this.perm.forward(full);
  }

  locate(index: bigint): Location {
    if (index < 0n || index >= this.size) throw new LibraryError("That page is outside the library.");
    let rest = index;
    const take = (n: number): number => {
      const v = Number(rest % BigInt(n));
      rest /= BigInt(n);
      return v;
    };
    const page = take(PAGES);
    const volume = take(VOLUMES);
    const shelf = take(SHELVES);
    const wall = take(WALLS);
    return { hexagon: hexToString(rest), wall: wall + 1, shelf: shelf + 1, volume: volume + 1, page: page + 1 };
  }

  private maxHexLength = 0;

  /** Length of the longest hexagon name. Anything longer can't be a real address. */
  get hexagonNameLength(): number {
    if (!this.maxHexLength) this.maxHexLength = hexToString((this.size - 1n) / PAGES_PER_HEXAGON).length;
    return this.maxHexLength;
  }

  indexAt(loc: Location): bigint {
    const check = (name: string, v: number, max: number) => {
      if (!Number.isInteger(v) || v < 1 || v > max) throw new LibraryError(`${name} must be between 1 and ${max}.`);
    };
    check("Wall", loc.wall, WALLS);
    check("Shelf", loc.shelf, SHELVES);
    check("Volume", loc.volume, VOLUMES);
    check("Page", loc.page, PAGES);
    // Check the length first: converting a huge (e.g. maliciously long) name is slow
    // enough to freeze the page, and it couldn't be a real address anyway.
    if (loc.hexagon.length > this.hexagonNameLength) throw new LibraryError("That hexagon is past the end of the library.");
    const hex = hexFromString(loc.hexagon);
    const index =
      ((((hex * BigInt(WALLS) + BigInt(loc.wall - 1)) * BigInt(SHELVES) + BigInt(loc.shelf - 1)) * BigInt(VOLUMES) +
        BigInt(loc.volume - 1)) *
        BigInt(PAGES)) +
      BigInt(loc.page - 1);
    if (index >= this.size) throw new LibraryError("That hexagon is past the end of the library.");
    return index;
  }

  /** How many hexagons the library has, as a power of ten (for display). */
  get hexagonCountDigits(): number {
    return (this.size / PAGES_PER_HEXAGON).toString().length;
  }

  /** A uniformly random page index. */
  randomIndex(): bigint {
    const { base, length } = this.perm;
    const digits = new Array<number>(length);
    const bytes = new Uint32Array(length);
    globalThis.crypto.getRandomValues(bytes);
    // base <= 2^16, so the bias of `% base` on a 32-bit value is negligible.
    for (let i = 0; i < length; i++) digits[i] = bytes[i] % base;
    return fromDigits(digits, base);
  }
}

const cache = new Map<ModeId, Library>();

/** Libraries are expensive to set up (big-number math), so each is built once. */
export function getLibrary(id: ModeId): Library {
  let lib = cache.get(id);
  if (!lib) {
    lib = new Library(MODES[id]);
    cache.set(id, lib);
  }
  return lib;
}
