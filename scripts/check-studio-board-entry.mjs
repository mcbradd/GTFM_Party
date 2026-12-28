import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, expect } from "@playwright/test";
import { emulatePad } from "./studio/emulatePad.mjs";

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
  await tiny.addInitScript(emulatePad);
  await tiny.goto(new URL("?quick=ABC&quick=DEF", alt).href);
  await expect(code(tiny)).toHaveValue("ABC DEF");
  await expect(tiny.locator(".makerNotice")).toContainText("six-letter");
  await tiny.goto(new URL("?quick=a%C3%9Fcde", alt).href);
  await expect(code(tiny)).toHaveValue("aßcde");
  await expect(tiny.locator(".makerEntry .padPrompt")).toBeVisible();
  await code(tiny).focus();
  const pulse = async (key) => {
    await tiny.evaluate(async (k) => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      window.padState([k]);
      await frame();
      await frame();
      window.padState([]);
      await frame();
      await frame();
    }, key);
  };
  await pulse(0);
  await expect(tiny.locator("#padKeys")).toBeVisible();
  await pulse(2);
  await pulse(3);
  await expect(code(tiny)).toHaveValue("aßcd");
  await tiny.locator(".makerBack").click();
  await expect(mode(tiny)).toHaveValue("quick");
  await expect(code(tiny)).toHaveValue("aßcd");
  await tiny.reload();
  await expect(code(tiny)).toHaveValue("");
  await tiny.evaluate(() => window.padState(null));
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
    await link(tiny, "Make & Race").click({ trial: true });
    assert.equal(await tiny.evaluate(() => !!document.fullscreenElement), false);
    if (value === "estuary") await expect(press(tiny, "Watch")).toHaveCount(0);
  }
  await mode(tiny).selectOption("race");
  await expect(code(tiny)).toHaveValue("Aa12cc");
  await expect(press(tiny, "Watch")).toBeVisible();
  await tiny.goto(new URL("?estuary=AAAAAA&estuary=BBBBBB", alt).href);
  await expect(tiny.locator("#estuary")).toHaveAttribute("data-phase", "entry");
  await expect(code(tiny)).toHaveValue("AAAAAA BBBBBB");
  await press(tiny, "Back").click();
  const quick = await browser.newPage();
  await quick.goto(new URL("?quick=1", site).href);
  await quick.locator(".makerHost").click();
  const q = await quick.locator(".quickCode").innerText();
  const pickQuick = async (p, action) => {
    await mode(p).selectOption("quick");
    await code(p).fill(q.toLowerCase());
    await press(p, action).click();
  };
  await mode(tiny).selectOption("estuary");
  await code(tiny).fill(q);
  await press(tiny, "Join").click();
  await expect(tiny.locator("#hint")).toContainText("choose Quick", { timeout: 20000 });
  await expect(code(tiny)).toHaveValue(q);
  await press(tiny, "Back").click();
  await expect(code(tiny)).toHaveValue(q);
  await expect(mode(tiny)).toHaveValue("estuary");
  await pickQuick(tiny, "Watch");
  await expect(tiny.locator(".quickSummary")).toContainText("Watching", { timeout: 20000 });
  await pickQuick(wide, "Join");
  await expect(wide.locator(".quickSummary")).toContainText("You · P2", { timeout: 20000 });
  await expect(quick.locator(".quickSummary")).toContainText("2 players · 4 CPU · 1 watching");
  await Promise.all([tiny.goto(alt.href), wide.goto(site.href)]);
  await quick.close();
  console.log("Quick player, watcher, controller editing and mode correction passed");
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
  await expect(mode(wide)).toHaveValue("quick");
  await expect(code(wide)).toHaveValue(invite);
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
