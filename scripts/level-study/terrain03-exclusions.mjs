// Rebuild the conservative prior-room snapshot from archived receipts and the
// historical evidence directory. Numeric profile filenames exclude both the
// direct number and the enclosing six-turn room.
import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const root = process.argv[2];
if (!root) throw Error("Pass the historical evidence directory");
const docs = new URL("../../docs/level-design/", import.meta.url);
const read = (p) => readFileSync(new URL(p, docs));
const excluded = new Set(JSON.parse(read("initial-01/excluded.json")));
for (const path of [
  "loop-01/evidence/profiles.json",
  "loop-01/extended/profiles.json",
  "loop-02/evidence/profiles.json",
  "loop-03/evidence/profiles.json",
]) {
  for (const p of JSON.parse(read(path))) {
    excluded.add(Math.floor(p / 6));
    if (p < 65536) excluded.add(p);
  }
}
for (const g of Object.values(JSON.parse(read("initial-02/evidence/receipts.json"))))
  for (const n of Object.keys(g.receipts)) excluded.add(+n);
for (const p of [
  "initial-02/trial-70e8660/receipts.json.gz",
  "initial-03/receipts.json.gz",
  "terrain-01/receipts.json.gz",
  "terrain-01/accept-receipts.json.gz",
  "terrain-02/receipts.json.gz",
  "terrain-02/acceptance/receipts.json.gz",
])
  for (const g of Object.values(JSON.parse(gunzipSync(read(p)))))
    for (const n of g.manifest.rooms) excluded.add(n);
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = dir + "/" + e.name;
    if (e.isDirectory()) walk(p);
    else {
      const m = /^(\d+)\.jsonl?(?:\.gz)?$/.exec(e.name);
      if (!m) continue;
      const n = +m[1];
      if (n < 65536) excluded.add(n);
      if (Math.floor(n / 6) < 65536) excluded.add(Math.floor(n / 6));
    }
  }
}
for (const e of readdirSync(root, { withFileTypes: true }))
  if (
    e.isDirectory() &&
    /^(initial-|loop-|pilot-|terrain-|qa$|release-)/.test(e.name) &&
    !e.name.startsWith("terrain-03")
  )
    walk(root + "/" + e.name);
console.log(
  JSON.stringify(
    [...excluded].filter((n) => Number.isInteger(n) && n >= 0 && n < 65536).sort((a, b) => a - b),
  ),
);
