import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { controlMapDraw, legacyTerrain, observeTyping } from "../../scripts/race-sample/typing.ts";

test("Photo 1 records one draft after setting the typing mask before and after formatting", () => {
  const file = "src/games/edition/party.ts";
  const source = readFileSync(file, "utf8");
  const formatted = execFileSync(
    process.execPath,
    ["node_modules/@biomejs/biome/bin/biome", "format", `--stdin-file-path=${file}`],
    { input: source, encoding: "utf8" },
  );
  for (const code of [source, formatted]) {
    const observed = observeTyping(code);
    assert.equal(observed.split("scene.draws").length - code.split("scene.draws").length, 1);
    assert.match(
      observed,
      /masks\[s\.i\] = \[typingBit,\s*0,\s*0\];\s*\(scene\.draws \?\?= \[\]\)\.push\([\s\S]*?return true;/,
    );
  }
});

test("Photo 1 refuses missing, altered or ambiguous typing masks", () => {
  const compact = "          masks[s.i] = [typingBit,0,0];";
  const spaced = "          masks[s.i] = [typingBit, 0, 0];";
  for (const code of ["", compact.replace("0,0", "1,0"), `${compact}\n${spaced}`]) {
    assert.throws(() => observeTyping(code), /typing mask/);
  }
});

test("Photo 1 controls only the authority draw and preserves its typed parameter", () => {
  const source = readFileSync("src/games/edition/mapSeed.ts", "utf8");
  const signature = "function drawMapSeed(current?: number) {";
  const script = controlMapDraw(source);
  assert.equal(script.replace(" return globalThis.sampleProfile++;", ""), source);
  assert(script.includes(`${signature} return globalThis.sampleProfile++;`));
  for (const invalid of [
    "",
    source + source,
    source.replace(signature, "function drawMapSeed(stale) {"),
  ]) {
    assert.throws(() => controlMapDraw(invalid), /authority draw/);
  }
});

import {
  bank,
  currentCourseGeneration,
  gap,
  generateTerrain,
} from "../../src/games/edition/terrain.ts";

test("Photo 1 tracks current terrain and pins only the legacy diagnostic", () => {
  const source = readFileSync("src/games/edition/terrain.ts", "utf8");
  assert.equal(
    generateTerrain(294336, bank, gap, undefined, true).generation,
    currentCourseGeneration,
  );
  assert.match(
    legacyTerrain(source, currentCourseGeneration),
    /export const currentCourseGeneration = 10;/,
  );
  assert.throws(() => legacyTerrain(source + source, currentCourseGeneration));
});
