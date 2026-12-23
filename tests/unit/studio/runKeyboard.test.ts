import assert from "node:assert/strict";
import test from "node:test";
import { runKeyboard } from "../../../src/ui/input/runKeyboard.ts";
import { defaultPreferences } from "../../../src/ui/settings/schema.ts";

const changed = {
  ...defaultPreferences,
  bindings: { "keyboard.run.jump": "z", "keyboard.run.action": "p" },
};
const key = (key: string, code: string) => ({
  key,
  code,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  repeat: false,
  isComposing: false,
  shiftKey: false,
});

test("H15b keep independent physical sources across a layout-aware remap", () => {
  const pad = runKeyboard();
  assert(!pad.down(key("w", "KeyW"), changed, true));
  assert(pad.down(key("z", "KeyY"), changed, true));
  assert.equal(pad.sample(), 4);
  assert(pad.down(key("ArrowUp", "ArrowUp"), changed, true));
  assert(pad.up("KeyY"));
  assert.equal(pad.sample(), 4);
  assert(pad.up("ArrowUp"));
  assert.equal(pad.sample(), 0);
  assert(pad.down(key("P", "KeyP"), changed, true));
  assert(pad.up("KeyP"));
  assert.equal(pad.sample(), 16);
  assert.equal(pad.sample(), 0);
});

test("H15b reset and input cancellation quarantine held keys until fresh press", () => {
  const pad = runKeyboard();
  const event = key("z", "KeyZ");
  assert(pad.down(event, changed, true));
  pad.clear();
  for (const flag of ["repeat", "isComposing", "ctrlKey", "metaKey", "altKey"]) {
    assert(!pad.down({ ...event, [flag]: true }, changed, true));
    assert.equal(pad.sample(), 0);
  }
  const off = { ...changed, shortcuts: false };
  assert(!pad.down(event, off, true));
  assert(pad.down(key("Home", "Home"), off, true));
  assert.equal(pad.sample(), 16);
  assert(pad.up("Home"));
  assert.equal(pad.sample(), 0);
  assert(pad.down({ ...key("PageDown", "PageDown"), shiftKey: true }, off, true));
  assert.equal(pad.sample(), 1 << 20);
  assert.equal(pad.sample(), 0);
});

test("H15b only held movement carries through Ready and device cycling stays a pulse", () => {
  const pad = runKeyboard();
  assert(pad.down(key("r", "KeyR"), changed, false));
  assert(pad.down(key("d", "KeyD"), changed, false));
  assert.equal(pad.sample(), 130);
  assert(pad.up("KeyR"));
  assert.equal(pad.sample(), 2);
  pad.clear();
  assert(pad.down(key("r", "KeyR"), changed, true));
  assert.equal(pad.sample(), 128);
  assert.equal(pad.sample(), 0);
});
