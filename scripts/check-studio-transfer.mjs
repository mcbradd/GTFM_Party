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
  const load = (name) => server.ssrLoadModule(`/src/${name}.ts`);
  const { exportTransfer, previewTransfer, transferLimit } = await load(
    "chibinauts/product/transfer",
  );
  const { courseHash } = await load("games/edition/raceLink");
  const { defaultPreferences } = await load("ui/settings/store");
  const scene = {
    format: "shared-race-link",
    course: courseHash([6, null, []], false, 0, 7),
    title: "Test scene",
  };
  // 0dc15b99 Studio fixture with optional last editor from 72a2f77.
  const composition = {
    land: 0,
    variant: 0,
    seed: 1,
    wooden: true,
    version: "original",
    pieces: [{ phrase: "tiny crate", x: 250, y: 110, author: 0, facing: 1, editor: 5 }],
  };
  const slot = "gtfm.course-studio.1.slot0";
  const press = "chibinauts.press.1.";
  const archive = "gtfm.transfer.1.proof7.5";
  const token = "0123456789abcdef".repeat(2);
  const settings = {
    ...defaultPreferences,
    music: 0.9,
    presentation: "Chibinauts",
    bindings: { "keyboard.run.jump": "j" },
  };
  const data = new Map(
    Object.entries({
      [slot]: scene,
      "chibinauts.studio.2.slot11": scene,
      [`${press}slot1`]: composition,
      [`${press}slot3`]: null,
      [`${press}book0.0`]: { version: "original", solutions: [["tiny crate"], []] },
      [`${press}book7.5`]: {
        version: "7ff34f007bb4b1a1",
        solutions: [{ signature: '[["held"],[]]', actions: ["held"], used: [] }],
      },
      [`${press}replyWish`]: "tiny crate",
      [`${press}replySwap`]: "iron ladder",
      [`${press}replyFoil`]: "floating drum",
      "gtfm.course-studio.1.pinned": ["ladder", "brick"],
      "press-pins": ["brick", "plank"],
      "gtfm.preferences.1": settings,
      "chibinauts.fieldbook.2.proof7.5": [12, 36],
      "chibinauts.studio.2.proof7.5": [9, 12],
      [archive]: [8, 12],
      "gtfm.match-seat.ABCDEF": token,
      "gtfm.map-seed": { seed: 999, locked: true },
      "other.secret": token,
    }).map(([key, value]) => [key, JSON.stringify(value, null, 2)]),
  );
  const before = [...data];
  const store = {
    getItem(key) {
      assert.doesNotMatch(key, /secret|seat|map-seed/);
      return data.get(key) ?? null;
    },
    setItem() {
      assert.fail("Preview wrote to storage");
    },
  };
  const bytes = exportTransfer(store);
  assert.ok(!bytes.includes(token));
  const { records, version, format } = previewTransfer(bytes);
  assert.equal(version, 1);
  assert.equal(format, "GTFM_Party");
  assert.deepEqual(
    records.map((r) => r.kind).sort(),
    [
      "scene",
      "scene",
      "legacyScene",
      "note",
      "note",
      "reply",
      "reply",
      "reply",
      "pins",
      "legacyPins",
      "preferences",
      "proof",
    ].sort(),
  );
  for (const row of records) {
    if (row.kind === "proof") {
      assert.equal(row.key, archive);
      assert.deepEqual(JSON.parse(row.raw), [8, 9, 12, 36]);
    } else assert.equal(row.raw, data.get(row.key));
  }
  const restored = new Map(records.map((r) => [r.key, r.raw]));
  assert.deepEqual(
    previewTransfer(exportTransfer({ getItem: (k) => restored.get(k) ?? null })).records,
    records,
  );
  const file = (rows) => JSON.stringify({ format, version, records: rows });
  const record = (key, kind, value) => ({ key, kind, raw: JSON.stringify(value) });
  // The current shared admission path also accepts replay generations 4 and 5.
  for (let generation = 4; generation <= 11; generation++) {
    const course = courseHash([6, null, []], false, 0, generation);
    const rows = [record(slot, "scene", { ...scene, course })];
    assert.deepEqual(previewTransfer(file(rows)).records, rows);
  }
  const full = new Map();
  for (let i = 0; i < 12; i++) {
    full.set(`gtfm.course-studio.1.slot${i}`, JSON.stringify(scene));
    full.set(`chibinauts.studio.2.slot${i}`, JSON.stringify(scene));
    full.set(`${press}slot${i}`, JSON.stringify(composition));
  }
  for (let station = 0; station < 8; station++) {
    for (let task = 0; task < 6; task++) {
      const id = `${station}.${task}`;
      full.set(`${press}book${id}`, data.get(`${press}book0.0`));
      full.set(`chibinauts.fieldbook.2.proof${id}`, "[14,16]");
    }
  }
  full.set(
    "gtfm.course-studio.1.pinned",
    JSON.stringify(Array.from({ length: 24 }, (_, i) => `pin ${i}`)),
  );
  const batch = previewTransfer(exportTransfer({ getItem: (key) => full.get(key) ?? null }));
  assert.equal(batch.records.length, full.size);
  assert.equal(batch.records.filter((r) => r.kind === "proof").length, 48);
  for (const invalid of [
    "{",
    "null",
    " ".repeat(transferLimit + 1),
    JSON.stringify({ format, version: 2, records }),
    JSON.stringify({ format, version, records, token }),
    file([records[0], records[0]]),
    file([{ ...records[0], secret: token }]),
    file([{ ...records[0], raw: "{" }]),
    ...[
      record("gtfm.match-seat.ABCDEF", "reply", token),
      record(slot, "scene", { ...scene, token }),
      record(slot, "scene", { ...scene, title: token }),
      record(slot, "scene", { ...scene, course: "#race=11.%" }),
      record(slot, "scene", { ...scene, course: courseHash([6, null, []], false, 0, 12) }),
      record(slot, "scene", {
        ...scene,
        course: courseHash([6, null, [["tiny crate", -999, 15]]], false, 0, 7),
      }),
      record(`${press}slot0`, "legacyScene", { ...composition, land: 8 }),
      record(`${press}slot0`, "legacyScene", {
        ...composition,
        pieces: [{ ...composition.pieces[0], author: 6 }],
      }),
      record(`${press}slot12`, "legacyScene", composition),
      record(`${press}book0.0`, "note", {
        version: "original",
        solutions: [{ actions: ["held"] }],
      }),
      record(`${press}replyWish`, "note", "crate"),
      record("gtfm.preferences.1", "preferences", { ...settings, version: 2 }),
      record("gtfm.preferences.1", "preferences", { ...settings, master: 1.01 }),
      record(
        "gtfm.course-studio.1.pinned",
        "pins",
        Array.from({ length: 25 }, (_, i) => String(i)),
      ),
      record("press-pins", "legacyPins", ["x", "x"]),
      record(archive, "proof", [1, 0]),
      record(archive, "proof", [2, 1]),
      record("chibinauts.fieldbook.2.proof7.5", "proof", [1]),
    ].map((row) => file([row])),
  ])
    assert.throws(() => previewTransfer(invalid));
  assert.deepEqual([...data], before);
  assert.throws(() =>
    exportTransfer({
      getItem() {
        throw Error("denied");
      },
    }),
  );
  data.set(slot, "{");
  assert.throws(() => exportTransfer(store));
  console.log(
    "H23 export, preview, original bytes, 8 race generations, archived ticks and refusal checks passed",
  );
} finally {
  await server.close();
}
