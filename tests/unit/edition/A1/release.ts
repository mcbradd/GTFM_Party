import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import pkg from "../../../../package.json" with { type: "json" };
import { listed, stewardSummary, summaryLine } from "../../../../scripts/contributions.ts";
import { checkInventory } from "../../../../scripts/studio/checksManifest.ts";

const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

test("the exact release gate includes design before unit and fails on a detector finding", (t) => {
  const order =
    "npm run check && npm run design && npm run unit && npm run build && playwright test";
  const correct = (command: string) => command === order;
  assert.ok(correct(pkg.scripts.test));
  assert.ok(!correct(order.replace("npm run design && ", "")));
  assert.ok(!correct(order.replace("design && npm run unit", "unit && npm run design")));
  assert.equal(
    pkg.scripts.design,
    "impeccable detect --github README.md docs/welcome index.html src",
  );
  const pin = "4.13.16";
  const lock = JSON.parse(read("package-lock.json")).packages;
  assert.equal(pkg.devDependencies.impeccable, pin);
  assert.equal(lock[""].devDependencies.impeccable, pin);
  assert.equal(lock["node_modules/impeccable"].version, pin);
  assert.equal(JSON.parse(read("node_modules/impeccable/package.json")).version, pin);
  mkdirSync("test-results", { recursive: true });
  const cwd = mkdtempSync(resolve("test-results", "A1 design "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, ".impeccable"));
  cpSync(".impeccable/config.json", join(cwd, ".impeccable/config.json"));
  const cli = resolve("node_modules/impeccable/cli/bin/cli.js");
  const scan = (css: string) => {
    writeFileSync(join(cwd, "probe.css"), css);
    const result = spawnSync(process.execPath, [cli, "detect", "--github", "probe.css"], {
      cwd,
      encoding: "utf8",
      timeout: 30000,
    });
    assert.ifError(result.error);
    return result;
  };
  const clean = scan("body { margin: 0; }");
  assert.equal(clean.status, 0, clean.stderr + clean.stdout);
  const bad = scan(
    "body { font-family: Inter, sans-serif; font-size: 9px; color: #000000; } h1 { background: linear-gradient(135deg, #8b5cf6, #6366f1); background-clip: text; -webkit-background-clip: text; color: transparent; }",
  );
  assert.equal(bad.status, 2, bad.stderr + bad.stdout);
  assert.match(bad.stdout, /probe\.css/);
});

function verifyWorkflow(file: string, source: string, digest: string) {
  // Use the reviewed C05 pins before extracting fields from those exact YAML layouts.
  assert.equal(
    createHash("sha256").update(source).digest("hex"),
    digest,
    "workflow drift in " + file,
  );
}

