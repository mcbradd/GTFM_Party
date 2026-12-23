import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [out, ...archives] = process.argv.slice(2);
assert(out && archives.length);
mkdirSync(out, { recursive: true });
for (const archive of archives) {
  const entries = JSON.parse(gunzipSync(readFileSync(archive)));
  for (const [group, { manifest }] of Object.entries(entries)) {
    assert(/^[a-z0-9-]+$/.test(group));
    writeFileSync(join(out, group + ".json"), JSON.stringify(manifest, null, 2), { flag: "wx" });
  }
}
