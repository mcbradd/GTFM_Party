// From a checkout root: node scripts/studio/checks.ts fast <changed paths...>
// or node scripts/studio/checks.ts milestone. This prints requirements only.
// Supply the full change set, including old names and untracked inputs.
// Planning never dispatches a workflow, posts comments or approves a release.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { checkInventory } from "./checksManifest.ts";
import { impactGraph } from "./impact.ts";
import { type ComponentPlan, verifyReceipt } from "./receipt.ts";

export { checkInventory };

type Reference = Parameters<typeof verifyReceipt>[1];
type Gate = {
  id: string;
  phase: "local" | "hosted" | "live" | "fixture";
  command: string;
  artifacts: string[];
};

const milestoneQA = {
  "qa:test-interactions": "interaction tests",
  "qa:test-recognition": "recognition tests",
  "qa:test-resolution": "resolution tests",
  "qa:interactions": "test-results/interactions/summary.json",
  "qa:placement": "test-results/placement/visual/report.json",
  "qa:items": "report/item-qa/report.json",
  "qa:recognition": "report/recognition/<run>/result.json",
  "qa:resolve": "report/resolution/result.json",
};

// Account for every indirect or non-test npm command. Setup, repair and
// ticket import must never count as successful product checks.
const indirect = {
  check: "npm test",
  worker: "npm run check",
  design: "npm test",
  unit: "npm test",
  preview: "Playwright web server",
  "match:online": "online-match:match",
  dev: "development server",
  format: "rewrites source",
  "qa:setup": "offline QA environment setup",
  "qa:repair": "source repair",
  "qa:tickets": "ticket import",
};

// Only narrow a known isolated change. Gameplay, protocol, shared entry,
// missing or unknown inputs widen.
function focused(changed: string[]) {
  const names = new Set(["home"]);
  const profiles: [RegExp, string[]][] = [
    [/^(docs\/|scripts\/studio\/|tests\/unit\/studio\/|HANDOFF\.md$|AGENTS\.md$)/, []],
    [/^src\/ui\/cover\.ts$/, ["cover", "style"]],
    [/^src\/ui\/settings\/display\.(ts|css)$/, ["display", "style", "sound"]],
    [/^src\/(ui\/settings\/sound|audio\/instruments)\.ts$/, ["sound", "display"]],
    [
      /^src\/ui\/(home\.(ts|css)|surfaces\.ts)$/,
      ["navigation", "join", "cover", "style", "display", "sound"],
    ],
    [/^src\/ui\/join\.ts$/, ["join", "admission", "sandbox"]],
  ];
  if (!changed.length) return;
  for (const path of changed) {
    const match = profiles.find(([pattern]) => pattern.test(path));
    if (!match) return;
    for (const name of match[1]) names.add(name);
  }
  return names;
}

function revision() {
  const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  assert(/^[0-9a-f]{40}$/.test(sha));
  return sha;
}

