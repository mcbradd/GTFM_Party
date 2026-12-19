import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const compiler = new URL("./bin/tsc", import.meta.resolve("typescript/package.json"));
const project = new URL("./worker/tsconfig.json", import.meta.url);
const result = spawnSync(
  process.execPath,
  [fileURLToPath(compiler), "-p", fileURLToPath(project)],
  {
    stdio: "inherit",
  },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
