import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("K10a verifies source identity, rights, counts and asset exclusions", () => {
  const run = spawnSync(
    process.platform === "win32" ? "python" : "python3",
    ["-B", "tests/unit/studio/wordnet_checks.py"],
    { encoding: "utf8" },
  );
  assert.equal(run.status, 0, run.error?.message ?? run.stderr);
  assert.match(run.stderr, /Ran 4 tests/);
});