export function planChecks(
  mode: "fast" | "milestone",
  changed: string[],
  components: Record<string, ComponentPlan> = {},
  receipts: ReadonlyMap<string, Reference> = new Map(),
) {
  assert(mode === "fast" || mode === "milestone");
  const full = mode === "milestone";
  const inventory = checkInventory();
  const run = randomUUID();
  const sha = revision();
  const fresh: Gate[] = [];
  const reused: { id: string; ref: Reference }[] = [];
  function add(id: string, phase: Gate["phase"], command: string, ...artifacts: string[]) {
    fresh.push({ id, phase, command, artifacts: ["log", ...artifacts] });
  }

  if (full) add("install", "local", "npm ci");
  const ids = Object.keys(components).sort();
  const verified = new Map<string, Reference>();
  if (!full && ids.length) {
    const graph = impactGraph(components);
    const affected = new Set(graph.affected(changed));
    // Each prerequisite pins the producer's receipt digest. Only admit a
    // consumer after all its producers. Missing evidence and cycles run fresh.
    const pending = new Map(graph.plans);
    let previous: number;
    do {
      previous = pending.size;
      for (const [id, plan] of pending) {
        if (
          Object.entries(plan.prerequisites).some(
            ([key, digest]) => verified.get(key)?.digest !== digest,
          )
        )
          continue;
        pending.delete(id);
        const ref = receipts.get(id);
        if (!affected.has(id) && ref && verifyReceipt(plan, ref)) verified.set(id, ref);
      }
    } while (pending.size < previous);
  }
  for (const id of ids) {
    const ref = verified.get(id);
    if (ref) {
      reused.push({ id, ref });
    } else {
      add(`component:${id}`, "local", `node --test ${components[id].test}`, "rule assertions");
    }
  }

  if (full) {
    add("test", "local", "npm test", "check, worker, design, unit, build and Playwright results");
    for (const [id, artifact] of Object.entries(milestoneQA)) {
      add(id, "local", `npm run ${id}`, artifact);
    }
    add("english", "local", "node scripts/check-english.mjs");
  } else if (!ids.length) {
    add("studio", "local", "node --test tests/unit/studio/*.test.ts");
  }
  add("build", "local", "npm run build", "dist/build.json");

  const focus = full ? undefined : focused(changed);
  for (const [id, phase] of Object.entries(inventory.studio)) {
    if (focus && !focus.has(id)) continue;
    add(id, phase, `node scripts/check-studio-${id}.mjs`);
  }
  if (!focus || focus.has("sandbox")) {
    add(
      "sandbox",
      "live",
      "node scripts/sandbox-online.mjs",
      "six-client agreement, replacement and exit",
    );
  }
  if (full) add("live", "live", "npm run live", "Playwright against downloaded Pages archive");

  // The Release build job includes every terrain/CPU command in the pinned
  // workflow. Never treat the local build as a substitute for either job.
  add("pages:build", "hosted", "pages.yml / build", "github-pages");
  add("pages:deploy", "hosted", "pages.yml / deploy", "Pages URL", "build.json");
  add(
    "public",
    "live",
    "Compare main, build.json and loaded game revision",
    "player-visible action",
  );
  add("online-match:match", "hosted", "online-match.yml / match", "six-client rounds and rematch");
  add(
    "online-match:photo",
    "hosted",
    "online-match.yml / photo",
    "map replay, HUD and Photo 1 results",
  );
  add("contributions:reconcile", "hosted", "contributions.yml / reconcile", "live-report revision");

  // Exercise non-release event branches separately with isolated inputs.
  // No simulated event counts as a hosted deployment or online result.
  for (const [file, workflow] of Object.entries(inventory.workflows)) {
    if (!full && !changed.includes(workflow.path)) continue;
    const key = file.split(".")[0];
    if (key === "audit") add("audit:compare", "hosted", "audit.yml / compare", "drift report");
    if (key === "boards" || key === "studio") {
      for (const job of workflow.jobs) {
        add(
          `${key}:${job}`,
          "fixture",
          `${file} / ${job}`,
          "controlled eligible and ineligible outcomes",
        );
      }
    }
    for (const event of workflow.events) {
      add(`event:${key}:${event}`, "fixture", `${file} / ${event}`, "trigger and guard outcomes");
    }
  }
  assert.equal(new Set(fresh.map((g) => g.id)).size, fresh.length, "Duplicate gate");
  if (full) {
    const selected = fresh.filter((g) => g.command.startsWith("npm ") && g.id !== "install");
    assert.deepEqual(
      [...Object.keys(indirect), ...selected.map((g) => g.id)].sort(),
      Object.keys(inventory.scripts).sort(),
      "Every npm command must have a disposition",
    );
  }
  return {
    mode,
    run,
    sha,
    changed,
    components,
    inventory,
    indirect,
    fresh,
    reused,
    liveEnvironment: {
      SITE: "https://mcbradd.github.io/GTFM_Party/",
      RELEASE_SHA: sha,
    },
  };
}

type Observation = {
  id: string;
  run: string;
  sha: string;
  conclusion: string;
  artifacts: string[];
};

// Reconcile the coverage ledger, not the truth of a host's evidence. P04/P05
// must independently collect the actual jobs, assertion outputs and artifacts.
export function reconcileChecks(plan: ReturnType<typeof planChecks>, results: Observation[]) {
  // Rebuild the expected set from the current checkout. Dropping the same
  // job from both the plan and results must still fail. This also rechecks
  // every reused digest against C04's current dependency closure.
  const refs = new Map(plan.reused.map((item) => [item.id, item.ref]));
  const expected = planChecks(plan.mode, plan.changed, plan.components, refs);
  assert.deepEqual(plan, { ...expected, run: plan.run }, "Stale or incomplete selection");
  const remaining = new Map(plan.fresh.map((gate) => [gate.id, gate]));
  for (const result of results) {
    const gate = remaining.get(result.id);
    assert(gate, `Unexpected or duplicate result ${result.id}`);
    assert.equal(result.run, plan.run, "Wrong run");
    assert.equal(result.sha, plan.sha, "Wrong revision");
    assert.equal(result.conclusion, "success", result.id);
    assert.deepEqual([...result.artifacts].sort(), [...gate.artifacts].sort(), result.id);
    remaining.delete(result.id);
  }
  assert.equal(remaining.size, 0, `Missing results: ${[...remaining.keys()].join(", ")}`);
}

if (import.meta.main) {
  const [mode, ...changed] = process.argv.slice(2);
  assert(mode === "fast" || mode === "milestone", "Expected fast [paths...] or milestone");
  console.log(JSON.stringify(planChecks(mode, changed), null, 2));
}
