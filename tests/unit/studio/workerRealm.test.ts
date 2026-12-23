import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

test("K01 the no-DOM compiler checks the production worker, including physics", () => {
  const list = execFileSync(
    process.execPath,
    [
      "node_modules/typescript/bin/tsc",
      "-p",
      "scripts/edition/run/worker/tsconfig.json",
      "--listFilesOnly",
    ],
    { encoding: "utf8" },
  )
    .replaceAll("\\", "/")
    .split(/\r?\n/);
  for (const entry of ["worker/realm.ts", "matter/worker.ts", "matter/solver.ts"]) {
    assert(
      list.some((path) => path.endsWith(`/${entry}`)),
      entry,
    );
  }
  assert(!list.some((path) => path.endsWith("/lib.dom.d.ts")));
});
