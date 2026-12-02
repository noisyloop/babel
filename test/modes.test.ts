import assert from "node:assert/strict";
import { test } from "node:test";
import { classic, full, inflect, words } from "../src/core/modes.ts";

test("every mode has unique symbols", () => {
  for (const m of [classic, full, words]) {
    assert.equal(new Set(m.symbols).size, m.symbols.length, m.id);
    assert.ok(m.symbols.length <= 65536, `${m.id} must fit randomIndex's sampling`);
  }
});

test("classic lowercases and reports what it can't hold", () => {
  const { tokens, unknown } = classic.tokenize("Hello, World! 42");
  assert.equal(classic.render(tokens), "hello, world ");
  assert.deepEqual(unknown.sort(), ["!", "2", "4"]);
});

test("full keeps capitals, punctuation, line breaks and emoji", () => {
  const text = "Hello, World! 42\nÇa va? Привет 🔥🚀 (x+y)=z";
  const { tokens, unknown } = full.tokenize(text);
  assert.deepEqual(unknown, []);
  assert.equal(full.render(tokens), text);
  // A heart typed with an emoji variation selector still matches.
  assert.equal(full.render(full.tokenize("❤️").tokens), "❤");
});

test("words handles sentences, capitals, contractions and endings", () => {
  const text = "I'm looking for the library. She was running, he stopped; they carried the boxes quickly!";
  const { tokens, unknown } = words.tokenize(text);
  assert.deepEqual(unknown, []);
  assert.equal(words.render(tokens), text);
});

test("words reports words it doesn't know", () => {
  const { unknown } = words.tokenize("the xylophone zzzq");
  assert.deepEqual(unknown, ["xylophone", "zzzq"]);
});

test("inflect follows everyday spelling rules", () => {
  const cases: [string, string, string][] = [
    ["make", "+ing", "making"],
    ["run", "+ing", "running"],
    ["stop", "+ed", "stopped"],
    ["carry", "+s", "carries"],
    ["carry", "+ed", "carried"],
    ["happy", "+ly", "happily"],
    ["big", "+er", "bigger"],
    ["see", "+ing", "seeing"],
    ["play", "+ed", "played"],
    ["box", "+es", "boxes"],
    ["visit", "+ing", "visiting"],
  ];
  for (const [base, suffix, expected] of cases) assert.equal(inflect(base, suffix), expected);
});

test("renderMarked splits out exactly the marked symbols", () => {
  const c = classic.tokenize("abc def");
  assert.deepEqual(classic.renderMarked(c.tokens, 4, 3), ["abc ", "def", ""]);
  const w = words.tokenize("the cat was running quickly");
  assert.deepEqual(words.renderMarked(w.tokens, 2, 3), ["The cat ", "was running", " quickly"]);
});
