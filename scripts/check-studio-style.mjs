import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

// Local H19 boundary uses the same Vite product slot the integrator wires in
// the primary build. SITE always exercises the actual published entry.
const server = process.env.SITE
  ? null
  : await createServer({
      server: { host: "127.0.0.1", port: 5191, strictPort: true, hmr: false },
      preview: { port: 4191 },
      plugins: [
        {
          name: "h19-product",
          enforce: "pre",
          resolveId(id) {
            if (id === "virtual:game-product" && existsSync("src/chibinauts/product/adapter.ts"))
              return this.resolve("/src/chibinauts/product/adapter.ts");
          },
        },
      ],
    });
await server?.listen();
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
if (process.env.RELEASE_SHA) {
  assert.equal(
    (await (await fetch(new URL("build.json", site))).json()).sha,
    process.env.RELEASE_SHA,
  );
}
const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(site.href);
  const root = page.locator("html");
  const settings = page.locator("#homeSettings");
  const field = page.getByRole("combobox", { name: "Presentation", exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const saved = () => page.evaluate(() => localStorage.getItem("gtfm.preferences.1"));
  const preview = async () => {
    const portraits = page.locator("#displaySettings .crewPreview img");
    await expect(portraits).toHaveCount(6);
    const sources = await portraits.evaluateAll((images) => images.map((image) => image.src));
    assert.equal(new Set(sources).size, 6);
    return sources;
  };
  const background = () =>
    page.locator("#raceRoom").evaluate((el) => getComputedStyle(el).background);
  await settings.click();
  await expect(field).toHaveValue("GTFM_Party");
  const base = await preview();
  const paper = await background();
  const original = await saved();

  // Exercise a cached draw function against six independent contact bodies.
  const sample = () =>
    page.evaluate(async () => {
      const { river } = await import("./src/games/edition/river.ts");
      const { crew } = (await import("./src/chibinauts/product/adapter.ts")).default;
      const scene = river(undefined, undefined, undefined, undefined, 26);
      scene.lineUp();
      scene.startRace();
      const inputs = scene.racers.map((_, seat) => ({
        direction: seat % 2,
        jump: seat === 1,
        down: false,
        dropPressed: false,
        use: false,
        take: false,
        nextCargo: false,
        nextDevice: false,
      }));
      for (let tick = 0; tick < 12; tick++) scene.race(inputs);
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 120;
      const context = canvas.getContext("2d");
      const positions = scene.racers.map(({ body }, seat) => {
        const { x, y } = body.translation();
        context.save();
        context.translate(60 + 120 * seat - x, 70 - y);
        crew.draw(context, seat, Object.freeze({ x, y }), 1, 1);
        context.restore();
        return { x, y };
      });
      scene.race(inputs);
      const after = scene.racers.map(({ body }) => body.translation());
      scene.dispose();
      return { art: canvas.toDataURL(), state: { positions, after, inputs, crew } };
    });
  const plain = server && (await sample());
  await field.selectOption("Chibinauts");
  await expect(root).toHaveAttribute("data-presentation", "Chibinauts");
  const suits = await preview();
  assert.ok(suits.every((src, seat) => src !== base[seat]));
  assert.notEqual(await background(), paper);
  assert.equal(await saved(), original);
  if (server) {
    const themed = await sample();
    assert.notEqual(themed.art, plain.art);
    assert.equal(themed.state.positions.length, 6);
    assert.deepEqual(themed.state, plain.state);
  }
  await button("Cancel").click();
  await expect(settings).toBeFocused();
  await expect(root).toHaveAttribute("data-presentation", "GTFM_Party");
  assert.equal(await background(), paper);
  assert.equal(await saved(), original);

  const code = page.getByLabel("Room code");
  await code.fill("ABCDEF");
  await page.locator("#devPanel summary").click();
  await page.locator("#devPanel input[type=number]").fill("26");
  await page.locator("#devPanel .map-seed-settings input[type=checkbox]").check();
  await settings.click();
  await field.selectOption("Chibinauts");
  await button("Apply").click();
  await expect(settings).toBeFocused();
  await expect(code).toHaveValue("ABCDEF");
  assert.equal(JSON.parse(await saved()).presentation, "Chibinauts");
  await page.reload();
  await expect(root).toHaveAttribute("data-presentation", "Chibinauts");
  await settings.click();
  assert.deepEqual(await preview(), suits);
  await button("Restore defaults").click();
  await button("Restore").click();
  await expect(field).toHaveValue("GTFM_Party");
  await button("Cancel").click();
  await expect(settings).toBeFocused();
  await expect(root).toHaveAttribute("data-presentation", "Chibinauts");
  const openSeed = async (passes) => {
    await page.locator("#soloRace").click();
    await expect(page.locator("#inspectTerrain")).toHaveText("Seed 26");
    const cards = await page
      .locator("#standings article")
      .evaluateAll((nodes) => nodes.map((node) => node.style.getPropertyValue("--pass")));
    assert.equal(cards.length, 6);
    assert.ok(cards.every((value, seat) => value.includes(passes[seat])));
    await page.locator("#inspectTerrain").click();
    await expect(page.locator("#terrainMapSeed")).toHaveText("26");
    const id = await page.locator("#terrainId").innerText();
    assert.ok(id);
    return id;
  };
  const terrain = await openSeed(suits);
  await page.goto(site.href);
  await settings.click();
  await field.selectOption("GTFM_Party");
  await button("Apply").click();
  await expect(settings).toBeFocused();
  assert.equal(await openSeed(base), terrain);
  await page.goto(site.href);
  await page.reload();
  await expect(root).toHaveAttribute("data-presentation", "GTFM_Party");
  assert.deepEqual(errors, []);
  console.log("H19 preview, cancel, restore, both directions and persistence", site.href);
  if (server) console.log("H19 six seeded positions, inputs, roster and next tick match");
} finally {
  await browser.close();
  await server?.close();
}
