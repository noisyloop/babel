import assert from "node:assert/strict";
import { test } from "node:test";
import { fromDigits, toDigits } from "../src/core/digits.ts";
import { createPermutation } from "../src/core/permutation.ts";

test("a small permutation visits every index exactly once", () => {
  for (const [base, length] of [[3, 4], [10, 3], [6, 4], [29, 2]]) {
    const perm = createPermutation(base, length, "test");
    const seen = new Set<bigint>();
    const total = base ** length;
    for (let i = 0; i < total; i++) {
      const digits = toDigits(BigInt(i), base, length);
      const index = perm.forward(digits);
      assert.ok(index >= 0n && index < perm.modulus);
      assert.ok(!seen.has(index), `duplicate index for base ${base}, length ${length}`);
      seen.add(index);
      assert.deepEqual(perm.inverse(index), digits);
    }
    assert.equal(seen.size, total);
  }
});

test("pages that differ by one letter land far apart", () => {
  const base = 29;
  const length = 400;
  const perm = createPermutation(base, length, "diffusion");
  const a = new Array<number>(length).fill(0);
  const b = [...a];
  b[length - 1] = 1;
  const da = toDigits(perm.forward(a), base, length);
  const db = toDigits(perm.forward(b), base, length);
  const same = da.filter((d, i) => d === db[i]).length;
  // Unrelated addresses share about 1/29 of their digits by chance.
  assert.ok(same < length * 0.1, `${same} of ${length} digits matched`);

  // ...and neighbouring indexes give unrelated pages.
  const pa = perm.inverse(fromDigits(da, base));
  const pn = perm.inverse((fromDigits(da, base) + 1n) % perm.modulus);
  const shared = pa.filter((d, i) => d === pn[i]).length;
  assert.ok(shared < length * 0.1, `${shared} of ${length} symbols matched`);
});

test("the same seed always gives the same permutation", () => {
  const digits = [1, 2, 3, 4, 5, 6, 7, 8];
  const one = createPermutation(10, 8, "seed").forward(digits);
  const two = createPermutation(10, 8, "seed").forward(digits);
  const other = createPermutation(10, 8, "other").forward(digits);
  assert.equal(one, two);
  assert.notEqual(one, other);
});
