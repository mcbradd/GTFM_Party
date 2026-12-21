import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { startBrowser } from "../level-study/instrument.mjs";

const [out, source = "scripts/level-study/approach.mjs", label = "stock"] = process.argv.slice(2);
const { observeApproach } = await import(pathToFileURL(resolve(source)));
const ui = JSON.parse(readFileSync(resolve(out, "production.json")));
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const tree = execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim();
assert.equal(
  tree,
  execFileSync("git", ["rev-parse", `${ui.revision.sha}:src`], { encoding: "utf8" }).trim(),
);
assert.equal(ui.rounds.length, 6);
assert.deepEqual(ui.errors, []);
const browser = await startBrowser(4559, observeApproach);
try {
  const w = await browser.worker(ui.seconds);
  const stock = await w.match({ room: ui.roomSeed, stock: true });
  for (const [maker, row] of stock.entries()) {
    const expected = ui.rounds[maker];
    assert.equal(row.maker, maker);
    assert.equal(row.hash, expected.hash);
    assert.deepEqual(
      row.racers.map((p) => p.finish),
      expected.finishes,
    );
    assert.deepEqual(row.scores, expected.points);
    assert.deepEqual(row.totals, expected.totals);
  }
  const report = {
    tree,
    observer: sha(source),
    instrument: sha("scripts/level-study/instrument.mjs"),
    ui: sha(resolve(out, "production.json")),
    room: ui.roomSeed,
    seconds: ui.seconds,
    races: stock.length,
  };
  writeFileSync(resolve(out, `${label}-full.json`), JSON.stringify(stock));
  writeFileSync(resolve(out, `${label}.json`), JSON.stringify(report, null, 2));
  console.log("Stock parity", report);
} finally {
  await browser.close();
}
