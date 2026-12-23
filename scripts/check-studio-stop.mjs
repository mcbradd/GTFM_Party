import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4195),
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
try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  async function player() {
    const page = await browser.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(20000);
    const loaded = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await page.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await loaded).text()).includes(sha));
    return page;
  }
  const [host, ...guests] = await Promise.all(Array.from({ length: 6 }, player));
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  async function join(page, name) {
    await page.getByLabel("Room code").fill(code);
    await page.getByRole("button", { name, exact: true }).click();
  }
  await Promise.all(guests.map((page) => join(page, "Join")));
  const ids = await Promise.all(
    guests.map(async (page) => {
      await page.locator("time").filter({ hasText: /^↑/ }).waitFor();
      return (await page.innerText("h1")).split(" · ").at(-1);
    }),
  );
  assert.deepEqual(ids.sort(), ["P2", "P3", "P4", "P5", "P6"]);
  // Lose the host and every secondary channel together. No cohort can
  // confirm the last cursor, even when all five guest tabs survive.
  await Promise.all(
    guests.map((p) =>
      p.evaluate(() => {
        const send = RTCDataChannel.prototype.send;
        RTCDataChannel.prototype.send = function (bytes) {
          if (this.label !== "race-standby-v1") return send.call(this, bytes);
        };
      }),
    ),
  );
  const seed = await host.innerText("#inspectTerrain");
  const field = guests[0].getByLabel("Your crossing");
  await field.fill("draftcanary");
  const start = performance.now();
  await host.close();
  const recapLinks = await Promise.all(
    guests.map(async (p) => {
      const stopped = p.locator("#raceRecap");
      await stopped.waitFor({ timeout: 13000 }).catch(async (error) => {
        console.log(
          errors,
          await p.locator("#raceRoom").evaluate((d) => ({
            dialog: d.open,
            recap: !!d.querySelector("#raceRecap"),
            message: d.querySelector("output")?.innerText.replace(/[A-Z]{6}/g, "******"),
            size: d.querySelector("#raceRecap")?.getBoundingClientRect().height,
          })),
        );
        throw error;
      });
      assert(performance.now() - start <= 13000);
      await expect(stopped).toContainText("No settled rounds");
      const link = stopped.getByRole("link", { name: "Open course in Studio" });
      await expect(link).toBeVisible();
      const href = await link.getAttribute("href");
      assert.match(href, /^\?studio#race=11\./);
      assert(!href.includes(code) && !decodeURIComponent(href).includes("draftcanary"));
      assert(!(await stopped.innerText()).includes("draftcanary"));
      await expect(p.getByRole("link", { name: "Home", exact: true })).toBeVisible();
      return href;
    }),
  );
  assert.equal(new Set(recapLinks).size, 1, "All five recover the same course");
  const guest = guests[0];
  await guest.getByRole("link", { name: "Open course in Studio" }).click();
  await guest.getByLabel("Course piece", { exact: true }).waitFor();
  await expect(guest.locator("#inspectTerrain")).toHaveText(seed.replace(/^Seed /, "Map seed "));
  assert.deepEqual(errors, []);
  console.log("G06b", sha, seed, "five survivors recovered the opening without awarding results");
} finally {
  await browser.close();
  await server?.close();
}
