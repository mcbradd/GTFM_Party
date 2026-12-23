import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({ preview: { host: "127.0.0.1", port: 4181, strictPort: true } });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const confirm = p.getByRole("dialog", { name: "Leave this room?" });
  const stay = p.getByRole("button", { name: "Stay", exact: true });
  const leave = p.getByRole("button", { name: "Leave room", exact: true });
  const code = p.getByLabel("Room code");
  await p.goto(site.href);
  await p.locator("#soloRace").click();
  const input = p.getByLabel("Your crossing");
  await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
  await input.fill("tiny brid");
  const seed = await p.innerText("#inspectTerrain");
  await p.goBack();
  await expect(confirm).toBeVisible();
  await expect(stay).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(input).toHaveValue("tiny brid");
  await expect(input).toBeFocused();
  assert.equal(await p.innerText("#inspectTerrain"), seed);
  await p.locator("#inspectTerrain").click();
  await p.getByRole("button", { name: "Leave race", exact: true }).click();
  await p.goBack();
  await expect(confirm).toHaveCount(0);
  await expect(p.getByRole("button", { name: "Leave race", exact: true })).toBeFocused();
  await expect(p.locator("#terrainInspector")).toBeVisible();
  await p.keyboard.press("Escape");
  await p.goBack();
  await leave.click();
  await expect(code).toBeVisible();
  await p.goForward();
  await expect(code).toBeVisible();
  await p.locator("#devPanel summary").click();
  await p.getByRole("button", { name: "Host a match", exact: true }).click();
  const status = p.locator("#raceRoom output");
  await status.filter({ hasText: "Share code" }).waitFor();
  const room = await status.innerText();
  await p.goBack();
  await stay.click();
  assert.equal(await status.innerText(), room);
  const guest = await browser.newPage();
  guest.on("pageerror", (e) => errors.push(e.message));
  await guest.goto(new URL(`?online&action=join&code=${room.split(" ")[2]}`, site).href);
  await status.filter({ hasText: "2/6" }).waitFor();
  await guest.locator("#leaveRoom").click();
  await guest.locator("#roomExit button[value=leave]").click();
  await expect(guest.getByLabel("Room code")).toBeVisible();
  await expect(status).toHaveText(room);
  await expect(p.locator("#startRoom")).toBeEnabled({ timeout: 2000 });
  await guest.close();
  await p.locator("#leaveRoom").click();
  await leave.click();
  await expect(code).toBeVisible();
  await p.goto(new URL("?online&action=demo#race=broken%", site).href);
  await p.locator("#inspectTerrain").click();
  await p.locator("#restartDemo").click();
  await expect(p).toHaveURL(/action=demo$/);
  await p.goBack();
  await stay.click();
  await expect(p).toHaveURL(/action=demo$/);
  assert.deepEqual(errors, []);
  console.log(
    "H04b",
    sha,
    "Back and Cancel preserve draft, seat, and lobby. Confirm returns home.",
  );
} finally {
  await browser.close();
  await server?.close();
}
