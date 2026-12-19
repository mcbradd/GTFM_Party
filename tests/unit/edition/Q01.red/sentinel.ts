import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { basename } from "node:path";
import test from "node:test";

const id = basename(import.meta.filename, ".test.ts");

test(id, () => {
  const ledger = process.env.Q01_SENTINEL_LEDGER;
  assert.ok(ledger, "Q01 child requires an isolated execution ledger");
  appendFileSync(ledger, `${id}\n`, "utf8");

  assert.ok(
    id !== "q01-nested-sentinel" || process.env.Q01_SENTINEL_FAILURE !== "1",
    "Q01 deliberate nested assertion failure",
  );
});
