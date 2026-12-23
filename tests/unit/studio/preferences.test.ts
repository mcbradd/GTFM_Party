import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createPreferenceStore,
  defaultPreferences,
  isPreferences,
  type Preferences,
} from "../../../src/ui/settings/store.ts";

function device() {
  const data = new Map<string, string>([["gtfm.map-seed", '{"seed":36,"locked":true}']]);
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  };
}

const custom: Preferences = {
  version: 1,
  master: 0,
  music: 0.35,
  effects: 1,
  mute: true,
  captions: false,
  contrast: true,
  reducedMotion: false,
  textSize: 150,
  bindings: { "keyboard.run.jump": "j", "pad.run.jump": 3 },
  shortcuts: false,
  touchLayout: { mirrored: true, scale: 1.25 },
  presentation: "Chibinauts",
};

test("H12P Apply survives reload, Cancel and confirmed defaults remain reversible", () => {
  const storage = device();
  const store = createPreferenceStore(storage);
  assert.deepEqual(store.original, defaultPreferences);
  assert.equal(store.preview(custom), true);
  assert.deepEqual(store.draft, custom);
  assert.deepEqual(store.original, defaultPreferences);
  assert.equal(storage.data.size, 1);
  assert.equal(store.apply(), true);
  const reload = createPreferenceStore(storage);
  assert.deepEqual(reload.original, custom);
  reload.restoreDefaults(false);
  assert.deepEqual(reload.draft, custom);
  reload.restoreDefaults(true);
  assert.deepEqual(reload.draft, defaultPreferences);
  assert.deepEqual(createPreferenceStore(storage).original, custom);
  reload.cancel();
  assert.deepEqual(reload.draft, custom);
  reload.restoreDefaults(true);
  assert.equal(reload.apply(), true);
  assert.deepEqual(createPreferenceStore(storage).original, defaultPreferences);
});

test("H12P system changes affect unoverridden choices only, including after reload", () => {
  const storage = device();
  let reducedMotion = false;
  const system = () => ({ reducedMotion, contrast: !reducedMotion });
  const store = createPreferenceStore(storage, system);
  assert.equal(store.effective.reducedMotion, false);
  assert.equal(store.effective.contrast, true);
  store.preview({ contrast: true });
  store.apply();
  reducedMotion = true;
  assert.equal(store.effective.reducedMotion, true);
  const reload = createPreferenceStore(storage, system);
  assert.equal(reload.effective.contrast, true);
  reload.restoreDefaults(true);
  assert.equal(reload.effective.contrast, false);
  reload.cancel();
  assert.equal(reload.effective.contrast, true);
});

test("H12N refuse invalid records and patches atomically, including shared rules", () => {
  const store = createPreferenceStore(device());
  assert.ok(isPreferences(custom));
  for (const field of Object.keys(custom)) {
    assert.equal(isPreferences({ ...custom, [field]: undefined }), false, field);
  }
  for (const patch of [
    { version: 2 },
    { master: -0.01 },
    { music: 1.001 },
    { effects: NaN },
    { mute: 1 },
    { captions: null },
    { contrast: "true" },
    { reducedMotion: 0 },
    { textSize: 151 },
    { presentation: "Race" },
    { mapSeed: 36 },
    { shareItems: true },
    { bindings: [] },
    { bindings: { seed: "j" } },
    { bindings: { "pad.run.jump": -1 } },
    { bindings: { "keyboard.run.jump": "" } },
    { touchLayout: { mirrored: true, scale: 0 } },
    { touchLayout: { ...custom.touchLayout, seat: 5 } },
  ]) {
    const candidate = { ...custom, ...patch };
    assert.equal(isPreferences(candidate), false, JSON.stringify(patch));
    assert.equal(store.preview(candidate as Preferences), false);
    assert.deepEqual(store.draft, defaultPreferences);
  }
});

test("H12N preserve damaged or incompatible saves until explicit reset and Apply", () => {
  for (const raw of [
    "{",
    "null",
    "[]",
    '{"version":1}',
    JSON.stringify({ ...custom, version: 2 }),
  ]) {
    const storage = device();
    storage.data.set("gtfm.preferences.1", raw);
    const store = createPreferenceStore(storage);
    assert.deepEqual(store.original, defaultPreferences);
    assert.match(store.notice, /default/i);
    assert.match(store.notice, /session/i);
    store.restoreDefaults(true);
    store.cancel();
    store.preview(custom);
    assert.equal(store.apply(), false);
    assert.deepEqual(store.original, custom);
    assert.equal(storage.getItem("gtfm.preferences.1"), raw);
    store.restoreDefaults(true);
    assert.equal(store.apply(), true);
    assert.equal(createPreferenceStore(storage).notice, "");
  }
});

test("H12N denied reads or full writes preserve session choices and explain persistence", () => {
  for (const denied of [true, false]) {
    const storage = device();
    const store = createPreferenceStore({
      getItem(key) {
        if (denied) throw new Error("blocked");
        return storage.getItem(key);
      },
      setItem() {
        throw new Error("full");
      },
    });
    if (denied) assert.match(store.notice, /session/i);
    store.preview(custom);
    assert.equal(store.apply(), false);
    assert.match(store.notice, /session/i);
    store.preview({ mute: false });
    store.cancel();
    assert.deepEqual(store.draft, custom);
    assert.equal(storage.data.size, 1);
  }
});

test("H12I route consumers share Cancel without mutating the host or five other devices", () => {
  const devices = Array.from({ length: 6 }, device);
  const stores = devices.map((storage) => createPreferenceStore(storage));
  const settings = stores[5];
  const layout = { ...custom.touchLayout };
  settings.preview({ ...custom, touchLayout: layout });
  layout.scale = 0;
  assert.deepEqual(stores[5].draft, custom);
  stores[5].cancel();
  assert.deepEqual(settings.draft, defaultPreferences);
  settings.preview(custom);
  settings.apply();
  for (const storage of devices) {
    assert.equal(storage.getItem("gtfm.map-seed"), '{"seed":36,"locked":true}');
    assert.deepEqual(
      createPreferenceStore(storage).original,
      storage === devices[5] ? custom : defaultPreferences,
    );
  }
});
