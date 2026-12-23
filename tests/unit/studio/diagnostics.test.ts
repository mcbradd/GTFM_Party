import assert from "node:assert/strict";
import { test } from "node:test";
import { courseDiagnostics, frameSample } from "../../../src/games/edition/diagnostics.ts";
import { bank, gap, generateTerrain } from "../../../src/games/edition/terrain.ts";

test("H16 reports only measured RAF intervals, including slow frames", () => {
  const record = frameSample();
  assert.equal(record(400), undefined);
  assert.equal(record(410), undefined);
  assert.equal(record(910), "255.0 ms avg · 2 intervals");
  assert.equal(record(920), undefined);
  assert.equal(record(1410), "250.0 ms avg · 2 intervals");
});

test("H16 follows the displayed generation, including zero, and withholds code-derived maps", () => {
  const replay = generateTerrain(0, bank, gap, undefined, true, 10);
  const active = courseDiagnostics({ mode: "Demo", terrain: replay, connection: 1 });
  assert.equal(active.Generation, "10");
  assert.equal(active.Profile, "0");
  assert.match(active.Geometry, /^v10-0-[a-f0-9]{8}$/);
  assert.equal(active.Connection, "1 open channel");
  for (const mode of ["Sandbox", "Lobby"] as const) {
    const withheld = courseDiagnostics({ mode, terrain: replay });
    assert.equal(withheld.Connection, "Unknown");
    assert.equal(withheld.Profile, "Unknown");
    assert.equal(withheld.Geometry, "Unknown");
  }
});
