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
const errors = [];
async function player() {
  const p = await browser.newPage();
  p.on("pageerror", (error) => errors.push(error.message));
  await p.goto(new URL("?online&rev=" + sha, site).href);
  await p.getByLabel("Room code").waitFor();
  return p;
}
try {
  const guest = await player();
  const host = await player();
  const status = host.locator("#raceRoom output");
  const note = guest.locator("#raceRoom output");
  const code = guest.getByLabel("Room code");
  const join = guest.getByRole("button", { name: "Join", exact: true });
  await host.getByRole("button", { name: "Host a match" }).click();
  await status.filter({ hasText: "Share code" }).waitFor();
  const key = (await status.innerText()).split(" ")[2];
  await code.fill(key);
  await guest.context().setOffline(true);
  await join.click();
  await expect(note).toContainText(/offline/i);
  await expect(code).toHaveValue(key);
  await guest.locator("#homeSettings").click();
  await guest.keyboard.press("Escape");
  await expect(code).toHaveValue(key);
  await guest.context().setOffline(false);
  await join.click();
  await status.filter({ hasText: "2/6" }).waitFor();
  await host.locator("#leaveRoom").click();
  await host.locator("#roomExit button[value=leave]").click();
  await expect(note).toContainText("P1 closed the room");
  await expect(guest.locator("#leaveRoom")).toHaveText("Home");
  await guest.locator("#retryRoom").click();
  await expect(code).toHaveValue(key);
  await expect(note).toBeEmpty();
  await host.getByRole("button", { name: "Host a match" }).click();
  await status.filter({ hasText: "Share code" }).waitFor();
  const next = (await status.innerText()).split(" ")[2];
  await code.fill(next);
  await join.click();
  await status.filter({ hasText: "2/6" }).waitFor();
  await guest.reload();
  await guest.locator("#raceRoom output").filter({ hasText: "P2" }).waitFor();
  await expect(status).toContainText("2/6");
  await host.locator("#startRoom").click();
  await guest.locator("time").filter({ hasText: /^↑/ }).waitFor();
  const late = await player();
  await late.getByLabel("Room code").fill(next);
  await late.getByRole("button", { name: "Join", exact: true }).click();
  await expect(late.locator("#raceRoom output")).toContainText("Room already playing");
  await late.locator("#leaveRoom").click();
  await expect(late.getByLabel("Room code")).toHaveValue("");
  await expect(late.locator("time")).toBeEmpty();
  await expect(late.locator("#raceRoom")).toBeVisible();
  assert.deepEqual(errors, []);
  console.log(
    "H07",
    sha,
    "offline tools, closed room, editable retry, seat reclaim, late entry and Home passed",
  );
} finally {
  await browser.close();
  await server?.close();
}
