import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import pkg from "./package.json" with { type: "json" };
import { currentCourseGeneration } from "./src/games/edition/terrain.ts";

type ProductOptions = {
  product?: "GTFM_Party" | "Chibinauts";
  upstream?: string;
  sha?: string;
  rules?: string;
  featureUrl?: string;
  adapter?: string;
  pages?: Record<string, string>;
};

export function gameConfig({
  product = "GTFM_Party",
  upstream,
  sha,
  rules,
  featureUrl,
  adapter,
  pages,
}: ProductOptions = {}) {
  const builtAt = new Date();
  const buildNumber = process.env.GITHUB_RUN_NUMBER
    ? `${process.env.GITHUB_RUN_NUMBER}.${process.env.GITHUB_RUN_ATTEMPT ?? "1"}`
    : `local.${builtAt.getTime()}`;
  const build = {
    product,
    upstream,
    rules,
    featureUrl,
    courseGeneration: currentCourseGeneration,
    version: `${pkg.version}+${buildNumber}`,
    sha:
      sha ||
      process.env.GITHUB_SHA ||
      execSync("git rev-parse --verify HEAD || echo local", { stdio: ["ignore", "pipe", "ignore"] })
        .toString()
        .trim(),
    time: builtAt.toISOString(),
  };
  const adapterModule = "\0game-product";
  return defineConfig({
    base: `/${product}/`,
    define: { __BUILD__: JSON.stringify(build) },
    build: {
      chunkSizeWarningLimit: 1800,
      ...(pages && { rollupOptions: { input: { game: "index.html", ...pages } } }),
    },
    plugins: [
      {
        name: "game-product",
        resolveId(id) {
          if (id === "virtual:game-product") return adapterModule;
        },
        load(id) {
          if (id !== adapterModule) return;
          return adapter
            ? "export { default } from " + JSON.stringify(adapter)
            : "export default {}";
        },
        transformIndexHtml(html, { path }) {
          if (path.endsWith("/index.html")) {
            return html
              .replaceAll("%GAME_PRODUCT%", product)
              .replace(
                "%GAME_HEADING%",
                product === "GTFM_Party" ? "GTFM_<em>Party</em>" : product,
              );
          }
        },
        generateBundle() {
          this.emitFile({ type: "asset", fileName: "build.json", source: JSON.stringify(build) });
          for (const fileName of ["game.webmanifest", "portrait.webmanifest"]) {
            const manifest = JSON.parse(readFileSync("public/" + fileName, "utf8"));
            this.emitFile({
              type: "asset",
              fileName,
              source: JSON.stringify({ ...manifest, name: product }),
            });
          }
        },
      },
    ],
  });
}
