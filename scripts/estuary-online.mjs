import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, expect } from "@playwright/test";

const out = process.env.EVIDENCE ?? "test-results/estuary";
mkdirSync(out, { recursive: true });
const site = process.env.SITE ?? "http://127.0.0.1:4186/GTFM_Party/";
const build = await (await fetch(new URL("build.json", site))).json();
if (process.env.RELEASE_SHA) assert.equal(build.sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
const failures = [];
const button = (p, name) => p.getByRole("button", { name, exact: true });
const sizes = [
  [1280, 760],
  [320, 568],
  [568, 320],
  [390, 844],
  [800, 600],
  [1024, 720],
];
const url = (code) => new URL("?estuary=" + code, site).href;
const trials = [];
async function play(pivot) {
  const pages = await Promise.all(
    sizes.map(async ([width, height]) => {
      const p = await browser.newPage({ viewport: { width, height } });
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => failures.push(e.message));
      return p;
    }),
  );
  const [host, ...guests] = pages;
  try {
    await host.goto(url(""));
    await button(host, "Host").click();
    await expect(host.locator("#invite")).toHaveText(/^[A-Z]{6}$/);
    const code = await host.locator("#invite").innerText();
    await Promise.all(
      guests.map(async (p) => {
        await p.goto(url(code));
        await button(p, "Ready").click();
      }),
    );
    await expect(host.locator("#occupancy")).toHaveText("6 ready");
    const seats = [];
    for (const p of pages) {
      const frame = p.locator("#estuary");
      await expect(frame).toHaveAttribute("data-build", build.sha);
      seats[Number(await frame.getAttribute("data-seat"))] = p;
    }
    assert.equal(seats.filter(Boolean).length, 6);
    await button(host, "Start orders").click();
    await Promise.all(seats.map((p) => expect(p.locator("#lock")).toBeEnabled({ timeout: 8000 })));
    const trips = ["EMl", null, null, "ESa", null, pivot];
    await Promise.all(
      seats.map(async (page, i) => {
        if (!pivot && i === 0) {
          await page.locator("button[data-to=EMs]").click();
          await page.locator("button[data-to=EMd]").click();
          await expect(page.locator("#forecast")).toContainText("Drift Mail");
          await button(page, "Reset").click();
        }
        const end = trips[i];
        if (end) await page.locator("button[data-to=" + end + "]").click();
        else await button(page, "Hold").click();
        await expect(page.locator("#lock")).toBeEnabled();
        const regions = await page.locator("#lock,#quote,#clock").evaluateAll((nodes) =>
          nodes.map((e) => {
            const r = e.getBoundingClientRect();
            return (
              e.offsetWidth > 0 &&
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              r.top >= 0 &&
              r.bottom <= innerHeight + 1
            );
          }),
        );
        assert.deepEqual(regions, [true, true, true], String(i));
        if (pivot === "EBl")
          await page.screenshot({ path: out + "/plan-" + page.viewportSize().width + ".png" });
      }),
    );
    await Promise.all(seats.slice(0, 5).map((p) => button(p, "Lock").click()));
    await expect(seats[5].locator("#seals")).toHaveText("5 locked");
    for (const page of seats) await expect(page.locator("#arrivals")).toHaveCount(0);
    await button(seats[5], "Lock").click();
    const outcomes = await Promise.all(
      seats.map(async (p, i) => {
        await expect(p.locator("#arrivals tbody tr")).toHaveCount(6);
        await expect(p.locator("#kit")).toContainText(
          pivot === "EBl" ? "Leaf" : pivot === "EBa" ? "Gear" : "Sail",
        );
        await expect(p.locator("#arrivals")).toContainText("Great Wheel");
        await expect(p.locator("#arrivals")).not.toContainText("Default");
        if (pivot === "EBl")
          await p.screenshot({ path: out + "/arrival-" + p.viewportSize().width + ".png" });
        return {
          kit: await p.locator("#kit").innerText(),
          rows: await p.locator("#arrivals tbody").innerText(),
        };
      }),
    );
    for (const result of outcomes) assert.deepEqual(result, outcomes[0]);
    console.log("P6", pivot ?? "Hold", outcomes[0].kit);
    trials.push({ pivot, build, viewports: sizes, outcomes });
  } finally {
    await Promise.all(pages.map((p) => p.close()));
  }
}
try {
  for (const pivot of ["EBl", "EBa", null]) await play(pivot);
  assert.deepEqual(failures, []);
  writeFileSync(out + "/orders.json", JSON.stringify(trials, null, 2));
} finally {
  await browser.close();
}
