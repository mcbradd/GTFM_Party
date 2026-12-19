import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import assert from "node:assert/strict";

const cwd = mkdtempSync(join(tmpdir(), "chibinauts-sync-"));
const options = { cwd, encoding: "utf8", stdio: "pipe" };
const git = (...args) => execFileSync("git", args, options).trim();
const sync = (sha) =>
  execFileSync(process.execPath, [resolve(".github/release/sync.mjs"), sha], options).trim();
function write(path, value) {
  mkdirSync(dirname(join(cwd, path)), { recursive: true });
  writeFileSync(join(cwd, path), value + "\n");
}
function commit(message) {
  git("add", ".");
  git("commit", "-m", message);
  return git("rev-parse", "HEAD");
}
try {
  git("init", "-b", "main");
  git("config", "user.name", "Release test");
  git("config", "user.email", "test@example.invalid");
  git("config", "core.autocrlf", "false");
  const owned = [
    "index.html",
    "src/chibinauts/art/hero.svg",
    ".github/workflows/pages.yml",
    "tests/chibinauts/test.ts",
    "public/chibinauts/badge.svg",
  ];
  const shared = "src/core/raceScores.ts";
  write(shared, "before");
  const base = commit("Base");
  for (const path of owned) write(path, "upstream");
  write(shared, "after");
  const next = commit("Upstream advance");
  git("switch", "-c", "product", base);
  for (const path of owned) write(path, "product");
  write(".github/release/upstream", base);
  const product = commit("Product");
  const target = sync(next);
  assert.equal(sync(next), target);
  assert.equal(git("show", "HEAD:" + shared), "after");
  for (const path of owned) assert.equal(git("show", "HEAD:" + path), "product");
  assert.equal(readFileSync(join(cwd, ".github/release/upstream"), "utf8").trim(), next);
  assert.throws(() => sync(base)); // upstream rewind
  git("switch", "--detach", product);
  assert.equal(sync(next), target); // promotion can reproduce the exact staged build
  git("switch", "product");
  git("switch", "--detach", product);
  write(shared, "conflicting local change");
  assert.throws(() => sync(next)); // uncommitted files
  const local = commit("Conflict");
  assert.throws(() => sync(next));
  assert.equal(git("rev-parse", "HEAD"), local);
  console.log("Protected paths, shared code, deterministic promotion and conflict stops passed");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
