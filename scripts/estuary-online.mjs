import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, expect } from "@playwright/test";
import { emulatePad } from "./studio/emulatePad.mjs";

const out = process.env.EVIDENCE ?? "test-results/estuary";
mkdirSync(out, { recursive: true });
const site = process.env.SITE ?? "http://127.0.0.1:4187/GTFM_Party/";
const build = await (await fetch(new URL("build.json", site))).json();
if (process.env.RELEASE_SHA) assert.equal(build.sha, process.env.RELEASE_SHA);
const alternate = process.env.ALT_SITE;
const companion = alternate && (await (await fetch(new URL("build.json", alternate))).json());
if (companion) {
  assert.equal(companion.upstream, build.sha);
  if (process.env.ALT_RELEASE_SHA) assert.equal(companion.sha, process.env.ALT_RELEASE_SHA);
}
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
const url = (code, base = site) => new URL(`?estuary=${code}`, base).href;
const trials = [];
async function play(pivot) {
  const pace = pivot === "timeout" || pivot === "EBl" ? "Standard" : "Express";
  const pages = await Promise.all(
    sizes.map(async ([width, height]) => {
      const p = await browser.newPage({ hasTouch: true, viewport: { width, height } });
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => failures.push(e.message));
      return p;
    }),
  );
  const [host, ...guests] = pages;
  try {
    await host.goto(url(""));
    await expect(host.locator("#pace")).toHaveValue("Standard");
    await host.locator("#pace").selectOption(pace);
    await button(host, "Host").click();
    await expect(host.locator("#invite")).toHaveText(/^[A-Z]{6}$/);
    const code = await host.locator("#invite").innerText();
    await Promise.all(
      guests.map(async (p, i) => {
        await p.goto(url(code, i % 2 === 0 ? alternate : site));
        await expect(p.locator("#tripPace")).toContainText(pace);
        await button(p, "Ready").click();
      }),
    );
    await expect(host.locator("#occupancy")).toHaveText("6 ready");
    const seats = [];
    for (const [idx, p] of pages.entries()) {
      const frame = p.locator("#estuary");
      await expect(frame).toHaveAttribute(
        "data-build",
        idx % 2 && companion ? companion.sha : build.sha,
      );
      seats[Number(await frame.getAttribute("data-seat"))] = p;
    }
    assert.equal(seats.filter(Boolean).length, 6);
    await expect(host.locator("#tripPace")).toContainText(pace);
    await seats[4].emulateMedia({ reducedMotion: "reduce" });
    await button(host, "Start orders").click();
    await Promise.all(seats.map((p) => expect(p.locator("#lock")).toBeEnabled({ timeout: 8000 })));
    const timeout = pivot === "timeout",
      overlap = pivot === "overlap";
    const paths = [
      ["EMs", "EMd"],
      ["EFl", "EFw"],
      ["ETd", "ETp"],
      ["ESl", "ESw"],
      [],
      ["EBa", "EBs"],
    ];
    const trips = ["EMl", null, null, "ESa", null, pivot];
    await Promise.all(
      seats.map(async (page, i) => {
        if (!pivot && i === 0) {
          await page.locator("button[data-to=EMs]").click();
          await page.locator("button[data-to=EMd]").click();
          await expect(page.locator("#forecast")).toContainText("Drift Mail");
          await button(page, "Reset").click();
        }
        const path = timeout
          ? paths[i]
          : overlap
            ? [["EMl", "EFl", "EFb"], ["EFl"], [], ["ESa"], [], []][i]
            : trips[i]
              ? [trips[i]]
              : [];
        if (!path.length) await button(page, "Hold").click();
        for (const end of path) {
          const next = page.locator(`button[data-to=${end}]`);
          if (timeout && i > 0 && end === path[1]) await expect(next).toContainText("1 Fare");
          if (timeout && (i === 1 || i === 3)) await next.tap();
          else await next.click();
        }
        if (timeout && i === 2)
          await page.locator("#action").selectOption({ label: "Gear to Millwater" });
        if (timeout && i === 5)
          await expect(page.locator("#quote")).toContainText("1 Fare · 0 left");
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
        if (regions.some((v) => !v))
          await page.screenshot({ path: `${out}/issue-${page.viewportSize().width}.png` });
        assert.deepEqual(regions, [true, true, true], String(i));
        if (pivot === "EBl")
          await page.screenshot({ path: `${out}/plan-${page.viewportSize().width}.png` });
      }),
    );
    if (timeout) {
      const p = seats[3];
      const lock = p.locator("#lock");
      await p.evaluate(emulatePad);
      await lock.focus();
      const edge = async (buttons) => {
        await p.evaluate((b) => window.padState(b), buttons);
        await p.waitForTimeout(110);
      };
      await edge([]);
      await edge([0]);
      await expect(p.locator("#status")).toContainText("Confirm again", { timeout: 1200 });
      await edge([]);
      await edge([0]);
      await expect(p.locator("#status")).toContainText("1 Fare reserved");
      // Deliberate navigation onto Lock already consumed the scheme switch.
      const scout = seats[1];
      await scout.evaluate(emulatePad);
      await scout.locator("#reset").focus();
      for (const keys of [[], [12], []]) {
        await scout.evaluate((b) => window.padState(b), keys);
        await scout.waitForTimeout(115);
      }
      await expect(scout.locator("#lock")).toBeFocused();
      await scout.evaluate(() => window.padState([0]));
      await expect(scout.locator("#status")).toContainText("1 Fare reserved");
      const dispatch = seats[2];
      const key = dispatch.locator("#lock");
      await key.hover();
      await dispatch.mouse.down();
      await dispatch.locator("#action").selectOption({ label: "Leaf to Millwater" });
      await dispatch.mouse.up();
      await expect(dispatch.locator("#status")).toContainText("Confirm again", { timeout: 1200 });
      await dispatch.locator("#action").selectOption({ label: "Gear to Millwater" });
      await dispatch.waitForTimeout(100);
    }
    await Promise.all(
      seats
        .slice(0, 5)
        .map((p, i) => (timeout && (i === 1 || i === 3) ? null : button(p, "Lock").click())),
    );
    await expect(seats[5].locator("#seals")).toHaveText("5 locked");
    for (const page of seats) await expect(page.locator("#arrivals")).toHaveCount(0);
    await Promise.all(
      seats.map((p) =>
        p.evaluate(() => {
          const root = document.querySelector("#estuary");
          window.travel = [];
          new MutationObserver(() => {
            const stage = root.dataset.stage;
            if (stage && window.travel.at(-1)?.stage !== stage)
              window.travel.push({ stage, at: performance.now(), readyAt: root.dataset.readyAt });
          }).observe(root, { attributes: true, attributeFilter: ["data-stage"] });
        }),
      ),
    );
    if (!timeout) await button(seats[5], "Lock").click();
    else {
      await expect(seats[1].locator("#status")).toContainText("1 Fare reserved");
      await expect(seats[5].locator("#status")).toHaveText("");
    }
    const tickets = await Promise.all(
      seats.map(async (p, i) => {
        const trip = p.locator("#journey");
        await expect(trip).toHaveCount(1, { timeout: 20000 });
        await expect(trip.locator("[data-pawn]")).toHaveCount(6);
        await expect(trip.locator("#myTrip")).toContainText(`P${i + 1}`);
        await expect(trip.locator("#myTrip")).toContainText(
          (timeout && [1, 2, 3].includes(i)) || (overlap && !i) ? "1 Fare" : "0 Fare",
        );
        if (timeout && i === 5) await expect(trip.locator("#myTrip")).toContainText("Default");
        const targets = await trip.locator("#follow button").evaluateAll((els) =>
          els.map((e) => {
            const r = e.getBoundingClientRect();
            return [r.width, r.height];
          }),
        );
        assert(
          targets.length === 6 && targets.every(([w, h]) => w >= 44 && h >= 44),
          `Follow targets ${p.viewportSize().width} ${JSON.stringify(targets)}`,
        );
        await expect(trip.locator("button[aria-pressed='true']")).toHaveText(`P${i + 1}`);
        const motion = await trip
          .locator("[data-pawn]")
          .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("transform")));
        if (pivot === "EBl") {
          await expect(p.locator("#estuary")).toHaveAttribute("data-stage", "travel");
          await p.waitForTimeout(560);
          await p.screenshot({ path: `${out}/journey-${p.viewportSize().width}.png` });
          if (i === 1) {
            await trip.locator("button[data-follow='3']").click();
            await expect(trip.locator("#watchTrip")).toContainText("Shelf Quay");
            await trip.locator("button[data-follow='0']").click();
            await expect(trip.locator("#watchTrip")).toContainText("Great Wheel");
            await expect(trip.locator("#myTrip")).toContainText("P2");
          }
        }
        await expect(p.locator("#estuary")).toHaveAttribute(
          "data-stage",
          /^(settle|unfold|arrival)$/,
          { timeout: 5000 },
        );
        const end = await trip
          .locator("[data-pawn]")
          .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("transform")));
        if (i === 4) assert.deepEqual(motion, end);
        else assert.notDeepEqual(motion, end);
        if (!timeout)
          for (const hold of overlap ? [2, 4, 5] : [1, 2, 4]) assert.equal(motion[hold], end[hold]);
        const covered = await trip.evaluate((el) => {
          const chips = [...el.querySelectorAll("[data-pawn] circle:last-of-type")].map((c) =>
            c.getBoundingClientRect(),
          );
          return [...el.querySelectorAll("#survey text:not([data-pawn] text)")]
            .filter((t) => {
              const b = t.getBoundingClientRect();
              return chips.some(
                (c) => c.x < b.right && c.right > b.x && c.y < b.bottom && c.bottom > b.y,
              );
            })
            .map((t) => t.textContent);
        });
        assert.deepEqual(covered, []);
        const size = await trip.evaluate((el) => [el.scrollWidth, el.clientWidth]);
        assert(size[0] <= size[1] + 1, `Journey overflow ${size}`);
        return trip.locator("#myTrip").innerText();
      }),
    );
    const outcomes = await Promise.all(
      seats.map(async (p, _i) => {
        await expect(p.locator("#arrivals tbody tr")).toHaveCount(6, { timeout: 21000 });
        await expect(p.locator("#kit")).toContainText(
          pivot === "EBl" ? "Leaf" : pivot === "EBa" ? "Gear" : "Sail",
        );
        if (timeout) {
          await expect(p.locator("#kit")).toContainText("1 Gear / 2 Leaf / 3 Sail");
          const rows = p.locator("#arrivals tbody tr");
          await expect(rows.nth(5)).toContainText("Sunken Bell · Default");
          await expect(rows.nth(5).locator("td").last()).toHaveText("1");
          for (const i of [1, 2, 3]) await expect(rows.nth(i).locator("td").last()).toHaveText("0");
          await expect(p.locator("#events")).toContainText(
            "Millwater traffic · turned to Drift Mail",
          );
          await expect(p.locator("#events")).toContainText("P3 won Millwater Dispatch · Gear");
        } else {
          await expect(p.locator("#arrivals")).toContainText(
            overlap ? "Moss Steps" : "Great Wheel",
          );
          await expect(p.locator("#arrivals")).not.toContainText("Default");
        }
        if (pivot === "EBl")
          await p.screenshot({
            path: `${out}/arrival-${p.viewportSize().width}.png`,
            animations: "disabled",
          });
        return {
          kit: await p.locator("#kit").innerText(),
          rows: await p.locator("#arrivals tbody").innerText(),
          events: await p.locator("#events").innerText(),
        };
      }),
    );
    for (const result of outcomes) assert.deepEqual(result, outcomes[0]);
    await seats[5].locator("#reviewRoutes summary").click();
    await seats[5].locator("#reviewMap button[data-follow='0']").click();
    await expect(seats[5].locator("#watchTrip")).toContainText(
      timeout ? "Spill Fork" : "Great Wheel",
    );
    await expect(seats[5].locator("#myTrip")).toContainText("P6");
    if (overlap) {
      for (const id of [1, 0]) {
        await seats[5].locator(`#reviewMap button[data-follow='${id}']`).click();
        await expect(seats[5].locator("#reviewMap [data-route]:last-child")).toHaveAttribute(
          "data-route",
          String(id),
        );
      }
    }
    const clocks = await Promise.all(seats.map((p) => p.evaluate(() => window.travel)));
    for (const clock of clocks) {
      const phases = clock.map((x) => x.stage);
      for (const stage of ["travel", "settle", "arrival", "ready"])
        assert(phases.includes(stage), phases.join(","));
      const end = clock.at(-1).at;
      assert(Math.abs(end - clock[0].at - (pace === "Standard" ? 6200 : 3200)) < 400);
      assert(Math.abs(end - clock.find((s) => s.stage === "arrival").at - 1200) < 300);
      assert.equal(new Set(clock.map((c) => c.readyAt)).size, 1);
    }
    assert.equal(new Set(clocks.map((c) => c[0].readyAt)).size, 1);
    console.log("P6", pivot ?? "Hold", outcomes[0].kit);
    trials.push({ pivot, pace, tickets, clocks, build, companion, viewports: sizes, outcomes });
  } finally {
    await Promise.all(pages.map((p) => p.close()));
  }
}
try {
  for (const pivot of ["overlap", "timeout", "EBl", "EBa", null]) await play(pivot);
  assert.deepEqual(failures, []);
  writeFileSync(`${out}/orders.json`, JSON.stringify(trials, null, 2));
} finally {
  await browser.close();
}
