import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { capture, issue, setup, source } from "./control-host.mjs";

const [dest = "test-results/p2/frozen", mode] = process.argv.slice(2);
const out = resolve(dest);
const b = await setup(4552);
async function edit(portrait) {
  const type = portrait ? "portrait" : "wide",
    rows = [];
  const shot = async (name) => {
    const r = await capture(page, out, `${type}-${name}`);
    console.log(
      type,
      name,
      r.locator ?? "-",
      r.info.slice(0, 35),
      decodeURIComponent(r.hash).slice(-52),
    );
    rows.push(r);
    return r;
  };
  const profile = 113150;
  const opening = issue({ profile, stone: 3170 });
  const opts = { profile, block: 1, portrait };
  let page = await b.open(opts);
  const input = () => page.getByRole("combobox", { name: "Course piece" });
  const preview = async () => {
    await input().fill("climbing chalk");
    await input().blur();
  };
  const view = async () => {
    const s = await page.evaluate(() => ({
      arena: document.querySelector(".arena").getBoundingClientRect().toJSON(),
      edge: Math.max(
        ...["#raceGoal", "#chalkPlacement"].map(
          (id) => document.querySelector(id)?.getBoundingClientRect().bottom ?? 0,
        ),
      ),
      width: document.querySelector("canvas").clientWidth,
    }));
    // Lower right corner of the visible overview, just inside the map.
    const x = s.width / 2 + Math.min(1.25, s.width / 800) * 372;
    const y = s.edge + Math.min(1.25, s.width / 800) * 100;
    if (portrait) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await page.evaluate(() => qa.paintOnce());
  };
  let touch;
  const pointer = async (act, [u, v]) => {
    // Screen fractions in the visible arena after navigating by the minimap.
    if (portrait && act === "move") await page.evaluate(() => qa.paintOnce());
    const box = await page.locator(".arena").boundingBox();
    const x = box.x + box.width * u,
      y = box.y + box.height * v;
    if (portrait) {
      touch ??= await page.context().newCDPSession(page);
      const kind = { down: "touchStart", move: "touchMove", up: "touchEnd", cancel: "touchCancel" }[
        act
      ];
      await touch.send("Input.dispatchTouchEvent", {
        type: kind,
        touchPoints: ["up", "cancel"].includes(act) ? [] : [{ x, y, id: 7 }],
      });
    } else {
      if (act !== "up") await page.mouse.move(x, y);
      if (act === "down") await page.mouse.down();
      if (act === "up") await page.mouse.up();
    }
  };
  const near = [0.48, 237 / 480],
    far = [0.67, 304 / 480],
    stone = [0.57, 285 / 480],
    past = [0.75, 283 / 480];
  const click = async (v) => {
    await pointer("down", v);
    await pointer("up", v);
  };
  const undo = () => page.locator("#undo").click();
  const link = async () => {
    await page.locator("#copyCourse").click();
    await page.waitForFunction(
      () => document.querySelector("#copyCourse").textContent === "Copied!",
    );
    return new URL(await page.evaluate(() => navigator.clipboard.readText())).hash;
  };
  const reload = async (hash) => {
    await page.close();
    touch = undefined;
    page = await b.open({ ...opts, editorLink: hash });
    const r = await shot(`reopen-${rows.length}`);
    assert.equal(r.hash, hash);
    await view();
  };
  try {
    await preview();
    await shot("opening");
    await reload(opening);
    await preview();
    if (portrait) await pointer("down", near);
    else await pointer("move", near);
    await shot("preview-launch");
    if (!portrait) await pointer("down", near);
    await pointer("up", near);
    const a = await shot("placed-launch");
    const launch = await link();
    assert.equal(launch, a.hash);
    await reload(launch);
    await shot("zoomed-launch");
    await pointer("down", near);
    await pointer("move", stone);
    await shot("denied-preview");
    await pointer("up", stone);
    const denied = await shot("denied-release");
    assert.equal(denied.hash, launch);
    await undo();
    const cancel = await shot("cancel");
    assert.equal(cancel.hash, launch);
    await pointer("down", near);
    await pointer("move", far);
    const projection = await shot("preview-detour");
    assert.equal(projection.hash, launch);
    await pointer("up", far);
    const moved = await shot("detour");
    const detour = await link();
    assert.equal(detour, moved.hash);
    assert.notEqual(detour, launch);
    await undo();
    const restored = await shot("undo");
    assert.equal(restored.hash, launch);
    await reload(detour);
    await shot("zoomed-detour");
    await pointer("down", stone);
    await pointer("move", past);
    await shot("moving-stone");
    await pointer("up", past);
    const clear = await shot("cleared");
    assert.notEqual(clear.hash, detour);
    await undo();
    const back = await shot("restored");
    assert.equal(back.hash, detour);
    await click(far);
    await page.locator("#removePiece").click();
    await shot("removed");
    await undo();
    const again = await shot("back");
    assert.equal(again.hash, detour);
    fs.writeFileSync(
      resolve(out, `${type}.json`),
      JSON.stringify({ source, profile, portrait, launch, detour, rows }, null, 2),
    );
  } finally {
    await page.close();
  }
}
try {
  if (mode !== "portrait") await edit(false);
  if (mode !== "wide") await edit(true);
} finally {
  await b.close();
}
