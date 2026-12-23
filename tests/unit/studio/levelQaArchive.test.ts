import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Script } from "node:vm";
import { gunzipSync } from "node:zlib";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const inherited = `    let level;
    while (!(level = available()[j])) await sleep(5000);`;
const explicit = `    let level = available()[j];
    while (!level) {
      await sleep(5000);
      level = available()[j];
    }`;

// Reconstruct the exact runnable source at its original relative path for
// replay in a disposable checkout of the journal's matching historical tree.
export function archivedRunner(name: "launch" | "rising", source: string) {
  const folder = name === "launch" ? "loop-02" : "loop-03";
  const journal = gunzipSync(
    readFileSync(`docs/level-design/${folder}/${name}.jsonl.gz`),
  ).toString();
  const start = JSON.parse(journal.split("\n", 1)[0]);
  const original = source
    .replace(
      'instrument.mjs";\n\n// Initialize the study host before the observation hooks.\n\nimport',
      'instrument.mjs";\nimport',
    )
    .replace(
      'flight.mjs";\n\n// Load the contact check after the flight observer.\n\nimport',
      'flight.mjs";\nimport',
    )
    .replace(explicit, inherited);
  assert.equal(sha(original), start.runner);
  return original;
}

test("P05c archived runner bytes match the launch and rising journals", () => {
  for (const name of ["launch", "rising"] as const) {
    const source = readFileSync(`scripts/level-analysis-${name}.mjs`, "utf8");
    archivedRunner(name, source);
    assert.throws(() => archivedRunner(name, `${source} `));
  }
});

test("P05c replay reads and delays match on ready, missing and consecutive profiles", async () => {
  const current = readFileSync("scripts/level-analysis-rising.mjs", "utf8");
  const original = archivedRunner("rising", current);
  const run = async (text: string) => {
    const body = text.slice(
      text.indexOf("    let level"),
      text.indexOf("    const { profile, recipe, priorRecipe } = level;"),
    );
    const select = new Script(
      `(async (available,sleep,j)=>{${body}\nreturn level;})`,
    ).runInNewContext();
    const records = [{ profile: 1 }, { profile: 2 }, { profile: 3 }];
    const trace: number[] = [];
    const sizes = [1, 1, 1, 2, 3];
    function available() {
      const size = sizes.shift();
      assert.ok(size);
      trace.push(size);
      return records.slice(0, size);
    }
    for (const [j, record] of records.entries())
      assert.equal(await select(available, (ms: number) => trace.push(ms), j), record);
    return trace;
  };
  assert.deepEqual(await run(original), [1, 1, 5000, 1, 5000, 2, 3]);
  const expected = await run(original);
  assert.deepEqual(await run(current), expected);
  assert.notDeepEqual(await run(current.replace("await sleep(5000);", "")), expected);
  await assert.rejects(run(current.replace("available()[j]", "available()[0]")));
  assert.ok(current.includes(explicit));
});

test("P05c recover both raw QA input files at their original digests", () => {
  const inputs = JSON.parse(readFileSync("scripts/level-qa/inputs.json", "utf8"));
  assert.equal(
    sha(JSON.stringify(inputs)),
    "4f5a13ede3ce8c57feb8cee70d1bba4e5ff23513d7a925ed24d466a71eeeafac",
  );
  const openings = readFileSync("scripts/level-qa3/openings.json", "utf8");
  assert.equal(
    sha(openings.trimEnd()),
    "966c0e4d8c35bd3957a486a96f833cfa2dff279d291c84fa6c7253116b12b824",
  );
});
