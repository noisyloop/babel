/**
 * Conversions between BigInt and fixed-length arrays of base-N digits.
 *
 * digits[0] is the MOST significant digit. Work is done in chunks of several
 * digits at a time so most arithmetic happens on plain Numbers and only one
 * BigInt operation is needed per chunk.
 */

const chunkCache = new Map<number, { size: number; big: bigint; small: number }>();

function chunkFor(base: number): { size: number; big: bigint; small: number } {
  let c = chunkCache.get(base);
  if (!c) {
    // Largest k with base^k <= 2^40, so chunk * base + digit stays exact in a double.
    let size = 1;
    let small = base;
    while (small * base <= 2 ** 40) {
      small *= base;
      size++;
    }
    c = { size, big: BigInt(small), small };
    chunkCache.set(base, c);
  }
  return c;
}

/** Interprets `digits` (most significant first) as a base-`base` number. */
export function fromDigits(digits: ArrayLike<number>, base: number): bigint {
  const { size } = chunkFor(base);
  let x = 0n;
  const n = digits.length;
  // The first chunk absorbs the remainder so the rest are full-size.
  let i = 0;
  const first = n % size || size;
  while (i < n) {
    const len = i === 0 ? Math.min(first, n) : size;
    let chunk = 0;
    for (let j = 0; j < len; j++) chunk = chunk * base + digits[i + j];
    x = x * BigInt(base ** len) + BigInt(chunk);
    i += len;
  }
  return x;
}

/** Writes `x` as exactly `length` base-`base` digits (most significant first). */
export function toDigits(x: bigint, base: number, length: number): number[] {
  if (x < 0n) throw new RangeError("negative value");
  const { size, big } = chunkFor(base);
  const out = new Array<number>(length).fill(0);
  let pos = length;
  while (pos > 0 && x > 0n) {
    let chunk = Number(x % big);
    x /= big;
    for (let j = 0; j < size && pos > 0; j++) {
      out[--pos] = chunk % base;
      chunk = Math.floor(chunk / base);
    }
    if (chunk > 0) throw new RangeError("value does not fit in the requested number of digits");
  }
  if (x > 0n) throw new RangeError("value does not fit in the requested number of digits");
  return out;
}

/** Number of base-`base` digits needed to write any value below `limit`. */
export function digitCount(limit: bigint, base: number): number {
  if (limit <= 1n) return 1;
  const b = BigInt(base);
  // Estimate from the bit length, then correct.
  let n = Math.max(1, Math.floor(((limit - 1n).toString(2).length - 1) / Math.log2(base)));
  let p = b ** BigInt(n);
  while (p < limit) {
    p *= b;
    n++;
  }
  while (n > 1 && p / b >= limit) {
    p /= b;
    n--;
  }
  return n;
}
