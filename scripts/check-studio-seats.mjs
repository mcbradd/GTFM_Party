import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { preview } from "vite";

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
  channel: "chromium",
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const typing = 1 << 8;
const crossing = (page) => page.getByLabel("Your crossing");

// Observe the same camera matrix and numbered badges that reach the canvas.
// No simulation hooks, packet changes, retained identifiers or draft content.
function observe() {
  const view = { visible: [], tick: 0, leaked: false };
  window.seatView = view;
  let clock;
  const ctx = CanvasRenderingContext2D.prototype;
  const matrix = ctx.getTransform;
  ctx.getTransform = function () {
    const m = matrix.call(this);
    if (this.canvas.id === "worldView") {
      view.x = Math.round((this.canvas.width / 2 - m.e) / m.a);
      view.y = Math.round((this.canvas.height / 2 - m.f) / m.d);
      view.visible = [];
    }
    return m;
  };
  const text = ctx.fillText;
  ctx.fillText = function (label, x, y, ...rest) {
    if (this.canvas.id === "worldView" && this.font.includes("18px") && /^[1-6]$/.test(label)) {
      const m = matrix.call(this);
      const px = m.a * x + m.c * y + m.e,
        py = m.b * x + m.d * y + m.f;
      if (px > 0 && px < this.canvas.width && py > 0 && py < this.canvas.height)
        view.visible.push(Number(label));
    }
    return text.call(this, label, x, y, ...rest);
  };
  const send = RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send = function (bytes) {
    const data = new TextDecoder().decode(bytes);
    if (data.includes("draftcanary")) view.leaked = true;
    const message = JSON.parse(data);
    const packet = message[0] === "diff" ? message[2] : message;
    if (packet[0] === "event" && packet[13][0] === "keys") view.sent = packet[13][2];
    if (message[0] === "diff" && packet[0] === "step") {
      clock ??= this;
      view.masks = packet.slice(3).map(([mask]) => mask);
      if (this === clock) view.tick += packet[2];
    }
    return send.call(this, bytes);
  };
}

// Playwright keeps every test page focused by default. Let one real tab
// temporarily lose focus, without dispatching a synthetic window event.
async function away(page, check) {
  const session = await page.context().newCDPSession(page);
  await page.bringToFront();
  await session.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  const other = await page.context().newPage();
  try {
    await other.bringToFront();
    await page.waitForFunction(() => !document.hasFocus());
    assert.equal(
      await page.evaluate(() => window.seatView.sent),
      0,
      "switching tabs must send neutral input before the next race step",
    );
    await check();
  } finally {
    await page.bringToFront();
    await page.waitForFunction(() => document.hasFocus());
    await session.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await session.detach();
    await other.close();
  }
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const pages = await Promise.all(
    Array.from({ length: 6 }, async () => {
      const context = await browser.newContext({ viewport: { width: 1000, height: 660 } });
      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(observe);
      const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
      await page.goto(new URL(`?online&rev=${sha}`, site).href);
      assert((await (await bundle).text()).includes(sha));
      return page;
    }),
  );
  const [host, ...guests] = pages;
  await host.getByLabel("Atlas route").selectOption({ label: "The Hanging Line" });
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  assert(/^[A-Z]{6}$/.test(code));
  await Promise.all(
    guests.map(async (guest) => {
      await guest.getByLabel("Room code").fill(code);
      await guest.getByRole("button", { name: "Join", exact: true }).click();
    }),
  );
  const seats = [];
  await Promise.all(
    pages.map(async (page) => {
      await page.locator("time").filter({ hasText: /^↑/ }).waitFor();
      const seat = Number((await page.innerText("h1")).split(" · P").at(-1));
      seats[seat - 1] = page;
      await page.waitForFunction((i) => window.seatView.visible.includes(i), seat);
    }),
  );
  assert.equal(new Set(seats).size, 6);
  assert.equal(seats[0], host);
  const guest = seats[1];
  async function masks(...expected) {
    await host
      .waitForFunction((values) => window.seatView.masks?.join() === values.join(), expected, {
        timeout: 5000,
      })
      .catch(async (error) => {
        assert.deepEqual(await host.evaluate(() => window.seatView.masks), expected);
        throw error;
      });
  }
  await Promise.all(seats.map((page) => page.keyboard.down("ArrowLeft")));
  await masks(1, 1, 1, 1, 1, 1);
  await away(guest, () => masks(1, 0, 1, 1, 1, 1));
  await masks(1, 0, 1, 1, 1, 1);
  await Promise.all(seats.map((page) => page.keyboard.up("ArrowLeft")));
  await masks(0, 0, 0, 0, 0, 0);

  const draft = (i) => `draftcanary${i + 1}wasd`;
  await Promise.all(
    seats.map(async (page, i) => {
      await crossing(page).click();
      await crossing(page).pressSequentially(draft(i));
    }),
  );
  await masks(...seats.map(() => typing));
  await away(guest, () => masks(typing, 0, typing, typing, typing, typing));
  await masks(...seats.map(() => typing));
  await Promise.all(
    seats.map(async (page, i) => assert.equal(await crossing(page).inputValue(), draft(i))),
  );
  const start = await host.evaluate(() => window.seatView);
  await crossing(host).press("Escape");
  await host.keyboard.down("ArrowRight");
  await masks(2, typing, typing, typing, typing, typing);
  // Type the movement and tool hotkeys while another seat races.
  await Promise.all(seats.slice(1).map((page) => crossing(page).pressSequentially("wasderf")));
  await masks(2, typing, typing, typing, typing, typing);
  await host.waitForFunction(
    () => !window.seatView.visible.includes(2) && window.seatView.visible.includes(1),
  );
  await host.keyboard.up("ArrowRight");
  await masks(0, typing, typing, typing, typing, typing);
  const elapsed = (await host.evaluate(() => window.seatView.tick)) - start.tick;
  assert(elapsed > 0);
  // Each of the remaining four runners stops at a different point on the approach.
  await Promise.all(
    seats.slice(2).map(async (page, i) => {
      await crossing(page).press("Escape");
      await page.keyboard.down("ArrowRight");
      await page.waitForFunction((target) => window.seatView.x >= target, start.x + 60 * (i + 1));
      await page.keyboard.up("ArrowRight");
    }),
  );
  await masks(0, typing, 0, 0, 0, 0);
  const views = await Promise.all(
    seats.map(async (page, i) => {
      await page.waitForFunction((n) => window.seatView.visible.includes(n), i + 1);
      const { x, y, visible, leaked } = await page.evaluate(() => window.seatView);
      assert(!leaked);
      return { x, y, visible };
    }),
  );
  assert.equal(new Set(views.map(({ x, y }) => [x, y].join())).size, 6);
  assert(!views[0].visible.includes(2));
  assert(!views[1].visible.includes(1));
  assert.equal(await crossing(guest).inputValue(), `${draft(1)}wasderf`);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ sha, views, elapsed }));
} finally {
  await browser.close();
  await server?.close();
}
