import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [archive, manifestPath, destination] = process.argv.slice(2);
assert(archive && manifestPath && destination);
const versions = JSON.parse(gunzipSync(readFileSync(archive))),
  manifest = JSON.parse(readFileSync(manifestPath));
for (const hash of [manifest.observer, manifest.geometryCheck]) {
  const { name, base64 } = versions[hash] ?? {};
  assert(
    [
      "terrain02-accept.mjs",
      "terrain02-accept-geometry.mjs",
      "terrain03-native.mjs",
      "terrain03-probe.mjs",
      "terrain03-geometry.mjs",
      "terrain03-contact.mjs",
      "terrain03-accept.mjs",
      "terrain03-accept-geometry.mjs",
      "terrain03-native-contact.mjs",
      "terrain04-accept.mjs",
      "terrain04-geometry.mjs",
      "terrain04-native.mjs",
      "terrain04-native-geometry.mjs",
      "terrain04-extension.mjs",
    ].includes(name),
  );
  const bytes = Buffer.from(base64, "base64");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), hash);
  writeFileSync(join(destination, name), bytes);
}
