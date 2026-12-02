import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { getLibrary, LibraryError } from "../src/core/library.ts";
import { MODES, type ModeId } from "../src/core/modes.ts";

const IDS: ModeId[] = ["classic", "full", "words"];

for (const id of IDS) {
  test(`${id}: every page round-trips through its address`, () => {
    const lib = getLibrary(id);
    for (let i = 0; i < 5; i++) {
      const index = lib.randomIndex();
      const page = lib.page(index);
      assert.equal(page.length, lib.mode.pageLength);
      assert.equal(lib.indexOf(page), index);
      const loc = lib.locate(index);
      assert.equal(lib.indexAt(loc), index);
    }
  });

  test(`${id}: text you search for is on the page at its address`, () => {
    const lib = getLibrary(id);
    const { tokens } = lib.mode.tokenize("the quick brown fox jumped over the lazy dog");
    const page = lib.page(lib.indexOf(tokens));
    assert.deepEqual(page.slice(0, tokens.length), tokens);
    assert.ok(page.slice(tokens.length).every((t) => t === lib.mode.blank));
  });

  test(`${id}: the first and last pages exist`, () => {
    const lib = getLibrary(id);
    for (const index of [0n, lib.size - 1n]) {
      assert.equal(lib.indexAt(lib.locate(index)), index);
      assert.equal(lib.indexOf(lib.page(index)), index);
    }
  });
}

test("addresses are stable (changing them breaks every shared link)", () => {
  // If this fails on purpose, bump LIBRARY_VERSION and update these values.
  const expected: Record<ModeId, [string, number, number, number, number, number]> = {
    classic: ["83dd64a2e65eeeba", 2608, 1, 1, 13, 361],
    full: ["0a8dbd72c24088e1", 4512, 3, 5, 7, 24],
    words: ["ff7ffe28135d552c", 930, 1, 2, 26, 61],
  };
  for (const id of IDS) {
    const lib = getLibrary(id);
    const loc = lib.locate(lib.indexOf(MODES[id].tokenize("hello world").tokens));
    const hash = createHash("sha256").update(loc.hexagon).digest("hex").slice(0, 16);
    assert.deepEqual([hash, loc.hexagon.length, loc.wall, loc.shelf, loc.volume, loc.page], expected[id], id);
  }
});

test("bad addresses give readable errors", () => {
  const lib = getLibrary("classic");
  const ok = lib.locate(12345n);
  assert.throws(() => lib.indexAt({ ...ok, wall: 5 }), LibraryError);
  assert.throws(() => lib.indexAt({ ...ok, page: 0 }), LibraryError);
  assert.throws(() => lib.indexAt({ ...ok, hexagon: "abc!" }), LibraryError);
  assert.throws(() => lib.indexAt({ ...ok, hexagon: "" }), LibraryError);
  assert.throws(() => lib.indexAt({ ...ok, hexagon: "Z".repeat(3000) }), LibraryError);
  assert.throws(() => lib.locate(lib.size), LibraryError);
  assert.throws(() => lib.indexOf(new Array(3201).fill(0)), LibraryError);
});
