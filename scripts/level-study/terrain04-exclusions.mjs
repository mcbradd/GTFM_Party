import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

// Run once before drawing, then retain the resulting exclusion snapshot.
const root = process.argv[2];
if (!root) throw new Error("Pass the historical evidence directory");
const docs = new URL("../../docs/level-design/", import.meta.url);
const read = (p) => readFileSync(new URL(p, docs));
const excluded = new Set(JSON.parse(read("terrain-03/prior-rooms.json")));
for (const p of [
  "terrain-03/evidence/study.receipts.json.gz",
  "terrain-03/evidence/diagnostic-v11.receipts.json.gz",
  "terrain-03/evidence/contact-v11.receipts.json.gz",
]) {
  for (const group of Object.values(JSON.parse(gunzipSync(read(p)))))
    for (const room of group.manifest.rooms) excluded.add(room);
}
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      const m = /^(\d+)\.jsonl?(?:\.gz)?$/.exec(e.name);
      if (!m) continue;
      const n = Number(m[1]);
      if (n < 65536) excluded.add(n);
      if (Math.floor(n / 6) < 65536) excluded.add(Math.floor(n / 6));
    }
  }
}
for (const e of readdirSync(root, { withFileTypes: true }))
  if (
    e.isDirectory() &&
    /^(initial-|loop-|pilot-|terrain-|qa$|release-)/.test(e.name) &&
    !e.name.startsWith("terrain-04")
  )
    walk(join(root, e.name));
console.log(
  JSON.stringify(
    [...excluded].filter((n) => Number.isInteger(n) && n >= 0 && n < 65536).sort((a, b) => a - b),
  ),
);
