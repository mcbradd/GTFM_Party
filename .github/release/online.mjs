// Real network check. This uses seven isolated Chromium clients, not six human testers.
import { chromium } from "playwright";
import assert from "node:assert/strict";

const url = process.env.LIVE_URL || "https://mcbradd.github.io/Chibinauts/";
const count = Number(process.env.ROUNDS || 1);
const browser = await chromium.launch({ args: ["--disable-background-timer-throttling"] });
const pages = [];
const errors = [];
try {
  for (let i = 0; i < 7; i++) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    pages.push(page);
    page.on("pageerror", (e) => errors.push([i, e.message]));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push([i, msg.text()]);
    });
  }
  const all = (fn) => Promise.all(pages.map(fn));
  const players = (fn) => Promise.all(pages.slice(0, 6).map(fn));
  await all(async (p) => {
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector("#status")?.textContent === "");
  });
  const [host, , , , , , watcher] = pages;
  await host.locator("#host").click();
  const id = await host.locator("#roomCode").innerText();
  assert.match(id, /^[A-Z]{4}$/);
  await Promise.all(
    pages.slice(1).map(async (page) => {
      await page.fill("#code", id);
      await page.click(page === watcher ? "#watch" : "#join");
    }),
  );
  await all((p) => p.getByText("6 of 6 aboard · 1 watching").waitFor());
  console.log("Six players and Watch connected to", url);
  await host.click("#start");
  const makers = new Set();
  for (let n = 1; n <= count; n++) {
    await all((p) => p.getByText("Atlas · " + n + "/6", { exact: true }).waitFor());
    assert.equal(await watcher.locator("#go").count(), 0);
    await players((p) => p.click("#go"));
    await all((p) => p.getByText("Make", { exact: true }).waitFor());
    assert.equal(await watcher.locator("#draft").count(), 0);
    const active = await players((p) => p.locator("#go").count());
    assert.equal(
      active.reduce((a, b) => a + b, 0),
      1,
    );
    const maker = pages[active.indexOf(1)];
    makers.add(maker);
    assert.equal(makers.size, n);
    if (n === 1) assert.equal(maker, host);
    await maker.click("#go");
    await all((p) => p.locator("header strong").filter({ hasText: /^Run$/ }).waitFor());
    // Leave the maker at the entrance to exercise the miss penalty.
    await players(async (p) => {
      if (p !== maker) await p.keyboard.down(n === 4 || n === 6 ? "ArrowLeft" : "ArrowRight");
    });
    await all((p) => p.locator("tbody").waitFor({ timeout: 45000 }));
    await players(async (p) => {
      await p.keyboard.up("ArrowRight");
      await p.keyboard.up("ArrowLeft");
    });
    const tables = await all((p) => p.locator("tbody td").allInnerTexts());
    for (const table of tables) assert.deepEqual(table, tables[0]);
    assert.equal(tables[0].length, 18);
    assert.equal(tables[0][(n - 1) * 3 + 1], "-5");
    console.log("Agreed", await host.locator("h1").innerText(), tables[0].join(" "));
    if (n < count) await host.click("#go");
  }
  assert.deepEqual(errors, []);
} catch (e) {
  for (const p of pages) console.error((await p.locator("body").innerText()).slice(0, 260));
  console.error(errors.slice(0, 5));
  throw e;
} finally {
  await browser.close();
}
