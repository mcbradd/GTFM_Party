import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5192, strictPort: true, hmr: false },
  preview: { port: 4192 },
});
await server.listen();
const browser = await chromium.launch();
try {
  // 0dc15b99 authored start Hz, end Hz, delay ms, release ms and oscillator type.
  const expected = {
    log: [
      [131, 70, 0, 110, "triangle"],
      [98, 39, 80, 170, "triangle"],
    ],
    print: [
      [700, 305, 0, 26, "sine"],
      [175, 41, 36, 96, "triangle"],
      [890, 680, 74, 52, "sine"],
    ],
  };
  for (const style of ["GTFM_Party", "Chibinauts"]) {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/guide-test", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<button id="try">Try</button><output></output>',
      }),
    );
    // A Playwright evaluate call grants transient activation. Run the first
    // request in the page's own startup instead, before any input.
    await page.addInitScript((presentation) => {
      document.addEventListener("DOMContentLoaded", async () => {
        const { preferences } = await import("./src/ui/settings/store.ts");
        const { cue } = await import("./src/chibinauts/art/sound.ts");
        document.documentElement.dataset.presentation = presentation;
        window.apply = (patch) => {
          preferences.preview(patch);
          preferences.apply();
          document.dispatchEvent(new Event("soundSettingsApplied"));
        };
        window.apply({ presentation, master: 0.5, effects: 0.25, music: 0 });
        window.contexts = [];
        window.notes = [];
        window.peaks = [];
        window.AudioContext = class extends AudioContext {
          constructor() {
            super();
            window.contexts.push(this);
          }
          resume() {
            return window.deny ? Promise.reject(Error("denied")) : super.resume();
          }
        };
        const ramps = new WeakMap();
        for (const method of [
          "setValueAtTime",
          "exponentialRampToValueAtTime",
          "linearRampToValueAtTime",
        ]) {
          const original = AudioParam.prototype[method];
          AudioParam.prototype[method] = function (value, time) {
            if (method === "linearRampToValueAtTime") window.peaks.push(value);
            if (!ramps.has(this)) ramps.set(this, []);
            ramps.get(this).push([value, time]);
            return original.call(this, value, time);
          };
        }
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (t) {
          const [[from, at], [to, end]] = ramps.get(this.frequency);
          window.notes.push([from, to, at, end, this.type]);
          return start.call(this, t);
        };
        const sample = () => {
          const status = document.querySelector("output");
          cue(window.kind, status);
          cue(window.kind, status);
        };
        window.kind = "log";
        document.querySelector("button").onclick = sample;
        sample();
        console.log("Guide loaded", navigator.userActivation.isActive);
      });
    }, style);
    const ready = page.waitForEvent("console", {
      predicate: (message) => message.text().startsWith("Guide loaded"),
      timeout: 5000,
    });
    await page.goto(new URL("guide-test", server.resolvedUrls.local[0]).href);
    assert.equal((await ready).text(), "Guide loaded false");
    const trace = () =>
      page.evaluate(() => ({
        states: window.contexts.map((c) => c.state),
        peaks: window.peaks,
        notes: window.notes.map(([from, to, at, end, wave]) => [
          from,
          to,
          Math.round((at - window.notes[0][2]) * 1000),
          Math.round((end - at) * 1000),
          wave,
        ]),
      }));
    assert.deepEqual((await trace()).states, []);
    const button = page.locator("button");
    const caption = page.locator("output");
    for (const [kind, notes] of Object.entries(expected)) {
      await page.evaluate((kind) => {
        window.kind = kind;
        window.notes.length = 0;
        window.peaks.length = 0;
      }, kind);
      await button.click();
      await expect(caption).toContainText(kind === "log" ? /log/i : /cork/i);
      await expect.poll(async () => (await trace()).notes).toEqual(notes);
      assert.deepEqual(
        (await trace()).peaks,
        notes.map(() => 0.073 * 0.5 * 0.25),
      );
      await expect.poll(async () => (await trace()).states.every((s) => s === "closed")).toBe(true);
    }
    const baseline = await trace();
    await page.evaluate(() => {
      window.kind = "log";
      window.apply({ mute: true });
    });
    await button.click();
    await expect(caption).toContainText(/log/i);
    await page.evaluate(() => window.apply({ mute: false, effects: 0, captions: false }));
    await button.click();
    await expect(caption).toBeEmpty();
    assert.deepEqual(await trace(), baseline);
    await page.evaluate(() => {
      window.deny = true;
      window.apply({ effects: 1, captions: true });
    });
    await button.click();
    await expect(caption).toContainText(/log/i);
    await expect.poll(trace).toEqual({ ...baseline, states: [...baseline.states, "closed"] });
    assert.deepEqual(errors, []);
    await page.close();
    console.log("H20 Guide sound passed", style);
  }
} finally {
  await browser.close();
  await server.close();
}
