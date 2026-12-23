import assert from "node:assert/strict";
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { impactGraph } from "../../../scripts/studio/impact.ts";
import { type ComponentPlan, runReceipt, verifyReceipt } from "../../../scripts/studio/receipt.ts";

function fixture() {
  mkdirSync("test-results", { recursive: true });
  const dir = mkdtempSync("test-results/impact-");
  function file(name: string, body: string) {
    const path = `${dir}/${name}`;
    writeFileSync(path, body);
    return path;
  }
  const score = `${dir}/score.ts`;
  copyFileSync("src/core/raceScores.ts", score);
  file("a.ts", 'export {raceScores} from "./score.ts"; import "./b.ts";');
  file("b.ts", 'import "./a.ts";');
  function plan(instance: string, module: string, check = ""): ComponentPlan {
    const entry = file(`${instance}.ts`, module);
    return {
      version: 1,
      scope: "component",
      story: "C04",
      instance,
      author: "fixture",
      checker: "tools",
      source: [entry],
      imports: [],
      schemas: [],
      fixtures: [],
      assets: [],
      licenses: [],
      flags: {},
      prerequisites: {},
      test: file(
        `${instance}.test.mjs`,
        `
        import { test } from "node:test";
        import assert from "node:assert/strict";
        test("rule", async () => {
          const rule = await import("./${instance}.ts");
          ${check}
        });
      `,
      ),
      assertions: ["rule"],
      outputs: [],
      limitations: "Isolated fixture only",
    };
  }
  const check = "assert.deepEqual(rule.raceScores(0,[10,10,20,2399,null,null]), [5,4,3,2,0,0]);";
  const quick = plan("quick", 'export {raceScores} from "./a.ts";', check);
  const board = plan("board", 'export const {raceScores} = await import("./a.ts");', check);
  const sound = plan("sound", "export const gain = 0.5;", "assert.equal(rule.gain, 0.5);");
  return { plan, file, score, components: { quick, board, sound } };
}

test("C04 cyclic imports terminate and a shared score fault invalidates exactly both consumers", () => {
  const { components, score } = fixture();
  const graph = impactGraph(components);
  assert.deepEqual(graph.uncertain, new Map());
  assert.deepEqual(graph.consumers.get(score), new Set(["board", "quick"]));
  assert.deepEqual(graph.affected([components.sound.source[0]]), ["sound"]);
  assert.deepEqual(graph.affected(["package-lock.json"]), ["board", "quick", "sound"]);
  assert.deepEqual(graph.affected(["unmapped/new.ts"]), ["board", "quick", "sound"]);
  const refs = new Map(Array.from(graph.plans, ([id, plan]) => [id, runReceipt(plan)]));
  assert.equal(refs.size, 3);
  for (const ref of refs.values()) assert(ref.passed);
  appendFileSync(components.sound.source[0], "\n// audio edit");
  for (const [id, plan] of impactGraph(components).plans) {
    const ref = refs.get(id);
    assert(ref);
    assert.equal(verifyReceipt(plan, ref), id !== "sound");
  }
  // Use the fresh audio receipt before injecting the independent rule fault.
  const audio = graph.plans.get("sound");
  assert(audio);
  refs.set("sound", runReceipt(audio));
  appendFileSync(score, '\nthrow Error("shared scoring fault");');
  const after = impactGraph(components);
  assert.deepEqual(after.affected([score]), ["board", "quick"]);
  for (const [id, plan] of after.plans) {
    const ref = refs.get(id);
    assert(ref);
    const reusable = verifyReceipt(plan, ref);
    assert.equal(reusable, !after.affected([score]).includes(id));
    assert.equal(runReceipt(plan).passed, reusable, `fresh comparison for ${id}`);
  }
});

