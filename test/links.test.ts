import assert from "node:assert/strict";
import { test } from "node:test";
import { formatRoute, parseRoute, type Route } from "../src/core/links.ts";

test("routes survive a trip through the URL", () => {
  const routes: Route[] = [
    { kind: "home" },
    { kind: "page", mode: "classic", location: { hexagon: "aZ09", wall: 2, shelf: 5, volume: 32, page: 410 } },
    { kind: "page", mode: "words", location: { hexagon: "x", wall: 1, shelf: 1, volume: 1, page: 1 }, highlight: { start: 12, length: 40 } },
    { kind: "search", mode: "full", fill: "readable", seed: "k3j9", text: "Hello / world? #1 & more 🔥\nnext line" },
  ];
  for (const r of routes) assert.deepEqual(parseRoute(formatRoute(r)), r);
});

test("junk hashes are rejected, not crashed on", () => {
  for (const h of ["#/nope", "#/classic/abc", "#/classic/a/1/2/x/4", "#/s/classic/weird/seed/text", "#/s/classic/random/%E0%A4%A/x"]) {
    assert.equal(parseRoute(h), null, h);
  }
  assert.deepEqual(parseRoute(""), { kind: "home" });
  assert.deepEqual(parseRoute("#/"), { kind: "home" });
});
