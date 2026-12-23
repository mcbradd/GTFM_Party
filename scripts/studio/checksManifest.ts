import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";

// A planning manifest, never an executor. Exact pins cover permissions, guards,
// matrix, actions and multiline shell steps, including changes to trigger filters.
// Review the command classification below before accepting any new digest.
const workflowPins: Record<string, string> = {
  "audit.yml": "a43d247e9eafb691f01e885990669bbdbe97707b034fd9fc99a949c43f09e8cc",
  "boards.yml": "8efbe7648fe8b841cdf035950401f607f8d4ae050f37e5f3a08cbc87ed737431",
  "contributions.yml": "b721fa1c66326250501a82002ab052c030081f3925b04a01df9ee731b603359d",
  "online-match.yml": "d705a929b6e51c3c4bd326796584642c8cd5f30c37f01337e9db6a7526f0484e",
  "pages.yml": "f80e23a425a3ad9f3239e3b7dc26ae9a2bebe6f7543f92771affef1aaaac9d7e",
  "studio.yml": "88e9d6411ce6e928f452de1f790571ba4d94b74ca7de3a8a8dd3e22340d4e380",
};
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

function workflow(file: string) {
  const path = `.github/workflows/${file}`;
  const body = read(path);
  const digest = sha(body);
  assert.equal(digest, workflowPins[file], `Review trigger, job and command changes in ${path}`);
  // Only read the pinned layouts above. Do not try to parse arbitrary YAML.
  const triggers = body.split("\non:\n")[1].split("\npermissions:")[0];
  const keys = (block: string) => Array.from(block.matchAll(/^ {2}([\w-]+):$/gm), (m) => m[1]);
  const commands = Array.from(body.matchAll(/^ {6}(?:- | {2})run: (.+)$/gm), (match) => {
    if (match[1] !== "|") return [match[1]];
    const block = body.slice(match.index + match[0].length + 1).split(/\n(?! {10})/)[0];
    return block.split("\n").map((line) => line.slice(10));
  }).flat();
  return {
    path,
    digest,
    triggers,
    events: keys(triggers),
    jobs: keys(body.split("\njobs:\n")[1]),
    commands,
  };
}

function inventory() {
  const scripts: Record<string, string> = JSON.parse(read("package.json")).scripts;
  assert.equal(
    sha(JSON.stringify(Object.entries(scripts).sort())),
    "50da526f14db78e444b486f8ebf6ecc8bbd52c4b018636bb89966eef601b94db",
    "Review changed npm scripts before selecting gates",
  );
  const files = readdirSync(".github/workflows")
    .filter((name) => /\.ya?ml$/i.test(name))
    .sort();
  assert.deepEqual(files, Object.keys(workflowPins).sort(), "Workflow inventory drift");
  const workflows = Object.fromEntries(files.map((file) => [file, workflow(file)]));
  const commands = [
    ...Object.values(scripts),
    ...Object.values(workflows).flatMap((w) => w.commands),
  ];
  for (const command of commands) {
    for (const [, file] of command.matchAll(/\b(scripts\/[\w./-]+)\b/g)) {
      assert(statSync(file).isFile(), file);
    }
  }
  const studio: Record<string, "live" | "local"> = {};
  for (const file of readdirSync("scripts").sort()) {
    if (!/^check-.*\.mjs$/.test(file)) continue;
    const name = file.match(/^check-studio-([\w-]+)\.mjs$/)?.[1];
    if (!name) {
      assert(
        file === "check-english.mjs" || commands.includes(`node scripts/${file}`),
        `Unclassified check ${file}`,
      );
      continue;
    }
    const script = read(`scripts/${file}`);
    const live = script.includes("process.env.SITE");
    if (live) assert(script.includes("process.env.RELEASE_SHA"), `Unpinned live check ${file}`);
    studio[name] = live ? "live" : "local";
  }
  for (const name of ["admission", "cover", "home", "inspector", "join", "race", "style"]) {
    assert.equal(studio[name], "live", `Missing live check ${name}`);
  }
  assert.equal(studio.display, "local");
  for (const file of ["check-english", "sandbox-online"]) {
    assert(statSync(`scripts/${file}.mjs`).isFile());
  }
  return { scripts, workflows, studio };
}

// Call again with the archived manifest to catch omissions in a supplied plan.
export function checkInventory(expected?: ReturnType<typeof inventory>) {
  const current = inventory();
  if (expected) assert.deepEqual(expected, current, "Checkout does not match command manifest");
  return current;
}