test("trusted checks keep the exact event, action pins, cache and deployment chain", () => {
  const workflow = (id: string) => read(`.github/workflows/${id}.yml`);
  const pins = new Set([
    "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1",
    "actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce",
    "actions/upload-pages-artifact@184611a949513b20f61dfa428290541c8711cfdf",
    "actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346",
    "actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333",
    "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9",
  ]);
  const { workflows } = checkInventory();
  const expected = {
    pages: {
      events: ["push", "pull_request", "workflow_dispatch"],
      nodes: 1,
      jobs: { build: [], deploy: ["pages", "id-token"] },
    },
    studio: {
      events: ["issue_comment"],
      nodes: 4,
      jobs: {
        assign: ["issues"],
        validate: [],
        publish: ["contents", "issues", "actions"],
        verify: [],
      },
    },
    boards: {
      events: ["issue_comment"],
      nodes: 1,
      jobs: { validate: [], publish: ["contents", "pull-requests", "actions"] },
    },
    contributions: {
      events: ["workflow_run", "schedule", "workflow_dispatch"],
      nodes: 1,
      jobs: { reconcile: ["actions", "contents", "pull-requests", "issues"] },
    },
    audit: { events: ["workflow_dispatch"], nodes: 1, jobs: { compare: [] } },
    "online-match": {
      events: ["workflow_run", "workflow_dispatch"],
      nodes: 1,
      jobs: { match: [] },
    },
  };
  assert.equal(Object.keys(workflows).length, Object.keys(expected).length);
  for (const [id, { events, nodes, jobs }] of Object.entries(expected)) {
    const file = id + ".yml";
    const pinned = workflows[file];
    const yaml = workflow(id);
    verifyWorkflow(file, yaml, pinned.digest);
    assert.deepEqual(pinned.events, events, file);
    assert.deepEqual(pinned.jobs, Object.keys(jobs), file);
    const [defaults, steps] = yaml.split("\njobs:\n");
    assert.doesNotMatch(defaults, /: write$/m);
    for (const [job, writes] of Object.entries(jobs)) {
      const body = steps.split("  " + job + ":\n")[1].split(/\n  [\w-]+:\n/)[0];
      const scopes = Array.from(body.matchAll(/^ {6}([\w-]+): write$/gm), (match) => match[1]);
      assert.deepEqual(scopes, writes, file + " " + job);
    }
    for (const [, name] of yaml.matchAll(/\buses: (\S+)/g)) assert.ok(pins.has(name), name);
    const cache =
      id === "pages" || id === "online-match" ? "cache: npm" : "package-manager-cache: false";
    assert.equal(yaml.split(cache).length - 1, nodes);
    assert.equal(yaml.split("actions/setup-node@").length - 1, nodes);
  }
  const release = workflow("pages");
  assert.match(release, /^name: Release\n/);
  assert.match(release, /Release PR \{0\} base \{1\}.*pull_request\.base\.sha.*Release \{0\}/);
  assert.match(release, /push:\n +branches: \[main\]\n +pull_request:\n +branches: \[main\]/);
  assert.match(
    release,
    /workflow_dispatch:[\s\S]*cancel-in-progress: \$\{\{ github.event_name == 'pull_request' \}\}/,
  );
  assert.match(
    release,
    /build:\n +if: github.event_name != 'pull_request' \|\| !github.event.pull_request.draft[\s\S]*npm ci [^\n]*\n +- run: node scripts\/check-objects\.mjs/,
  );
  assert.deepEqual(workflows["pages.yml"].commands.slice(0, 11), [
    "npm ci --prefer-offline --no-audit --no-fund",
    "node scripts/check-objects.mjs",
    "node scripts/check-landforms.mjs",
    "node scripts/check-landscape-motion.mjs",
    "node --test tests/unit/studio/travel.test.ts tests/unit/studio/ferryWall.test.ts",
    "node scripts/check-landscape-races.mjs",
    "node scripts/check-ecology.mjs",
    "node scripts/check-round-maps.mjs",
    "node scripts/check-millwater.mjs",
    "node scripts/check-cpu-maps.mjs",
    "npm run build",
  ]);
  assert.match(
    release,
    /upload-pages-artifact@[^\n]*\n +if: github.ref == 'refs\/heads\/main'[\s\S]*path: dist/,
  );
  assert.match(
    release,
    /deploy:\n +if: github.ref == 'refs\/heads\/main'\n +needs: build[\s\S]*pages: write[\s\S]*deploy-pages@/,
  );
  assert.match(
    release,
    /Confirm public revision[\s\S]*build\.json\?[\s\S]*--arg sha "\$GITHUB_SHA" '\.sha == \$sha'[\s\S]*exit 1/,
  );
  const steward = workflow("contributions");
  assert.ok(steward.includes("github.event.workflow_run.path == '.github/workflows/pages.yml'"));
  assert.ok(
    steward.includes("github.event.workflow_run.head_repository.full_name == github.repository"),
  );
  assert.ok(steward.includes("github.event.workflow_run.head_branch == 'main'"));
  assert.ok(
    steward.includes(
      "github.event.workflow_run.event == 'push' || github.event.workflow_run.event == 'workflow_dispatch'",
    ),
  );
  assert.ok(steward.includes("github.event.workflow_run.conclusion == 'success'"));
  assert.match(steward, /Release, Community studio, Community boards, Live drift audit/);
  assert.match(steward, /cron: '2-59\/5 /);
  assert.ok(steward.includes('[[ "$(git rev-parse HEAD)" == "$RELEASE_SHA" ]] || exit 0'));
  assert.match(
    steward,
    /gh run download "\$RELEASE_ID" -n github-pages[\s\S]*node scripts\/report\.ts[\s\S]*commits\/main[\s\S]*git push origin "\$commit:refs\/heads\/live-report"/,
  );
  assert.match(
    workflow("audit"),
    /workflow_dispatch:[\s\S]*manifest\.json\?ref=live-report[\s\S]*node scripts\/audit\.ts/,
  );
  const studio = workflow("studio");
  assert.match(
    studio,
    /validate:[\s\S]*node scripts\/studio\.ts check[\s\S]*publish:\n +needs: validate[\s\S]*if: needs.validate.result == 'success'\n +run: node scripts\/studio\.ts publish/,
  );
  assert.match(
    studio,
    /verify:\n +needs: \[validate, publish\]\n +if: needs.publish.result == 'success' && .*needs.validate.result == 'success'\n[\s\S]*persist-credentials: false[\s\S]*node scripts\/play-object\.mjs live/,
  );
  const online = workflow("online-match");
  assert.match(
    online,
    /head_sha == github.sha &&[\s\S]*head_repository.full_name == github.repository &&[\s\S]*conclusion == 'success'/,
  );
  assert.match(
    online,
    /check: \[match, photo\][\s\S]*ref: \$\{\{ env.RELEASE_SHA \}\}[\s\S]*npm run match:online[\s\S]*node scripts\/race-sample.mjs photo-1/,
  );
  assert.ok(studio.includes("ref: ${{ github.sha }}"));
  assert.ok(read("scripts/studio.ts").includes('git("push", "origin", "HEAD:refs/heads/main")'));
});

test("the pinned workflows reject changed triggers, job dependencies, write scopes and action pins", () => {
  const { workflows } = checkInventory();
  const edits = [
    ["studio", "types: [created]", "types: [edited]"],
    ["studio", "needs: [validate, publish]", "needs: publish"],
    ["studio", "needs.validate.result == 'success'\n        run:", "always()\n        run:"],
    [
      "studio",
      "permissions:\n      contents: read\n    steps:",
      "permissions:\n      contents: write\n    steps:",
    ],
    ["boards", "needs: validate", "if: always()"],
    ["audit", "actions/checkout@3d3c42e5", "actions/checkout@00000000"],
    ["contributions", "head_branch == 'main'", "head_branch != 'main'"],
    ["online-match", "head_sha == github.sha", "true"],
    ["pages", "          node scripts/check-cpu-maps.mjs\n", ""],
  ];
  for (const [name, before, after] of edits) {
    const file = name + ".yml";
    const source = read(workflows[file].path);
    const changed = source.replace(before, after);
    assert.notEqual(changed, source, before);
    assert.throws(() => verifyWorkflow(file, changed, workflows[file].digest), /workflow drift/);
  }
});

test("only complete Classic links and safe job text count as delivery", () => {
  const row = "- [ember-jump](https://mcbradd.github.io/GTFM_Party/?tactic=ember-jump) · tactic";
  assert.ok(listed(row, "ember-jump", "tactic"));
  for (const bad of [
    row.replace("?tactic", "?board"),
    row.replace("jump)", "jump-2)"),
    row.replace("· tactic", "· board"),
    row.replace(".io/", ".io/alias/"),
  ]) {
    assert.ok(!listed(bad, "ember-jump", "tactic"), bad);
  }
  assert.doesNotMatch(
    summaryLine("note\r\n##[error]\u2028::warning::private"),
    /[\r\n\u2028]|##\[/,
  );
  for (const ok of [true, false]) {
    assert.doesNotMatch(stewardSummary(ok), /::warning::private/);
  }
});

test("Node 24 loads the deterministic solver and losslessly exports the offline plate", async () => {
  const physics = "@dimforge/rapier2d-deterministic-compat";
  const encoder = "sharp";
  const lock = JSON.parse(read("package-lock.json"));
  assert.equal(process.versions.node.split(".")[0], "24");
  assert.equal(pkg.dependencies.peerjs, "1.5.5");
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.ok(!Object.hasOwn(pkg.dependencies, encoder));
  for (const [group, name, version] of [
    ["dependencies", physics, "0.21.0"],
    ["devDependencies", encoder, "0.35.6"],
  ] as const) {
    assert.equal(Reflect.get(pkg[group], name), version, name);
    assert.equal(lock.packages[""][group][name], version);
    assert.equal(lock.packages[`node_modules/${name}`].version, version);
    assert.match(lock.packages[`node_modules/${name}`].integrity, /^sha512-/);
  }
  const rapier = (await import(physics)).default;
  await rapier.init();
  const world = new rapier.World({ x: 0, y: -9.81 });
  try {
    const unladen = world.createRigidBody(rapier.RigidBodyDesc.dynamic());
    const body = world.createRigidBody(rapier.RigidBodyDesc.dynamic());
    world.createCollider(rapier.ColliderDesc.ball(0.5), body);
    assert.ok(body.mass() > 0);
    assert.equal(body.translation().y, 0);
    world.step();
    assert.equal(unladen.mass(), 0);
    assert.equal(unladen.translation().y, 0);
    assert.ok(body.translation().y < 0);
  } finally {
    world.free();
  }
  const sharp = (await import(encoder)).default;
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="1"><rect width="1" height="1" fill="#2070cc"/></svg>';
  const webp = await sharp(Buffer.from(source)).webp({ lossless: true }).toBuffer();
  assert.equal(webp.toString("ascii", 8, 12), "WEBP");
  const pixels = await sharp(webp).ensureAlpha().raw().toBuffer();
  assert.deepEqual([...pixels], [32, 112, 204, 255, 0, 0, 0, 0]);
});
