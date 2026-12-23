import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

const server = process.env.SITE
  ? null
  : await createServer({
      server: { host: "127.0.0.1", port: 5192, strictPort: true, hmr: false },
      preview: { port: 4192 },
    });
await server?.listen();
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (process.env.RELEASE_SHA) {
    const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
    assert.equal(sha, process.env.RELEASE_SHA);
  }
  const bundle =
    process.env.RELEASE_SHA &&
    page.waitForResponse((response) => /\/assets\/party-[\w-]+\.js$/.test(response.url()));
  // Observe the real output buses and oscillator starts. Reject or delay only
  // the resume call in the negative cases.
  await page.addInitScript(() => {
    window.audioTrace = { contexts: [], started: 0, buses: [] };
    const trace = window.audioTrace;
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args);
        trace.contexts.push(this);
      }
      resume() {
        if (trace.deny) return Promise.reject(new Error("Test playback refusal"));
        if (trace.delay)
          return new Promise((resolve) => {
            trace.resolve = resolve;
          });
        return super.resume();
      }
    };
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...args) {
      if (this instanceof GainNode && args[0] === this.context.destination) trace.buses.push(this);
      return connect.apply(this, args);
    };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      trace.started++;
      return start.apply(this, args);
    };
  });
  const trace = () =>
    page.evaluate(() => ({
      contexts: window.audioTrace.contexts.map((c) => c.state),
      started: window.audioTrace.started,
      buses: window.audioTrace.buses.map((b) => b.gain.value),
    }));
  const empty = { contexts: [], started: 0, buses: [] };
  await page.goto(site.href);
  if (bundle) assert.ok((await (await bundle).text()).includes(process.env.RELEASE_SHA));
  const open = () => page.locator("#homeSettings").tap();
  await open();
  const settings = page.locator("#displaySettings");
  const button = (name) => settings.getByRole("button", { name, exact: true });
  const slider = (name) => settings.getByRole("slider", { name, exact: true });
  const mute = settings.getByLabel("Mute", { exact: true });
  const captions = settings.getByLabel("Captions", { exact: true });
  const preview = settings.locator(".soundSettings p");
  for (const name of ["Master", "Music", "Effects"]) await expect(slider(name)).toHaveValue("100");
  await expect(mute).not.toBeChecked();
  await expect(captions).toBeChecked();

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    await page.reload();
    await open();
    await settings.getByLabel("Menu text size").selectOption("150");
    await expect(button("Apply")).toBeInViewport({ ratio: 1 });
    await expect(button("Cancel")).toBeInViewport({ ratio: 1 });
    assert.ok(await settings.evaluate((el) => el.scrollWidth <= el.clientWidth));
    for (const input of await settings
      .locator(".soundSettings input, .soundSettings button")
      .all()) {
      const { width, height } = await input.boundingBox();
      assert.ok(width >= 44 && height >= 44);
      await input.click({ trial: true });
    }
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.reload();
  await open();
  await slider("Master").fill("50");
  await slider("Music").fill("25");
  await slider("Effects").fill("75");
  assert.deepEqual(await trace(), empty);
  await button("Try music").tap();
  await expect(preview).toContainText("Race started");
  await expect.poll(trace).toEqual({ contexts: ["running"], started: 5, buses: [0.125, 0.375] });
  await slider("Music").press("Home");
  await button("Try music").tap();
  await expect(preview).toContainText("Muted");
  await button("Try effects").tap();
  await expect(preview).toContainText("Bell rings");
  await expect.poll(trace).toEqual({ contexts: ["running"], started: 7, buses: [0, 0.375] });
  await captions.uncheck();
  await expect(preview).toBeEmpty();
  await mute.check();
  await button("Try effects").tap();
  await expect(preview).toHaveText("Muted");
  await expect.poll(trace).toMatchObject({ contexts: ["closed"], started: 7 });
  await button("Cancel").tap();
  await open();
  await expect(slider("Master")).toHaveValue("100");
  await expect(mute).not.toBeChecked();
  await expect(captions).toBeChecked();
  await page.evaluate(() => {
    window.audioTrace.deny = true;
  });
  await button("Try effects").tap();
  await expect(preview).toHaveText("Playback unavailable · Bell rings");
  await expect.poll(trace).toMatchObject({ contexts: ["closed", "closed"], started: 7 });
  await page.evaluate(() => {
    window.audioTrace.deny = false;
    window.audioTrace.delay = true;
  });
  await button("Try music").tap();
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await page.evaluate(() => window.audioTrace.resolve());
  await expect.poll(trace).toMatchObject({ contexts: ["closed", "closed", "closed"], started: 7 });

  await open();
  await slider("Master").fill("50");
  await slider("Music").fill("25");
  await slider("Effects").fill("75");
  await mute.check();
  await button("Apply").tap();
  await page.reload();
  await open();
  await expect(slider("Master")).toHaveValue("50");
  await expect(slider("Music")).toHaveValue("25");
  await expect(slider("Effects")).toHaveValue("75");
  await expect(mute).toBeChecked();
  await button("Restore sound defaults").click();
  await button("Back").click();
  await expect(mute).toBeChecked();
  await button("Restore sound defaults").click();
  await button("Restore").click();
  await expect(mute).not.toBeChecked();
  await expect(slider("Master")).toHaveValue("100");
  await button("Cancel").tap();
  await page.locator("#soloRace").tap();
  const caption = page.locator("#soundCaption");
  await expect(caption).toContainText("Race started");
  await expect(caption).toBeInViewport();
  await expect(page.locator("#sound")).toHaveText("Muted");
  await expect(page.locator("time")).toHaveText(/^↑/);
  assert.deepEqual(await trace(), empty);

  await page.goto(site.href);
  await open();
  await mute.uncheck();
  await captions.uncheck();
  await button("Apply").tap();
  await page.locator("#soloRace").tap();
  await expect(page.locator("time")).toHaveText(/^↑/);
  await expect.poll(trace).toMatchObject({ contexts: ["running"], buses: [0.125, 0.375] });
  assert.ok((await trace()).started >= 5);
  await expect(caption).toBeEmpty();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(trace).toMatchObject({ contexts: ["closed"] });
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(trace).toMatchObject({ contexts: ["closed"] });
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect.poll(trace).toMatchObject({ contexts: ["closed"] });
  await expect(caption).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "H13",
    process.env.RELEASE_SHA ?? site.href,
    "sound preview, denied/delayed playback, defaults, mute, race cue and cleanup passed",
  );
} finally {
  await browser.close();
  await server?.close();
}
