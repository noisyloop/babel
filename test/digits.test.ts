import assert from "node:assert/strict";
import { test } from "node:test";
import { digitCount, fromDigits, toDigits } from "../src/core/digits.ts";

function randomDigits(base: number, length: number): number[] {
  return Array.from({ length }, () => Math.floor(Math.random() * base));
}

test("toDigits undoes fromDigits for many bases and lengths", () => {
  for (const base of [2, 3, 10, 29, 62, 279, 2216, 65536]) {
    for (const length of [1, 2, 7, 50, 333]) {
      const digits = randomDigits(base, length);
      assert.deepEqual(toDigits(fromDigits(digits, base), base, length), digits, `base ${base}, length ${length}`);
    }
  }
});

test("fromDigits reads the most significant digit first", () => {
  assert.equal(fromDigits([1, 2, 3], 10), 123n);
  assert.deepEqual(toDigits(123n, 10, 5), [0, 0, 1, 2, 3]);
});

test("toDigits refuses values that don't fit", () => {
  assert.throws(() => toDigits(1000n, 10, 3), RangeError);
  assert.throws(() => toDigits(-1n, 10, 3), RangeError);
});

test("digitCount finds the smallest digit count", () => {
  assert.equal(digitCount(1000n, 10), 3);
  assert.equal(digitCount(1001n, 10), 4);
  assert.equal(digitCount(29n ** 3200n, 29), 3200);
});
