import { test } from "node:test";
import assert from "node:assert/strict";
import { CALLS, LINES, nextFree, points } from "../src/lib/exchange.ts";
import { toneOf, wave } from "../src/lib/tone.ts";

test("a busy line passes the call to the next free one, going round", () => {
  assert.equal(nextFree(0, [false, false]), 0);
  assert.equal(nextFree(1, [false, true, true]), 0);
  assert.equal(nextFree(0, [true, true]), null);
});
test("every call suits a real line, and never the catch-all", () => {
  for (const [, want] of CALLS) assert.ok(want > 0 && want < LINES.length);
});
test("the right line beats Aether, which beats the wrong line", () => {
  assert.deepEqual([points(2, 2), points(0, 2), points(3, 2)], [2, 1, 0]);
});
test("the same words draw the same pattern, and no pattern is flat", () => {
  assert.deepEqual(toneOf(" Astra "), toneOf("astra"));
  for (let i = 0; i < 300; i++) { const [n, m] = toneOf(`word ${i}`); assert.notEqual(n, m); }
  assert.ok(Math.abs(wave(0.1, 0.4, 2, 5)) > 0);
  assert.ok(new Set(Array.from({ length: 300 }, (_, i) => toneOf(`word ${i}`).join())).size > 250);
});
