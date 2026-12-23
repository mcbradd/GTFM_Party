import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

// Restore an exact historical observer into a disposable source checkout.
const [archive, manifestPath, destination] = process.argv.slice(2);
assert(archive && manifestPath && destination);
const versions = JSON.parse(gunzipSync(readFileSync(archive)));
const manifest = JSON.parse(readFileSync(manifestPath));
for (const hash of [manifest.observer, manifest.geometryCheck]) {
  const { name, base64 } = versions[hash] ?? {};
  assert(
    [
      "terrain02-probe.mjs",
      "terrain02-geometry.mjs",
      "terrain02-accept.mjs",
      "terrain02-accept-geometry.mjs",
    ].includes(name),
  );
  const bytes = Buffer.from(base64, "base64");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), hash);
  writeFileSync(join(destination, name), bytes);
}
