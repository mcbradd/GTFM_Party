import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { closeSync, mkdirSync, openSync, writeFileSync, writeSync } from "node:fs";
import { inventory, resolve, runtime } from "../item-qa/catalog.mjs";
import { inspect } from "../item-qa/logic.mjs";
import { signature } from "../placement/signature.mjs";
import { baseline, coverage, judge, queries } from "./evidence.mjs";
import { physicalKey, release } from "./physics.mjs";
import { family, rigRole, toolTrial } from "./tools.mjs";

const seed = Number(process.argv[2] ?? randomInt(2 ** 32));
assert(Number.isSafeInteger(seed) && seed >= 0 && seed < 2 ** 32, "expected uint32 seed");
const slot = process.env.INTERACTION_RUN ?? "";
assert(/^[a-z0-9-]*$/.test(slot));
const dir = "test-results/interactions" + (slot ? "-" + slot : "");
mkdirSync(dir, { recursive: true });
const report = {
  dirty: !!execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim(),
  status: "running",
  seed,
  revision: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  counts: {},
  vectors: { contract: 0, behavior: 0, physics: 0 },
  rules: {},
  gloves: [],
  failed: 0,
};
const save = () => writeFileSync(dir + "/summary.json", JSON.stringify(report, null, 2));
save();
console.log(report);
const output = openSync(dir + "/cases.jsonl", "w");
const bad = openSync(dir + "/failures.jsonl", "w");
const traces = [],
  cache = new Map();
