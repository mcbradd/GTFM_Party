import assert from "node:assert/strict";
import test from "node:test";
import { cue, silence } from "../../src/games/gtfm_party/sound.ts";

test("cues are opt-in and mute stops active and scheduled notes", (t) => {
  const starts: number[] = [];
  const stops: number[] = [];
  let contexts = 0;
  let closes = 0;
  const gain = {
    gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
    connect() {},
    disconnect() {},
  };
  class FakeContext {
    currentTime = 1;
    destination = {};
    constructor() {
      contexts++;
    }
    resume() {
      return Promise.resolve();
    }
    close() {
      closes++;
      return Promise.resolve();
    }
    createGain() {
      return gain;
    }
    createOscillator() {
      return {
        frequency: { value: 0 },
        connect: () => gain,
        disconnect() {},
        start: (time: number) => starts.push(time),
        stop: (time = 0) => stops.push(time),
      };
    }
  }
  const original = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
  Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: FakeContext });
  t.after(() => {
    silence();
    if (original) Object.defineProperty(globalThis, "AudioContext", original);
    else Reflect.deleteProperty(globalThis, "AudioContext");
  });
  cue("place", false);
  assert.equal(contexts, 0);
  cue("win", true);
  assert.equal(contexts, 1);
  assert.ok(starts.some((time) => time > 1));
  silence();
  assert.equal(closes, 1);
  assert.equal(stops.filter((time) => time === 0).length, starts.length);
  cue("go", false);
  assert.equal(contexts, 1);
});
