// Local compatibility fixture. The published wrapper reads the checked upstream pin.
import { execFileSync } from "node:child_process";
import { gameConfig } from "../../vite.shared.ts";

export default gameConfig({
  product: "Chibinauts",
  upstream: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  sha: "1234567890123456789012345678901234567890",
  adapter: "/src/chibinauts/product/adapter.ts",
  featureUrl: "?features",
});
