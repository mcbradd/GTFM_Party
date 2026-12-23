import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bindingNotice,
  runAction,
  runActions,
  runAlternatives,
  runKeys,
  runPrompt,
} from "../../../src/ui/settings/controls.ts";
import {
  createPreferenceStore,
  defaultPreferences as defaults,
} from "../../../src/ui/settings/store.ts";

test("H15a every old run action has an independent non-letter route", () => {
  assert.deepEqual(runActions, [
    "left",
    "right",
    "jump",
    "drop",
    "action",
    "grab",
    "cargo",
    "device",
  ]);
  const keys = runKeys(defaults);
  assert.deepEqual(
    runActions.map((action) => keys[action]),
    [..."adwsefqr"],
  );
  const off = { ...defaults, shortcuts: false };
  for (const action of runActions) {
    assert.equal(runAction(keys[action].toUpperCase(), defaults), action);
    assert.equal(runAction(keys[action], off), undefined);
    assert.ok(runAlternatives[action].length);
    for (const key of runAlternatives[action]) {
      assert.equal(runAction(key, defaults), action);
      assert.equal(runAction(key, off), action);
      assert.ok(runPrompt(action, off).length);
    }
  }
  assert.equal(runPrompt("jump", defaults), "W / ↑ / Space");
  assert.equal(runPrompt("jump", off), "↑ / Space");
  for (const key of [
    "Escape",
    "Tab",
    "Enter",
    "Meta",
    "Ctrl",
    "0",
    "i",
    "J",
    "k",
    "l",
    "Dead",
    "KeyA",
  ]) {
    assert.equal(runAction(key, defaults), undefined);
  }
});

test("H15a V1 remaps normalize case, swap atomically and preserve foreign contexts", () => {
  const custom = {
    ...defaults,
    bindings: {
      "keyboard.run.left": "D",
      "keyboard.run.right": "a",
      "keyboard.run.jump": "9",
      "pad.run.jump": 3,
    },
  };
  assert.equal(bindingNotice(custom), "");
  assert.equal(runAction("a", custom), "right");
  assert.equal(runAction("D", custom), "left");
  assert.equal(runAction("9", custom), "jump");
  assert.equal(runAction("w", custom), undefined);
  assert.equal(runPrompt("left", custom), "D / ←");
  assert.equal(runAction("a", defaults), "left");
});

test("H15a conflicting, reserved and unrecognized saved keys cannot shadow play or navigation", () => {
  for (const bindings of [
    { "keyboard.run.jump": "A" },
    { "keyboard.run.jump": "X", "keyboard.run.left": "x" },
    { "keyboard.run.jump": "j" },
    { "keyboard.run.jump": "0" },
    { "keyboard.run.jump": "Home" },
    { "keyboard.run.jump": "Escape" },
    { "keyboard.run.jump": "Tab" },
    { "keyboard.run.jump": "Enter" },
    { "keyboard.run.jump": "KeyX" },
    { "keyboard.run.jump": "é" },
    { "keyboard.run.exit": "g" },
  ]) {
    const value = JSON.stringify({ ...defaults, bindings, master: 0.4 });
    const store = createPreferenceStore({
      getItem: () => value,
      setItem: () => assert.fail("Unexpected rewrite"),
    });
    assert.equal(store.original.master, 0.4);
    assert.match(bindingNotice(store.original), /default/i);
    assert.deepEqual(runKeys(store.original), runKeys(defaults));
  }
});
