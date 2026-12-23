import { chromium } from "@playwright/test";
import { preview } from "vite";

// Preserve module initialization order.

import { readFileSync } from "node:fs";

// Preserve module initialization order.

import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

const live = process.argv[2] === "live";
const event =
  process.env.GITHUB_EVENT_PATH && JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const request = process.argv[3] ?? event?.comment.body.split(" ")[1];
const adjective = request?.startsWith("adjective-");
const slug = request?.replace(/^(object|adjective)-/, "");
assert(slug && /^[a-z-]+$/.test(slug));
const name = slug.replaceAll("-", " ") + (adjective ? " crate" : "");
const server = live ? null : await preview({ preview: { host: "127.0.0.1", port: 0 } });
const site = live ? "https://mcbradd.github.io/GTFM_Party/" : server.resolvedUrls.local[0];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  for (let i = 0; i < (live ? 40 : 1); i++) {
    try {
      const revision = await (
        await page.request.get(site + "build.json?verify=" + Date.now())
      ).json();
      await page.goto(
        site + (adjective ? "?adjective=" : "?object=") + slug + "&verify=" + Date.now(),
      );
      const input = page.locator("input[list=pieces],input[aria-label='Course piece']").first();
      assert.equal(await input.inputValue(), name);
      const canvas = page.locator("canvas").first();
      const box = await canvas.boundingBox();
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.42);
      const hint = await page.locator("p[role=status]").innerText();
      assert(hint.startsWith(name + " · ") && hint.includes(adjective ? " + " : "→"), hint);
      await page.locator("#go").click();
      await page.waitForFunction(
        () =>
          /Reach the (red )?flag/.test(
            document.querySelector("header strong")?.textContent ?? "",
          ) && parseInt(document.querySelector("header time")?.textContent ?? "") >= 18,
      );
      assert.equal(await page.locator("section article").count(), 6);
      assert.deepEqual(errors, []);
      console.log(site, revision.sha, name, hint, "six seats racing");
      break;
    } catch (error) {
      if (!live || i === 39 || errors.length) throw error;
      console.log("Waiting for Pages", error.message.slice(0, 130));
      await pause(10000);
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