const g = await runtime();
const scene = g.river();
try {
  scene.lineUp();
  const load = (name) => g.server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  Object.assign(g, await load("placement"), await load("actions"));
  const { reactiveCharge } = g;
  const { hooks, toolNames, firesLine } = await load("raceTools");
  const { randomRoll, buildPriorities } = await load("raceChoices");
  const random = randomRoll(seed);
  const draw = (n) => Math.floor(n * random());
  const query = queries(g, scene);
  const table = baseline();
  const { rows, forms } = inventory(g);
  const { all } = inspect(g, rows);
  const byKind = (kind) => new Set(rows.filter((r) => r.kind === kind).map((r) => r.word));
  for (const [list, kind] of [
    [g.nouns.keys(), "noun"],
    [g.modifierNames, "adjective"],
  ]) {
    const found = byKind(kind);
    for (const word of list) assert(found.has(word), "missing " + word);
  }
  assert.deepEqual(new Map(forms.map((f) => [f.alias, f.parent])), g.forms);
  const records = rows.filter((r) => r.kind !== "sense");
  for (const [word, [first, other, second]] of g.readings) {
    const options = g.meanings(word);
    assert.deepEqual(
      options.map((o) => o.label),
      [first, second],
      word,
    );
    for (const [i, { idea, label }] of options.entries()) {
      assert.equal(idea.name, g.describe(i ? other : word).name);
      records.push({
        kind: "sense",
        word,
        input: idea.name,
        label,
        library: !g.coursePiece(idea.name),
      });
    }
  }
  for (const { alias, parent, resolved, personal, expected } of forms)
    records.push({
      kind: "form",
      word: alias,
      input: alias,
      parent,
      expected,
      library: !resolved && !personal,
    });
  const gear = new Map([
    ...hooks.map((w) => [w, rigRole(w)]),
    ...[...toolNames].map(([w, r]) => ["equip " + w, r]),
  ]);
  const inputs = new Set([...records.map((r) => r.input), ...gear.keys()]);
  for (const input of inputs) assert(table.has(input), "unreviewed " + input);
  for (const input of table.keys())
    if (!inputs.has(input)) {
      assert(
        [
          "small ladder",
          "loose ladder",
          "loose ice",
          "fixed ladder",
          "long zip line",
          "loose plank",
          "collectible bomb",
          "collectible fan",
        ].includes(input),
        "missing registered input " + input,
      );
      records.push({ kind: "fixture", word: input, input });
    }
  for (const input of gear.keys()) records.push({ kind: "equipment", word: input, input });
  report.words = Object.fromEntries(
    ["noun", "adjective", "sense", "form", "equipment", "fixture"].map((k) => [
      k,
      records.filter((r) => r.kind === k).length,
    ]),
  );
  console.log(report.words);
  const plan = [];
  const key = (r, mode, rule) =>
    JSON.stringify([r.kind, r.word, r.label ?? r.host ?? "", r.input, mode, rule]);
  for (const r of records) {
    const expected = table.get(r.input);
    assert(expected, "no baseline for " + r.input);
    for (const mode of ["maker", "shared", "private"])
      if (expected[mode] !== "-") plan.push(key(r, mode, "placement"));
    if (r.library || r.edit || (expected.maker === "-" && expected.private === "-"))
      plan.push(key(r, "library", "placement"));
  }
  const trials = [];
  for (const [input, role] of gear) {
    assert(family(role), "unsupported tool " + role);
    for (const mode of ["shared", "private"])
      for (const scenario of role === "climb"
        ? ["normal", "gap", "grace", "drop", "drift"]
        : ["normal"]) {
        const r = { kind: "equipment", word: input, input };
        plan.push(key(r, mode, scenario));
        trials.push({ r, mode, role, scenario });
      }
  }
  const pending = coverage(plan);
  const emit = (r, mode, rule, data) => {
    pending.accept(key(r, mode, rule));
    const row = {
      kind: r.kind,
      word: r.word,
      input: r.input,
      host: r.host,
      label: r.label,
      mode,
      rule,
      ...data,
    };
    row.failures = judge(row, traces);
    report.rules[rule] = (report.rules[rule] ?? 0) + 1;
    for (const vector of ["contract", "behavior"]) report.vectors[vector] += row[vector].length;
    if (row.input === "equip gloves" && row.mode === "private" && row.observations) {
      const { seat, start, end, bare } = row.observations;
      report.gloves.push({ rule, seat, start, end, bare, failures: row.failures });
    }
    const line = JSON.stringify(row) + "\n";
    writeSync(output, line);
    if (row.failures.length) {
      if (report.failed++ < 6) console.error(row.input, mode, row.failures);
      writeSync(bad, line);
    }
    report.counts[mode] = (report.counts[mode] ?? 0) + 1;
  };
  const check = (name, expected, actual) => ({ name, expected, actual });
  for (const { r, mode, role, scenario } of trials) {
    const { observations, checks } = toolTrial(
      g,
      r.input,
      role,
      draw(6),
      mode === "shared",
      scenario,
    );
    emit(r, mode, scenario, {
      role,
      observations,
      contract: [
        check(
          "kit role",
          role,
          g.crossingPiece(r.input)?.fieldTool ??
            (hooks.includes(r.input) ? (firesLine(r.input) ? "line" : "climb") : null),
        ),
        ...checks.slice(0, 4),
      ],
      behavior: checks.slice(4),
    });
  }
  for (let seed = 0; seed < 6; seed++) {
    const s = g.river(undefined, undefined, undefined, g.courseBounds, seed);
    try {
      s.lineUp();
      s.startRace();
      assert(s.buildCrossing(0, "equip shoes"));
      s.racers[0].body.setTranslation({ x: s.terrain.far + 100, y: g.bank - 24 }, true);
      const choices = [...buildPriorities(s, 0, 0, false)].flat();
      assert(
        choices.includes("equip fan") && !choices.some((w) => gear.get(w) === "climb"),
        "unsupported CPU plan " + seed,
      );
    } finally {
      s.dispose();
    }
  }
  for (const [i, r] of records.entries()) {
    if (i % 5000 === 0) console.log(i, "inputs", traces.length, "physics traces");
    const expected = table.get(r.input);
    const maker = g.coursePiece(r.input),
      racer = g.crossingPiece(r.input);
    const contract = [
      check("maker", expected.maker, signature(maker, reactiveCharge)),
      check("racer", expected.private, signature(racer, reactiveCharge)),
    ];
    if (r.expected) contract.push(check("form of " + r.parent, r.expected, maker?.useKey));
    const evidence = all[r.id];
    if (evidence) contract.push(...evidence.checks.map((c) => check(c.test, c.expected, c.actual)));
    if (r.kind === "adjective") contract.push(check("effective modifier", true, !!r.delta?.length));
    const cases = [];
    if (expected.maker !== "-") cases.push(["maker", maker]);
    if (expected.private !== "-") cases.push(["private", racer], ["shared", racer]);
    if (r.library || r.edit || !cases.length)
      cases.push(["library", r.edit ? resolve(g, r) : g.describe(r.input)]);
    for (const [mode, p] of cases) {
      if (!p) {
        emit(r, mode, "placement", { contract, behavior: [] });
        continue;
      }
      const role = signature(p, reactiveCharge).split("/")[0];
      assert(
        ["anchor", "pickup", "picture", "flight", "sink", "float"].includes(role) ||
          (role.startsWith("gear-") && family(p.fieldTool)),
        "unknown " + role,
      );
      const k = physicalKey(p, mode, role);
      if (!cache.has(k)) {
        cache.set(k, traces.length);
        traces.push(release(g, r.input, p, mode, role, draw(6), 155 + draw(18)));
      }
      emit(r, mode, "placement", {
        role,
        trace: cache.get(k),
        contract,
        behavior: query(p, 1 + draw(299)),
        parent: r.parent,
        delta: r.delta,
        candidates: evidence?.observed,
        questions: evidence?.questions,
      });
    }
  }
  pending.finish();
  report.traces = traces.length;
  report.vectors.physics = traces.reduce((n, t) => n + t.checks.length, 0);
  report.total = plan.length;
  report.status = report.failed ? "failed" : "passed";
  if (report.failed) process.exitCode = 1;
} finally {
  closeSync(output);
  closeSync(bad);
  scene.dispose();
  await g.server.close();
  writeFileSync(dir + "/traces.json", JSON.stringify(traces));
  if (report.status === "running") report.status = "incomplete";
  save();
  console.log(report);
}
