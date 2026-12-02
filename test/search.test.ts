import assert from "node:assert/strict";
import { test } from "node:test";
import { LibraryError } from "../src/core/library.ts";
import { MODES, type ModeId } from "../src/core/modes.ts";
import { buildPage, FILLS } from "../src/core/search.ts";

const IDS: ModeId[] = ["classic", "full", "words"];

for (const id of IDS) {
  const mode = MODES[id];
  const query = mode.tokenize("the secret is under the third shelf").tokens;

  for (const fill of FILLS) {
    test(`${id}/${fill}: the page holds the query where it says`, () => {
      const found = buildPage(mode, query, fill, "seed1");
      assert.equal(found.tokens.length, mode.pageLength);
      assert.deepEqual(found.tokens.slice(found.start, found.start + found.length), query);
      assert.ok(found.tokens.every((t) => Number.isInteger(t) && t >= 0 && t < mode.symbols.length));
    });

    test(`${id}/${fill}: the same seed rebuilds the same page`, () => {
      assert.deepEqual(buildPage(mode, query, fill, "abc"), buildPage(mode, query, fill, "abc"));
    });
  }

  test(`${id}: different seeds hide the text in different places`, () => {
    const a = buildPage(mode, query, "random", "one");
    const b = buildPage(mode, query, "random", "two");
    assert.notDeepEqual(a.tokens, b.tokens);
  });

  test(`${id}: refuses empty and too-long queries`, () => {
    assert.throws(() => buildPage(mode, [], "readable", "x"), LibraryError);
    assert.throws(() => buildPage(mode, new Array(mode.pageLength + 1).fill(1), "random", "x"), LibraryError);
  });

  test(`${id}: a query exactly one page long fits`, () => {
    const q = new Array(mode.pageLength).fill(1);
    for (const fill of FILLS) assert.deepEqual(buildPage(mode, q, fill, "x").tokens, q);
  });
}

test("readable filler is made of real words", () => {
  const found = buildPage(MODES.classic, MODES.classic.tokenize("zzz").tokens, "readable", "s");
  const text = MODES.classic.render(found.tokens);
  const wordsOnPage = text.split(/[ ,.]+/).filter(Boolean);
  const real = wordsOnPage.filter((w) => w !== "zzz" && MODES.words.tokenize(w).unknown.length === 0);
  // Allow for the page cutting the last word short and dropped apostrophes.
  assert.ok(real.length / wordsOnPage.length > 0.9);
});
