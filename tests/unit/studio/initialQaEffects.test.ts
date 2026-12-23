import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

// Execute only the archival report writers. Importing the CLIs starts real
// browser captures and requires a checkout of each historical game revision.
const source = (path: string) => readFileSync(`scripts/${path}.mjs`, "utf8");
const writers = [
  ["initial-qa/audit", "data", "report[panel]", "for (const event of events)"],
  ["initial-qa/frames", "readout", "globalThis.observer", "let prev"],
  ["initial-qa2/audit", "data", "report[panel]", "for (const event of events)"],
  ["initial-qa2/history", "result", "compare[folder]", "assert.equal(rows.length"],
  ["initial-qa2/parity8", "npc", "receipt.native", "const stone"],
  [
    "initial-qa2/parity8",
    "stats",
    "receipt.panels[part]",
    "for (const room of candidate.meta.rooms)",
  ],
];
for (const [path, name, target, stop] of writers) {
  test(`P05c ${path} publishes the same ${name} object on every sample`, () => {
    const text = source(path);
    const start =
      text.indexOf(`const ${name} = (`) >= 0
        ? text.indexOf(`const ${name} = (`)
        : text.indexOf(`const ${name} = {`);
    const end = text.indexOf(stop, start);
    assert(start >= 0 && end > start);
    const body = text.slice(start, end);
    const fixture = {
      report: {},
      compare: {},
      receipt: { panels: {} },
      revision: "rev",
      src: "tree",
      arm: "control",
      journal: "j",
      rooms: [1, 2],
      sha: String,
      bytes: "b",
      liveBytes: "c",
      candidate: { meta: { rooms: [1] } },
      censor: 14400,
      measureWindow: 5,
    };
    const code = `(key) => { const panel=key,part=key,folder=key; ${body} return [${name}, ${target}]; }`;
    const write = runInNewContext(code, fixture);
    let last: unknown;
    for (const key of ["known", "known", undefined]) {
      const [local, published] = write(key);
      assert.equal(local, published);
      assert.notEqual(local, last);
      last = local;
    }
    assert.doesNotMatch(body, /=\s*\([^;]* = /);
  });
}

for (const group of ["initial-qa", "initial-qa2"]) {
  test(`P05c ${group} validates all speeds and stops at the first mismatch`, () => {
    const statement = source(`${group}/audit`).match(
      /r\.wpm\.forEach\([\s\S]*?\);(?:\s*}\);)?/,
    )?.[0];
    assert(statement);
    const check = runInNewContext(`(wpm,speeds,assert)=>{const r={wpm};${statement}}`);
    check([10, 20], [10, 20], assert);
    check([], [], assert);
    assert.throws(() => check([10, 20], [10], assert), assert.AssertionError);
    assert.match(statement, /=>\s*\{/);
  });
}

for (const [collection, name, stop] of [
  ["overlaps", "metrics", "metrics.profiles++"],
  ["landings", "counts", "counts[index"],
]) {
  test(`P05c candidate retains ${name} across repeated profiles`, () => {
    const text = source("initial-qa/candidate");
    const target = `data.${collection}[d]`;
    const legacy = text.indexOf(`const ${name} = (`);
    const start = legacy < 0 ? text.indexOf(`${target} ??=`) : legacy;
    const end = text.indexOf(stop, start);
    assert(start >= 0 && end > start);
    const body = text.slice(start, end);
    const read = runInNewContext(`(data,d)=>{ ${body} return ${name}; }`);
    const entries: Record<string, unknown> = {};
    const data = { [collection]: entries };
    const first = read(data, 0);
    assert.equal(first, entries[0]);
    assert.equal(read(data, 0), first);
    assert.notEqual(read(data, 92), first);
    entries[116] = false;
    assert.equal(read(data, 116), false);
    assert.equal(legacy, -1);
  });
}