test("C04 follows style imports, URL assets, declared files and literal lazy modules", () => {
  const { plan, file } = fixture();
  const ui = plan("menu", 'import "./ui.css"; import("./lazy.ts");');
  const lazy = file("lazy.ts", 'export const icon=new URL("./badge.png",import.meta.url);');
  const icon = file("badge.png", "fixture");
  const css = file("ui.css", '@import "other.css";');
  const nested = file("other.css", 'body { background: url("./texture.png") }');
  const texture = file("texture.png", "paper");
  const license = file("license.md", "example");
  ui.licenses = [license];
  const graph = impactGraph({ ui });
  const resolved = graph.plans.get("ui");
  assert(resolved);
  for (const path of [css, nested, lazy, icon, texture])
    assert(resolved.imports.includes(path), path);
  assert.deepEqual(graph.affected([license]), ["ui"]);
  assert(graph.consumers.has(license));
});

test("C04 unresolved dependencies withhold plans and force checks throughout their scope", () => {
  const {
    plan,
    components: { sound },
  } = fixture();
  const unknown = plan("loader", "export const load = name => import(name);");
  const consumer = plan("consumer", 'import "./loader.ts";');
  const missing = plan("missing", 'import "./gone.ts";');
  const broken = plan("invalid", "export const = ;");
  const glob = plan("glob", 'const lib = import.meta.glob("./*.ts");');
  const graph = impactGraph({ unknown, consumer, missing, broken, glob, sound });
  assert.deepEqual([...graph.plans.keys()], ["sound"]);
  assert.deepEqual(graph.affected([]), ["broken", "consumer", "glob", "missing", "unknown"]);
  assert(graph.uncertain.get("unknown")?.length);
});

test("C04 real C01 examples discover production rules, validators and URL fixtures", () => {
  const {
    components: { quick },
  } = fixture();
  const test = "tests/unit/studio/contracts.test.ts";
  const assertions = [
    "C01 all shared examples give the declared independent decision",
    "C01 replay and forged settings cannot become accepted edits",
    "C01 maker and generated receipts agree with separate production rules",
  ];
  const graph = impactGraph({
    C01: { ...quick, source: ["src/core/raceScores.ts"], test, assertions },
  });
  const plan = graph.plans.get("C01");
  assert(plan);
  assert(verifyReceipt(plan, runReceipt(plan)));
  for (const path of [
    "tests/unit/studio/validateExample.ts",
    "src/core/roundClock.ts",
    "docs/studio/fixtures/v1.json",
  ]) {
    assert(plan.imports.includes(path), path);
  }
});

test("C04 declared prerequisites propagate shared inputs and a refused producer", () => {
  const {
    components: { quick, sound },
    score,
  } = fixture();
  sound.prerequisites = { quick: "b".repeat(64) };
  const graph = impactGraph({ quick, sound });
  assert.deepEqual(graph.affected([score]), ["quick", "sound"]);
  assert(graph.plans.get("sound")?.imports.includes(score));
  quick.author = quick.checker;
  assert.deepEqual(impactGraph({ quick, sound }).affected([]), ["quick", "sound"]);
  assert.deepEqual(impactGraph({ sound }).affected([]), ["sound"]);
});

test("C04 refuses indirect file reads and runtime loaders without interpreting strings or comments", () => {
  const { plan } = fixture();
  const sources = {
    alias:
      'import { readFileSync } from "node:fs"; const read = readFileSync; read("secret.json");',
    callback: 'import { readFileSync } from "node:fs"; ["hidden.json"].map(readFileSync);',
    remote: 'fetch("remote.json");',
    indirectFetch: 'const get = globalThis["fetch"]; get("remote.json");',
    builtin: 'process.getBuiltinModule("fs").readFileSync("hidden.json");',
    builtinAlias: 'import p from "node:process"; const get = p["getBuiltinModule"]; get("fs");',
    runtime: 'new Function("return 1");',
    indirectRequire: 'const load = require; load("./a.ts");',
    indirectEval: 'const execute = eval; execute("42");',
  };
  const negative = Object.fromEntries(
    Object.entries(sources).map(([id, source]) => [id, plan(id, source)]),
  );
  const harmless = plan(
    "harmless",
    '// const read = readFileSync;\n export const label = "new Function() and fetch() and require";',
  );
  const graph = impactGraph({ ...negative, harmless });
  assert.deepEqual(graph.affected([]), Object.keys(sources).sort());
  assert.deepEqual([...graph.plans.keys()], ["harmless"]);
});
