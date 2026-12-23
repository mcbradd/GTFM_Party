import assert from "node:assert/strict";
import { test } from "node:test";
import { frameSample } from "../../../src/games/edition/diagnostics.ts";

test("H16 reports only measured RAF intervals, including slow frames", () => {
  const record = frameSample();
  assert.equal(record(400), undefined);
  assert.equal(record(410), undefined);
  assert.equal(record(910), "255.0 ms avg · 2 intervals");
  assert.equal(record(920), undefined);
  assert.equal(record(1410), "250.0 ms avg · 2 intervals");
});
