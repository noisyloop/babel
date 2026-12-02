import { fromDigits, toDigits } from "./digits.ts";
import { createRng } from "./prng.ts";

/**
 * A reversible shuffle of every number in [0, base^length).
 *
 * It alternates two steps that are each easy to undo:
 *   1. affine:  x -> (a*x + b) mod M   (a shares no factor with M, so it has an inverse)
 *   2. reverse: write x as `length` digits and read them backwards
 *
 * The affine step spreads a change toward the HIGH digits (carries move up);
 * reversing then turns high digits into low ones, so the next affine step
 * spreads it across everything. A few rounds make neighbouring pages land at
 * unrelated addresses, and vice versa.
 */
export interface Permutation {
  readonly base: number;
  readonly length: number;
  readonly modulus: bigint;
  /** Page digits -> index. */
  forward(digits: ArrayLike<number>): bigint;
  /** Index -> page digits. */
  inverse(index: bigint): number[];
}

interface Round {
  a: bigint;
  aInv: bigint;
  b: bigint;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

function modInverse(a: bigint, m: bigint): bigint {
  let [oldR, r] = [a % m, m];
  let [oldS, s] = [1n, 0n];
  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1n) throw new Error("no modular inverse");
  return ((oldS % m) + m) % m;
}

const mod = (x: bigint, m: bigint): bigint => ((x % m) + m) % m;

export function createPermutation(base: number, length: number, seed: string, rounds = 3): Permutation {
  if (!Number.isInteger(base) || base < 2) throw new RangeError("base must be an integer >= 2");
  if (!Number.isInteger(length) || length < 1) throw new RangeError("length must be a positive integer");
  const modulus = BigInt(base) ** BigInt(length);
  const rng = createRng(`${seed}|${base}|${length}`);
  const randomBelowM = (): bigint => {
    const d = new Array<number>(length);
    for (let i = 0; i < length; i++) d[i] = rng.int(base);
    return fromDigits(d, base);
  };

  const steps: Round[] = [];
  for (let i = 0; i < rounds; i++) {
    let a = randomBelowM();
    // a must be coprime to base^length, i.e. coprime to base. Also avoid a = 1.
    while (gcd(Number(a % BigInt(base)), base) !== 1 || a <= 1n) a = mod(a + 1n, modulus);
    steps.push({ a, aInv: modInverse(a, modulus), b: randomBelowM() });
  }

  const reverse = (x: bigint): bigint => fromDigits(toDigits(x, base, length).reverse(), base);

  return {
    base,
    length,
    modulus,
    forward(digits) {
      if (digits.length !== length) throw new RangeError(`expected ${length} digits`);
      let x = fromDigits(digits, base);
      steps.forEach((r, i) => {
        if (i > 0) x = reverse(x);
        x = mod(r.a * x + r.b, modulus);
      });
      return x;
    },
    inverse(index) {
      if (index < 0n || index >= modulus) throw new RangeError("index out of range");
      let x = index;
      for (let i = steps.length - 1; i >= 0; i--) {
        const r = steps[i];
        x = mod((x - r.b) * r.aInv, modulus);
        if (i > 0) x = reverse(x);
      }
      return toDigits(x, base, length);
    },
  };
}
