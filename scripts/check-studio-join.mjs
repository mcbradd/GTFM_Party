import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: { host: "127.0.0.1", port: 4181, strictPort: true },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const engine = process.env.WEBKIT === "1" ? webkit : chromium;
const browser = await engine.launch();
async function checkEditor() {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    // Desktop WebKit supports fullscreen. The mobile emulation cannot expose this bug.
    isMobile: engine !== webkit,
  });
  page.setDefaultTimeout(5000);
  const peers = [];
  await page.routeWebSocket(/.*/, (socket) => {
    peers.push(socket.url());
  });
  await page.route(/peerjs.*\/id\?/, (route) => route.fulfill({ body: "editor-test" }));
  const code = page.getByLabel("Room code");
  const join = page.getByRole("button", { name: "Join", exact: true });
  const watch = page.getByRole("button", { name: "Watch", exact: true });
  const form = page.locator("#raceRoom form");
  await page.goto(site.href);
  if (await page.evaluate(() => typeof RTCPeerConnection === "undefined")) {
    // Windows WebKit can run standalone games but has no peer transport.
    await page.getByText(/WebRTC/).waitFor();
    assert.equal(await join.count(), 0);
    assert.equal(await watch.count(), 0);
    await page.goto(new URL("?online&action=join&code=0012", site).href);
    assert.equal(await code.inputValue(), "0012");
    assert.equal(await code.isEditable(), false);
    await code.press("Enter");
    await page.getByRole("link", { name: "Make & Race", exact: true }).click();
    await page.locator(".makerSolo").waitFor();
    assert.deepEqual(peers, []);
    console.log("H02", sha, "no WebRTC, draft retained and standalone menu still usable");
    return;
  }
  for (const mode of ["quick", "estuary", "race"]) {
    await page.locator("#roomMode").selectOption(mode);
    await code.fill("abc12c");
    await code.press("Enter");
    assert.equal(await code.getAttribute("aria-invalid"), "true");
    await page.getByRole("link", { name: "Make & Race", exact: true }).click({ trial: true });
    assert.equal(await page.evaluate(() => !!document.fullscreenElement), false);
  }
  for (const value of ["ABCDEFG", "ABCDE1", "ABCDß", "a bcdef", "00012", "0012"]) {
    await code.fill("");
    await page.keyboard.insertText(value);
    assert.equal(await code.inputValue(), value);
    await (value === "0012" || value === "ABCDß" ? watch : join).tap();
    assert.ok(await form.isVisible());
    await page.getByRole("link", { name: "Make & Race", exact: true }).click({ trial: true });
    assert.equal(await page.evaluate(() => !!document.fullscreenElement), false);
    assert.equal(await code.inputValue(), value);
    assert.ok(await code.evaluate((el) => el === document.activeElement));
    assert.equal(await code.getAttribute("aria-invalid"), "true");
  }
  for (const value of ["abc%0Adef", "abc%0Ddef", "00%0A12", "ABCDEF&code=ABCXYZ"]) {
    await page.goto(new URL(`?online&action=join&code=${value}`, site).href);
    await page.locator("#raceRoom").waitFor();
    assert.ok(await form.isVisible(), "Ambiguous code started a room");
    assert.equal(await code.getAttribute("aria-invalid"), "true");
  }
  assert.deepEqual(peers, []);
  for (const [draft, expected] of [
    ["  AbXdEf  ", "ABCDEF"],
    [" 0012 ", "0012"],
  ]) {
    await code.fill(draft);
    if (expected === "ABCDEF") {
      await code.evaluate((el) => el.setSelectionRange(4, 5));
      await page.keyboard.insertText("C");
    }
    await join.tap();
    await form.waitFor({ state: "hidden" });
    assert.equal(await code.inputValue(), expected);
    await page.goto(new URL(`?online&action=join&code=%20${expected.toLowerCase()}%20`, site).href);
    await page.locator("#raceRoom").waitFor();
    await form.waitFor({ state: "hidden" });
    assert.equal(await code.inputValue(), expected);
    await page.goto(site.href);
  }
  console.log("H06a", sha, "whole input, correction, Watch rejection, padded invitations passed");
}
try {
  await checkEditor();
} finally {
  await browser.close();
  await server?.close();
}
