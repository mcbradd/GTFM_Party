import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const archive = "docs/level-design/terrain-01/terrain-demo-v1.mjs";
const runnable = "scripts/level-study/terrain-demo-v1.mjs";
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

function checkArchive(bytes: Buffer) {
  assert.equal(sha(bytes), "bf81bf55137c61a927d37e135147cb7e74addb7b57845c35b6a748c777ff059b");
}

test("the first Terrain 01 observer retains its original bytes including all 484 CRLFs", () => {
  const bytes = readFileSync(archive);
  checkArchive(bytes);
  const text = bytes.toString();
  assert.equal(text.split("\r\n").length - 1, 484);
  assert.throws(() => checkArchive(Buffer.from(text.replaceAll("\r\n", "\n"))));
  assert.throws(() => checkArchive(Buffer.from(text.replace("14400", "14401"))));
});

test("the runnable observer matches the formatted archive and resolves the original piers helper", async () => {
  const formatted = execFileSync(
    process.execPath,
    ["node_modules/@biomejs/biome/bin/biome", "format", `--stdin-file-path=${runnable}`],
    { input: readFileSync(archive), encoding: "utf8" },
  );
  const source = readFileSync(runnable, "utf8");
  assert.equal(source, formatted);
  await checkHelper(source);
  await assert.rejects(checkHelper(source.replace("./piers.mjs", "./missing-piers.mjs")));
});

async function checkHelper(source: string) {
  const sibling = source.match(/import \{ observePiers \} from "([^"]+)";/)?.[1];
  assert.equal(sibling, "./piers.mjs");
  const helper = new URL(sibling, new URL(`../../../${runnable}`, import.meta.url));
  assert.equal(
    sha(readFileSync(helper)),
    "3cb18361ca027024b75c8ce4a5932d50a1ab933e19c280cfbab8be0e9ff8c9e0",
  );
  assert.equal(typeof (await import(helper.href)).observePiers, "function");
}
