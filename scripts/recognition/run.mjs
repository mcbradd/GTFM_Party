import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { save, key, read } from "../item-resolution/tasks.mjs";
import { scope, group, designTable, compare } from "./check.mjs";
import {
  captureScene,
  contacts,
  folder,
  hash,
  load,
  packet,
} from "./evidence.mjs";
import { edit, evaluate } from "./judge.mjs";

const {
  values: { input, worker, codex, judge },
} = parseArgs({
  options: {
    input: { type: "string" },
    worker: { type: "string" },
    codex: { type: "boolean" },
    judge: { type: "string" },
  },
});
const repair = !!(worker || codex);
assert(
  !(worker && codex) && (!repair || input) && (!judge || repair),
  "Choose one editor and an exact --input for repair",
);
if (worker && judge)
  assert.notEqual(
    resolve(worker),
    resolve(judge),
    "Independent judge required",
  );
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const head = () => git("rev-parse", "HEAD");
const table = () =>
  designTable(readFileSync("src/games/edition/recognitionArt.ts", "utf8"));
const revision = head(),
  run = folder(join("report/recognition", randomUUID()));
const result = join(run, "result.json");
const state = { revision, status: "pending", input };
save(result, state);
console.log("Recognition evidence", resolve(run));
function scan(stage) {
  const dir = folder(join(run, stage));
  execFileSync(process.execPath, ["scripts/item-qa/run.mjs", "--fresh"], {
    stdio: "inherit",
    timeout: 1200000,
  });
  const data = load(dir, revision);
  state[stage] = {
    total: data.warnings.length,
    threshold: data.threshold,
    reportHash: data.reportHash,
    signature: data.signature,
  };
  save(result, state);
  return data;
}
function files() {
  assert.equal(head(), revision, "Changed HEAD");
  assert.equal(git("diff", "--cached", "--name-only"), "", "Index changed");
  assert.equal(
    git("ls-files", "--others", "--exclude-standard"),
    "",
    "Untracked changes",
  );
  assert.equal(
    git("diff", "--name-only", "--diff-filter=ADCTUXBR"),
    "",
    "Only modifications allowed",
  );
  return git("diff", "--name-only").split("\n").filter(Boolean);
}
function seal(dir) {
  return key(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name))
      .sort()
      .map((file) => [file, hash(file)]),
  );
}
async function main() {
  if (repair)
    assert.equal(
      git("status", "--porcelain"),
      "",
      "Use a dedicated clean worktree",
    );
  const base = scan("before"),
    before = join(run, "before");
  const selected = base.warnings.filter(
    (w) => input === undefined || base.rows[w.index].input === input,
  );
  if (input !== undefined)
    assert.equal(selected.length, 1, "Need exactly one matching raw warning");
  const target = base.rows[selected[0]?.index],
    designs = table();
  const allowed = repair
    ? group(base.rows, target, designs.table)
    : new Set(selected.map((w) => w.index));
  const path = packet(before, base, Array.from(allowed));
  if (!repair) return "inventory";
  state.ticket = selected[0].id;
  const original = new Map();
  for (const i of allowed)
    original.set(i, await captureScene(before, base.rows[i]));
  const locked = seal(before);
  assert.equal(
    git("status", "--porcelain"),
    "",
    "Checkout changed before edit",
  );
  edit(worker, path);
  assert.equal(locked, seal(before), "Baseline evidence changed");
  const edited = files();
  scope(edited, designs, table());
  const code = () => key(files().map((f) => [f, hash(f)]));
  const candidate = code();
  state.edited = edited;
  state.candidate = candidate;
  writeFileSync(
    join(run, "candidate.patch"),
    execFileSync("git", ["diff", "--binary"]),
  );
  const first = scan("after");
  const after = join(run, "after");
  packet(after, first, Array.from(allowed));
  const comparison = compare(base, first, target.id, allowed);
  state.comparison = comparison;
  const captured = new Map();
  for (const i of comparison.changed)
    captured.set(i, await captureScene(after, first.rows[i]));
  assert.equal(candidate, code(), "Candidate changed before repeat");
  const repeat = scan("repeat");
  compare(base, repeat, target.id, allowed);
  assert.equal(repeat.signature, first.signature, "Unstable fresh evidence");
  const records = read(path).records;
  const evidence = seal(after);
  state.judgments = [];
  for (const i of comparison.changed) {
    const a = base.rows[i],
      b = first.rows[i],
      baseline = original.get(i),
      current = captured.get(i);
    const intent = contacts(baseline, current, b);
    const { rival, otherAction } = records.find((r) => r.target.id === i);
    const review = evaluate(
      run,
      judge,
      a,
      b,
      baseline,
      current,
      intent,
      [rival, otherAction].filter(Boolean),
    );
    state.judgments.push({ input: a.input, intent, review });
  }
  assert.equal(candidate, code(), "Candidate changed");
  assert.equal(locked, seal(before), "Baseline evidence changed");
  assert.equal(evidence, seal(after), "Candidate evidence changed");
  assert.equal(hash(join(run, "repeat/report.json")), repeat.reportHash);
  return "verified";
}
try {
  state.status = await main();
  console.log(state);
} catch (error) {
  state.status = "open";
  state.error = error.message.slice(0, 800);
  console.error(state.error);
  process.exitCode = 1;
} finally {
  save(result, state);
}
