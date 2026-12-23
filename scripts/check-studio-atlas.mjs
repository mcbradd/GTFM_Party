import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { routes } from "../src/chibinauts/product/routes.ts";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";
import { firesLine } from "../src/games/edition/raceTools.ts";
import {
  bank,
  currentCourseGeneration,
  gap,
  generateTerrain,
} from "../src/games/edition/terrain.ts";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4196),
        strictPort: true,
      },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const styles = ["GTFM_Party", "Chibinauts"];
const portrait = { width: 320, height: 568 };
const desktop = { width: 1280, height: 800 };
let sha;
let product;

async function load(page, query) {
  const url = new URL(query, site);
  url.searchParams.set("rev", sha);
  const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(url.href);
  assert((await (await bundle).text()).includes(sha), "Stale game code");
}

async function client(style, viewport, query) {
  const page = await browser.newPage({ viewport, hasTouch: viewport === portrait });
  page.on("pageerror", (error) => errors.push(error.message));
  // Keep the loaded bundle body available for revision checks on repeat visits.
  await page.route("**/assets/party-*.js", (route) => route.continue());
  page.setDefaultTimeout(20000);
  await load(page, query);
  await expect(page.locator("html")).toHaveAttribute("data-presentation", product);
  if (style !== product) {
    await page.click("#homeSettings");
    await page.locator("#displaySettings [name=presentation]").selectOption(style);
    await page.getByRole("button", { name: "Apply", exact: true }).click();
  }
  await expect(page.locator("html")).toHaveAttribute("data-presentation", style);
  return page;
}

async function reachable(control) {
  await control.scrollIntoViewIfNeeded();
  await control.click({ trial: true });
  const bounds = await control.boundingBox();
  assert(bounds.width >= 44 && bounds.height >= 44, await control.getAttribute("aria-label"));
}

async function inspect(page, profile, generation = currentCourseGeneration) {
  await page.click("#inspectTerrain");
  const id = await page.innerText("#terrainId");
  assert.equal(await page.innerText("#terrainMapSeed"), String(profile));
  assert.equal(
    id,
    terrainReceipt(generateTerrain(profile, bank, gap, undefined, true, generation)).id,
  );
  await page
    .locator("#terrainInspector")
    .getByRole("button", { name: "Close", exact: true })
    .click();
  return id;
}

async function studio(style, viewport) {
  const page = await client(style, viewport, "?online&route=The+Unknown+Line");
  const choice = page.getByLabel("Atlas route");
  const link = page.getByRole("link", { name: "Studio", exact: true });
  await expect(choice).toHaveValue("-1");
  await expect(link).toHaveAttribute("href", "?studio");
  await link.click();
  const supplies = page.getByLabel("Atlas supplies");
  await page.getByLabel("Course piece", { exact: true }).waitFor();
  await expect(supplies).toBeHidden();
  for (const [index, route] of routes.entries()) {
    const action = new URLSearchParams({ online: "", route: route.name });
    await load(page, `?${action}`);
    await expect(choice).toHaveValue(String(index));
    assert.equal(
      new URL(await link.getAttribute("href"), site).searchParams.get("route"),
      route.name,
    );
    await reachable(choice);
    await choice.selectOption("-1");
    await expect(link).toHaveAttribute("href", "?studio");
    await choice.selectOption({ label: route.name });
    await link.click();
    await expect(page.locator("html")).toHaveAttribute("data-presentation", style);
    await reachable(supplies);
    // Like 0dc15b99, Studio offers placeable course pieces. The launcher
    // stays a Race tool exercised by the release's check-attachments.mjs.
    const pieces = route.seed === 87 ? ["wooden ladder", "tiny crate"] : route.supplies;
    if (route.seed === 87) assert(firesLine(route.supplies[1]));
    await expect(supplies.locator("option")).toHaveText(["Atlas supplies", ...pieces]);
    for (const label of pieces) {
      await supplies.selectOption({ label });
      await expect(page.getByLabel("Course piece", { exact: true })).toHaveValue(label);
    }
    const id = await inspect(page, route.seed * 6);
    if (viewport === portrait) {
      const editor = page.getByLabel("Course piece", { exact: true });
      await editor.tap();
      await editor.selectText();
      const keyboard = page.getByRole("group", { name: "Item keyboard" });
      const box = await supplies.boundingBox();
      assert(box.y + box.height <= (await keyboard.boundingBox()).y);
      for (const letter of "lo") await keyboard.locator(`[data-letter="${letter}"]`).tap();
      await editor.blur();
      await keyboard.locator('[data-letter="g"]').tap();
      await expect(editor).toHaveValue("log");
    }
    console.log(style, "Studio", viewport.width, route.name, id, ...pieces);
  }
  // Explicit replay keeps its versioned geometry even with a named preset.
  const hash = `#race=7.${encodeURIComponent(JSON.stringify([42, null, [], false, 0]))}`;
  await load(page, `?studio&route=The+Long+Estuary${hash}`);
  console.log(style, "Studio replay", await inspect(page, 42, 7));
  await page.close();
}

