import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { platform, release } from "node:os";
import { analyze, selfTest, sources } from "./analysis.mjs";
import { inventory, runtime } from "./catalog.mjs";
import { combinations } from "./combinations.mjs";
import { inspect } from "./logic.mjs";
import { render } from "./render.mjs";
import { publish } from "./report.mjs";
import { simulate } from "./simulation.mjs";
import { verify } from "./verify.mjs";

const root = "report/item-qa";
mkdirSync(root, { recursive: true });
const json = (file) => JSON.parse(readFileSync(root + "/" + file + ".json", "utf8"));
const save = (file, value) => {
  const path = root + "/" + file + ".json";
  writeFileSync(path + ".tmp", JSON.stringify(value));
  renameSync(path + ".tmp", path);
};
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const python = (...args) =>
  execFileSync(process.env.QA_PYTHON || "python", ["scripts/item-qa/vision.py", ...args], {
    stdio: "inherit",
  });
const started = Date.now(),
  revision = git("rev-parse", "HEAD");
const timings = {};
let last = started;
function stage(name) {
  const now = Date.now();
  timings[name] = (now - last) / 1000;
  last = now;
  console.log(name, timings[name], "s");
}
function fingerprint() {
  const files = git(
    "ls-files",
    "--cached",
    "--others",
    "--exclude-standard",
    "--",
    "src",
    "objects",
    "adjectives",
    "scripts/item-qa",
    "scripts/*frequency.json",
    "package-lock.json",
  )
    .split("\n")
    .sort();
  const hash = createHash("sha256");
  hash.update(JSON.stringify([platform(), release(), process.version, process.arch]));
  for (const file of files) {
    hash.update(file);
    if (existsSync(file)) hash.update(readFileSync(file));
  }
  return hash.digest("hex");
}
const digest = fingerprint();
const manifest = existsSync(root + "/cache.json") ? json("cache") : {};
const reuse = !process.argv.includes("--fresh") && manifest.digest === digest;
const prev = existsSync(root + "/baseline.json") ? json("baseline") : null;
python("--verify");
const g = await runtime();
try {
  let catalog, sim;
  if (reuse) {
    catalog = json("catalog");
    sim = json("sim");
    stage("reuse catalog, captures and simulation");
  } else {
    catalog = inventory(g);
    stage("resolve");
    catalog.render = await render(g, catalog.rows, root);
    stage("render");
    sim = simulate(g, catalog.rows);
    stage("simulate");
    save("cache", {});
    save("catalog", catalog);
    save("sim", sim);
  }
  if (
    sim.length !== catalog.rows.length ||
    !catalog.rows.length ||
    catalog.render.views.length !== 42
  )
    throw Error("Incomplete sweep");
  const frames = new Set(
    catalog.rows.flatMap((r) =>
      Object.values(r.frames ?? {})
        .map((f) => f.key)
        .filter(Boolean),
    ),
  );
  for (const key of frames) {
    const png = readFileSync(root + "/images/" + key + ".png");
    if (!createHash("sha256").update(png).digest("hex").startsWith(key))
      throw Error("Capture mismatch. Run with --fresh.");
  }
  python();
  const vision = json("vision");
  stage("recognize");
  const logic = inspect(g, catalog.rows);
  const combo = combinations(g);
  const controls = selfTest(g, catalog);
  const index = sources(catalog.rows);
  stage("contracts and combinations");
  const { issues, current } = analyze(catalog, sim, logic, combo, vision, prev?.signatures);
  stage("compare");
  if (digest !== fingerprint() || revision !== git("rev-parse", "HEAD"))
    throw Error("Inputs changed during run. Repeat on one revision.");
  const meta = {
    revision,
    digest,
    dirty: git(
      "status",
      "--porcelain",
      "--",
      "src",
      "scripts",
      "objects",
      "adjectives",
      "package*.json",
    ),
    baseline: prev?.revision ?? null,
    date: new Date().toISOString(),
    reuse,
    timings,
    controls,
    peakNodeMB: Math.round(process.resourceUsage().maxRSS / 1024),
    seconds: (Date.now() - started) / 1000,
  };
  save("logic", logic);
  save("combinations", combo);
  save("sources", index);
  publish(root, { catalog, sim, logic, combo, vision, index, issues, meta });
  await verify(root);
  save("baseline", { revision, signatures: current });
  save("cache", { digest });
  console.log("Complete:", root + "/index.html");
} finally {
  await g.server.close();
}
