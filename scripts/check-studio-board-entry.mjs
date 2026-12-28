import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, expect } from "@playwright/test";

const site = new URL(process.env.SITE ?? "http://127.0.0.1:4203/GTFM_Party/");
const alt = process.env.ALT_SITE ? new URL(process.env.ALT_SITE) : site;
const manifest = async (url) =>
  (await fetch(new URL("build.json?entry=" + Date.now(), url))).json();
const base = await manifest(site);
const other = await manifest(alt);
if (process.env.RELEASE_SHA) assert.equal(base.sha, process.env.RELEASE_SHA);
if (process.env.ALT_RELEASE_SHA) assert.equal(other.sha, process.env.ALT_RELEASE_SHA);
assert.equal(other.upstream ?? other.sha, base.upstream ?? base.sha);
const path = process.env.EVIDENCE ?? "test-results/board-entry";
mkdirSync(path, { recursive: true });
const browser = await chromium.launch();
const errors = [];
const link = (p, name) => p.getByRole("link", { name, exact: true });
const press = (p, name) => p.getByRole("button", { name, exact: true });
const code = (p) => p.getByLabel("Room code", { exact: true });
const mode = (p) => p.getByLabel("Room type", { exact: true });
const sizes = [
  [1280, 800],
  [320, 568],
  [568, 320],
  [390, 844],
  [800, 620],
  [1024, 700],
];
const direct = "The Long Estuary";
try {
  const pages = await Promise.all(
    sizes.map(async ([width, height], i) => {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
        isMobile: width < 600,
      });
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(i % 2 ? alt.href : site.href);
      await p.locator("#raceRoom[open]").waitFor();
      return p;
    }),
  );
  console.log("Checking both menus", base.sha, other.sha);
  const [host, tiny, wide, ...others] = pages;
  assert.equal(
    await link(host, direct).count(),
    1,
    "The public board trial must be reachable from the main game",
  );
  for (const [i, p] of pages.entries()) {
    await expect(link(p, direct)).toHaveAttribute("href", "?estuary");
    await expect(mode(p)).toHaveValue("race");
    await p.evaluate(() => document.fonts.ready);
    assert.equal(
      await p
        .locator("#raceRoom")
        .evaluate((n) => n.scrollLeft === 0 && n.scrollWidth <= n.clientWidth + 1),
      true,
    );
    await link(p, direct).click({ trial: true });
    for (const el of [mode(p), link(p, direct)]) assert.ok((await el.boundingBox()).height >= 44);
    if (i < 3) await p.screenshot({ path: path + "/join-" + i + ".png" });
  }
  await link(wide, "Make & Race").click();
  const editAgain = async (p) => {
    await code(p).fill("aßcde");
    await code(p).fill("Aa12cc");
    await expect(code(p)).toHaveValue("Aa12cc");
  };
  await editAgain(wide);
  await link(wide, direct).click();
  await expect(wide.locator("#estuary")).toHaveAttribute("data-phase", "entry");
  await editAgain(wide);
  await press(wide, "Back").click();
  await wide.locator("#raceRoom[open]").waitFor();
  for (const value of ["quick", "estuary"]) {
    await mode(tiny).selectOption(value);
    for (const bad of ["0012", "ABCDEFx", "aßcde", "Aa12cc"]) {
      await code(tiny).fill(bad);
      await code(tiny).press("Enter");
      await expect(code(tiny)).toHaveAttribute("aria-invalid", "true");
      await expect(code(tiny)).toHaveValue(bad);
    }
    if (value === "estuary") await expect(press(tiny, "Watch")).toHaveCount(0);
  }
  await mode(tiny).selectOption("race");
  await expect(code(tiny)).toHaveValue("Aa12cc");
  await expect(press(tiny, "Watch")).toBeVisible();
  await tiny.goto(new URL("?estuary=AAAAAA&estuary=BBBBBB", alt).href);
  await expect(tiny.locator("#estuary")).toHaveAttribute("data-phase", "entry");
  await expect(code(tiny)).toHaveValue("AAAAAA BBBBBB");
  await press(tiny, "Back").click();
  await link(host, direct).click();
  await expect(host.locator("#hint")).toContainText("Pin Ferry");
  await press(host, "Host").click();
  const invite = await host.locator("#invite").innerText();
  const join = async (p, id) => {
    await mode(p).selectOption(id);
    await code(p).fill(" " + invite.toLowerCase() + " ");
    await press(p, "Join").click();
  };
  // A six-letter code alone cannot identify the rules. Exercise the wrong room first.
  await join(wide, "quick");
  await expect(wide.locator(".makerChoices button").first()).toBeEnabled({ timeout: 20000 });
  await expect(code(wide)).toHaveValue(invite);
  await expect(wide.locator(".makerNotice")).toContainText("Estuary trial");
  await expect(host.locator("#occupancy")).toHaveText("1 ready");
  await wide.locator(".makerBack").click();
  await Promise.all(
    [tiny, wide, ...others].map(async (p) => {
      await join(p, "estuary");
      await expect(p.locator("#invite")).toHaveText(invite, { timeout: 22000 });
      await p.locator("#ready").click();
    }),
  );
  await expect(host.locator("#occupancy")).toHaveText("6 ready", { timeout: 20000 });
  assert.deepEqual(
    (await Promise.all(pages.map((p) => p.locator("#estuary").getAttribute("data-seat")))).sort(),
    ["0", "1", "2", "3", "4", "5"],
  );
  for (const [i, p] of pages.entries())
    await expect(p.locator("#estuary")).toHaveAttribute("data-build", i % 2 ? other.sha : base.sha);
  await host.locator("#ready").click();
  await Promise.all(pages.map((p) => expect(p.locator("#lock")).toBeEnabled()));
  assert.deepEqual(errors, []);
  console.log(
    "Six independent seats reached Orders. Wrong mode refused, retained code, both menu routes and sizes passed.",
  );
} finally {
  await browser.close();
}
