// Run only against a clean product checkout. Do not run candidate code in the push job.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const pin = ".github/release/upstream";
const base = readFileSync(pin, "utf8").trim();
const next = process.argv[2];
for (const revision of [base, next]) assert.match(revision, /^[0-9a-f]{40}$/);
assert.equal(git("status", "--porcelain"), "", "Use a clean checkout");
if (next !== base) {
  // The previous upstream commit need not be an ancestor of the product branch.
  git("merge-base", "--is-ancestor", base, next);
  const owned = [
    ".github",
    ".gitattributes",
    ".gitmodules",
    ".gitignore",
    ".npmrc",
    "src/chibinauts",
    "public/chibinauts",
    "tests/chibinauts",
    "AGENTS.md",
    "README.md",
    "index.html",
    "vite.config.ts",
  ];
  const changes = execFileSync(
    "git",
    [
      "diff",
      "--no-renames",
      "--binary",
      "--full-index",
      base,
      next,
      "--",
      ".",
      ...owned.map((path) => ":(exclude,icase,literal)" + path),
    ],
    { maxBuffer: 128 * 1024 * 1024 },
  );
  if (changes.length) {
    execFileSync("git", ["apply", "--index", "--3way", "--whitespace=nowarn", "-"], {
      input: changes,
      stdio: ["pipe", "inherit", "inherit"],
    });
  }
  // A renamed parent must not bypass the protected paths.
  git("diff", "--cached", "--exit-code", "--", ...owned);
  writeFileSync(pin, next + "\n");
  git("add", "--", pin);
  // Deterministic identity so a fresh, isolated writer can reproduce the tested commit.
  const latest = Math.max(
    ...[next, "HEAD"].map((sha) => Number(git("show", "-s", "--format=%ct", sha))),
  );
  const timestamp = new Date((latest + 1) * 1000).toISOString();
  for (const role of ["AUTHOR", "COMMITTER"]) {
    process.env["GIT_" + role + "_NAME"] = "github-actions[bot]";
    process.env["GIT_" + role + "_EMAIL"] = "41898282+github-actions[bot]@users.noreply.github.com";
    process.env["GIT_" + role + "_DATE"] = timestamp;
  }
  git("commit", "-m", "Sync GTFM_Party main at " + next);
}
console.log(git("rev-parse", "HEAD"));