// The last guest can trigger Ready automatically. Vote in the invitation
// before connecting. A tie favors P1. A majority can overrule P1's vote,
// but never overrules the advertised lock.
async function hosted(index, locked = false) {
  const route = routes[index];
  const pages = await Promise.all(
    Array.from({ length: 6 }, (_, seat) =>
      client(styles[(seat + index) % 2], seat === 0 ? portrait : desktop, "?online"),
    ),
  );
  const [host, ...guests] = pages;
  const choice = host.getByLabel("Atlas route");
  const majority = index === 1;
  await choice.selectOption({ label: majority ? routes[0].name : route.name });
  if (locked) {
    await host.click("#devPanel summary");
    await host.locator("#devPanel input[type=number]").fill("0");
    await host.locator("#devPanel input[type=checkbox]").check();
    await host.click("#devPanel summary");
  }
  await host.getByRole("button", { name: "Host a match" }).click();
  const status = host.locator("#raceRoom output");
  await status.filter({ hasText: "Share code" }).waitFor();
  const code = (await status.innerText()).split(" ")[2];
  assert(/^[A-Z]{6}$/.test(code));
  await reachable(choice);
  await Promise.all(
    guests.map((p, guest) => {
      const vote = guest < (majority ? 4 : 2) ? route : routes[(index + 1) % routes.length];
      return load(
        p,
        `?${new URLSearchParams({ online: "", action: "join", code, route: vote.name })}`,
      );
    }),
  );
  const seats = await Promise.all(
    pages.map(async (p, seat) => {
      await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
      await expect(p.locator("html")).toHaveAttribute(
        "data-presentation",
        styles[(seat + index) % 2],
      );
      const id = await inspect(p, locked ? 0 : route.seed * 6);
      return { seat: (await p.innerText("h1")).split(" · ").at(-1), id };
    }),
  );
  assert.deepEqual(seats.map((s) => s.seat).sort(), ["P1", "P2", "P3", "P4", "P5", "P6"]);
  const decision = locked ? "locked zero" : majority ? "guest majority" : "host tie break";
  console.log("Hosted", route.name, decision, seats[0].id, "agreed across six mixed-style seats");
  await Promise.all(pages.map((p) => p.close()));
}

try {
  const build = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  sha = build.sha;
  product = build.product;
  assert(styles.includes(product));
  if (process.env.RELEASE_UPSTREAM) assert.equal(build.upstream, process.env.RELEASE_UPSTREAM);
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  assert.equal(build.courseGeneration, currentCourseGeneration);
  console.log("H22", sha);
  await studio(styles[0], portrait);
  await studio(styles[1], desktop);
  for (const index of routes.keys()) await hosted(index);
  await hosted(0, true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
