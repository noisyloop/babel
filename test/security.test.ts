import assert from "node:assert/strict";
import { test } from "node:test";
import { getLibrary, LibraryError } from "../src/core/library.ts";
import { formatRoute, MAX_HEXAGON_LENGTH, MAX_TEXT_LENGTH, parseRoute } from "../src/core/links.ts";
import { MODES } from "../src/core/modes.ts";

test("an absurdly long hexagon is rejected instantly, not after minutes of math", () => {
  const lib = getLibrary("classic");
  const start = performance.now();
  assert.throws(() => lib.indexAt({ hexagon: "Z".repeat(1_000_000), wall: 1, shelf: 1, volume: 1, page: 1 }), LibraryError);
  assert.ok(performance.now() - start < 50);
});

test("the longest real hexagon names still work in every mode", () => {
  for (const id of ["classic", "full", "words"] as const) {
    const lib = getLibrary(id);
    const last = lib.locate(lib.size - 1n);
    assert.equal(last.hexagon.length, lib.hexagonNameLength);
    assert.ok(lib.hexagonNameLength <= MAX_HEXAGON_LENGTH, id);
    assert.equal(lib.indexAt(last), lib.size - 1n);
  }
});

test("links with oversized or malformed parts are refused", () => {
  const ok = { hexagon: "abc", wall: 1, shelf: 1, volume: 1, page: 1 };
  const bad = [
    `#/classic/${"a".repeat(MAX_HEXAGON_LENGTH + 1)}/1/1/1/1`,
    "#/classic/ab%20c/1/1/1/1",
    "#/classic/abc/1/1/1/1e3",
    "#/classic/abc/1/1/1/99999",
    `#/s/words/random/seed/${"a".repeat(MAX_TEXT_LENGTH + 1)}`,
    `#/s/words/random/${"s".repeat(65)}/hello`,
    "#/s/words/random/se%2Fed/hello",
    "#/s/words/random/%3Cscript%3E/hello",
  ];
  for (const h of bad) assert.equal(parseRoute(h), null, h.slice(0, 60));
  assert.deepEqual(parseRoute(formatRoute({ kind: "page", mode: "classic", location: ok })), { kind: "page", mode: "classic", location: ok });
});

test("oversized highlight values are ignored rather than trusted", () => {
  const r = parseRoute("#/classic/abc/1/1/1/1?h=99999999999999999999-5");
  assert.ok(r && r.kind === "page" && r.highlight === undefined);
});

test("markup in search text stays plain text", () => {
  const text = `<img src=x onerror="alert(1)"> </script><script>alert(2)</script>`;
  const { tokens } = MODES.full.tokenize(text);
  // Rendering returns the characters themselves; the UI only ever inserts them with textContent.
  assert.equal(MODES.full.render(tokens), text);
  const r = parseRoute(formatRoute({ kind: "search", mode: "full", fill: "exact", seed: "0", text }));
  assert.ok(r && r.kind === "search" && r.text === text);
});
