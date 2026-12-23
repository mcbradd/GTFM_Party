import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

await R.init();
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { planImport } = await server.ssrLoadModule("/src/chibinauts/product/importPlan.ts");
  const prefix = "gtfm.course-studio.1.";
  const slot = (i) => `${prefix}slot${i}`;
  const pins = `${prefix}pinned`;
  const old = "chibinauts.studio.2.slot0";
  const press = "chibinauts.press.1.";
  const reply = `${press}replyWish`;
  const proof = "gtfm.transfer.1.proof2.3";
  const course = (title) =>
    JSON.stringify({
      title,
      format: "shared-race-link",
      course: `#race=7.${encodeURIComponent("[6,null,[],false,0]")}`,
    });
  const legacy = (seed) =>
    JSON.stringify({ version: "original", land: 0, variant: 0, seed, wooden: false, pieces: [] });
  const input = (...rows) => ({
    format: "GTFM_Party",
    version: 1,
    records: rows.map(([key, kind, raw]) => ({ key, kind, raw })),
  });
  const data = new Map([
    [slot(0), course("A")],
    [pins, '["crate","log"]'],
    [reply, '"drum"'],
    [proof, "[10,30]"],
  ]);
  const storage = { getItem: (key) => data.get(key) ?? null };
  const first = [...data];
  const source = input(
    [old, "scene", course("B")],
    [slot(1), "scene", course("C")],
    ["press-pins", "legacyPins", '["log","bell"]'],
    [reply, "reply", '"bell"'],
    [proof, "proof", "[20,30]"],
  );
  const plan = (choices) => planImport(source, choices, storage);
  const pending = plan({});
  assert.deepEqual(pending.conflicts.map((c) => c.key).sort(), [old, "press-pins", reply].sort());
  assert.equal(pending.conflicts.find((c) => c.key === old).target, slot(0));
  assert.ok(pending.errors.length);
  assert.ok(plan({ [old]: "keep", "press-pins": "both", [reply]: "both" }).errors.length);
  const accepted = plan({ [old]: "both", "press-pins": "both", [reply]: "replace" });
  assert.deepEqual(accepted.errors, []);
  assert.deepEqual([...data], first);
  assert.deepEqual(Object.fromEntries(accepted.changes.map((c) => [c.key, c.after])), {
    [slot(1)]: course("C"),
    [slot(2)]: course("B"),
    [pins]: '["crate","log","bell"]',
    [reply]: '"bell"',
    [proof]: "[10,20,30]",
  });
  for (const change of accepted.changes) assert.equal(change.before, storage.getItem(change.key));
  for (const { key, after } of accepted.changes) data.set(key, after);
  assert.equal(data.get(slot(0)), course("A"));
  assert.deepEqual(planImport(structuredClone(source), {}, storage), {
    changes: [],
    conflicts: [],
    errors: [],
  });
  assert.throws(() => plan({ [old]: "replace" }), /changed/i);
  const original = `${press}slot0`;
  data.set(original, legacy(0));
  data.set(`${press}slot1`, "null");
  const legacyFile = input([original, "legacyScene", legacy(1)]);
  assert.deepEqual(planImport(legacyFile, { [original]: "both" }, storage).changes, [
    { key: `${press}slot1`, before: "null", after: legacy(1) },
  ]);
  for (let i = 0; i < 12; i++) data.set(slot(i), course(String(i)));
  data.set(pins, JSON.stringify(Array.from({ length: 24 }, (_, i) => String(i))));
  const full = input([slot(0), "scene", course("extra")], [pins, "pins", '["ladder"]']);
  const blocked = planImport(full, { [slot(0)]: "both", [pins]: "both" }, storage);
  assert.match(blocked.errors.join(" "), /12/);
  assert.match(blocked.errors.join(" "), /24/);
  assert.deepEqual(planImport(full, { [slot(0)]: "keep", [pins]: "keep" }, storage).changes, []);
  assert.equal(
    planImport(full, { [slot(0)]: "replace", [pins]: "replace" }, storage).changes.length,
    2,
  );
  assert.throws(() =>
    planImport(input(["gtfm.match-seat.ABCDEF", "reply", '"secret"']), {}, storage),
  );
  console.log(
    "H24a collisions, both scene families, pin capacity, archive merge, stale selection and repeat passed",
  );
} finally {
  await server.close();
}
