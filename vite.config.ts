import { execSync } from "node:child_process";

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { defineConfig, parseSync } from "vite";
import pkg from "./package.json" with { type: "json" };

// Replays depend on the shared simulation and word data. Cosmetic and documentation
// releases should not invalidate a workshop slot or a Fieldbook solution.
function rulesVersion() {
  const hash = createHash("sha256");
  const files = new Set(["src/chibinauts/journey.ts"]);
  for (const root of ["objects", "adjectives"]) {
    for (const name of readdirSync(root).sort()) {
      if (name.endsWith(".json")) files.add(posix.join(root, name));
    }
  }
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  hash.update(lock.packages["node_modules/@dimforge/rapier2d-deterministic-compat"].version);
  for (const name of files) {
    const source = readFileSync(name, "utf8").replaceAll("\r\n", "\n");
    hash.update(name).update("\0").update(source).update("\0");
    if (!name.endsWith(".ts")) continue;
    const parsed = parseSync(name, source).module;
    const links = [...parsed.staticImports, ...parsed.staticExports.flatMap((e) => e.entries)];
    for (const { moduleRequest } of links) {
      const path = moduleRequest?.value;
      if (path?.startsWith(".")) {
        files.add(posix.join(posix.dirname(name), posix.extname(path) ? path : `${path}.ts`));
      }
    }
  }
  return hash.digest("hex").slice(0, 16);
}

const builtAt = new Date();
const buildNumber = process.env.GITHUB_RUN_NUMBER
  ? `${process.env.GITHUB_RUN_NUMBER}.${process.env.GITHUB_RUN_ATTEMPT ?? "1"}`
  : `local.${builtAt.getTime()}`;
const build = {
  rules: rulesVersion(),
  upstream: readFileSync(".github/release/upstream", "utf8").trim(),
  version: `${pkg.version}+${buildNumber}`,
  sha:
    process.env.PRODUCT_SHA ||
    execSync("git rev-parse --verify HEAD || echo local", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim(),
  time: builtAt.toISOString(),
};
export default defineConfig({
  base: "/Chibinauts/",
  define: { __BUILD__: JSON.stringify(build) },
  build: { chunkSizeWarningLimit: 1800 },
  plugins: [
    {
      name: "build-info",
      generateBundle() {
        this.emitFile({ type: "asset", fileName: "build.json", source: JSON.stringify(build) });
      },
    },
  ],
});
