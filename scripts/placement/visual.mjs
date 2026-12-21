import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { runtime } from "../item-qa/catalog.mjs";
import { idle } from "../item-qa/simulation.mjs";

const output = "test-results/placement/visual";
mkdirSync(output, { recursive: true });
const game = await runtime();
const browser = await chromium.launch();
try {
  await game.server.listen();
  const page = await browser.newPage();
  const origin = game.server.resolvedUrls.local[0];
  await page.route(origin, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><canvas width=1000 height=480></canvas>",
    }),
  );
  await page.goto(origin);
  await page.exposeFunction("saveFrame", (name, png) =>
    writeFileSync(`${output}/${name}.png`, Buffer.from(png.split(",")[1], "base64")),
  );
  const report = await page.evaluate(async (idle) => {
    const { river, R, courseBounds, bank } = await import("/src/games/edition/river.ts");
    const { coursePiece } = await import("/src/games/edition/words.ts");
    const { painter } = await import("/src/games/edition/draw.ts");
    await R.init();
    const canvas = document.querySelector("canvas"),
      c = canvas.getContext("2d", { willReadFrequently: true });
    const checks = [],
      images = [];
    const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });
    function world() {
      const scene = river(undefined, undefined, undefined, courseBounds, 0);
      scene.lineUp();
      return scene;
    }
    const views = [
      ["owner", 0, false],
      ["rival", 5, false],
      ["reduced", 0, true],
      ["rival-reduced", 5, true],
    ];
    // Use the production six-seat painter and minimum race zoom. Freeze the
    // clock for same-frame comparisons so ambient animation cannot pass a test.
    function render(scene, view, x, y) {
      c.reset();
      c.fillText = c.strokeText = () => {};
      c.translate(500, 240);
      c.scale(1.35, 1.35);
      c.translate(-x, -y);
      painter(c)(scene, 1200, undefined, undefined, undefined, undefined, undefined, 0, {
        seat: view[1],
        maker: 0,
        reduced: view[2],
      });
      return c.getImageData(0, 0, 1000, 480).data;
    }
    async function save(name) {
      images.push(name);
      await window.saveFrame(name, canvas.toDataURL());
    }
    function difference(a, b, x = 500, y = 240, w = 120, h = 120) {
      let n = 0;
      for (let row = Math.max(0, y - h); row < Math.min(480, y + h); row++)
        for (let col = Math.max(0, x - w); col < Math.min(1000, x + w); col++) {
          const i = (row * 1000 + col) * 4;
          if (
            Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) >
            60
          )
            n++;
        }
      return n;
    }
    function advance(scene, n) {
      for (let i = 0; i < n; i++) scene.race(idle);
    }
    const climb = world();
    check("equip", climb.buildCrossing(0, "equip ladder"));
    climb.startRace();
    advance(climb, 25);
    climb.race(idle.map((m, i) => ({ ...m, jump: i === 0 })));
    const runner = climb.racers[0];
    check("step takeoff", runner.rising?.tool === "step", runner.rising);
    advance(climb, 48);
    const motion = runner.rising;
    if (motion) {
      for (const view of views) {
        const name = `rails-${view[0]}`;
        const y = runner.body.translation().y;
        const x = runner.body.translation().x;
        const a = render(climb, view, x, y);
        await save(name);
        const tool = runner.activeTool;
        runner.rising = runner.activeTool = undefined;
        const b = render(climb, view, x, y);
        runner.rising = motion;
        runner.activeTool = tool;
        const up = difference(a, b, 500, 125, 80, 55),
          down = difference(a, b, 500, 355, 80, 55);
        check(`${name} above and below`, up > 30 && down > 30, { up, down });
        for (const [end, cy] of [
          ["feet", bank - 80],
          ["hook", motion.hook.y + 104],
        ]) {
          const frame = render(climb, view, x, cy);
          await save(`${name}-${end}`);
          runner.rising = runner.activeTool = undefined;
          const background = render(climb, view, x, cy);
          runner.rising = motion;
          runner.activeTool = tool;
          const strip = difference(frame, background, 500, end === "feet" ? 20 : 460, 40, 19);
          check(`${name} crosses clipped edge ${end}`, strip > 30, strip);
        }
      }
    }
    check("step in progress", motion?.tool === "step");
    climb.dispose();

    for (const word of ["ice", "ladder", "bomb"]) {
      const scene = world(),
        item = coursePiece(word),
        fire = coursePiece("fire");
      const x = 235,
        y = bank - item.h / 2;
      scene.drop(item, { x, y });
      scene.drop(fire, { x: x + (item.w + fire.w) / 2 + 1, y: bank - fire.h / 2 });
      scene.startRace();
      const [subject, source] = scene.props;
      let previous = 0;
      for (const tick of [24, 48, 58, 84, 108, 144]) {
        if (tick === 84) source.burning = false;
        advance(scene, tick - previous);
        previous = tick;
        const info = { warmth: subject.warmth, burst: subject.burstTicks };
        check(
          `${word} state ${tick}`,
          tick < 84
            ? subject.warmth === Math.min(tick, 48) || (word === "bomb" && subject.burstTicks >= 0)
            : word === "bomb"
              ? subject.burstTicks === 0
              : tick < 108
                ? subject.warmth > 0 && subject.warmth < 48
                : !subject.warmth,
          info,
        );
        for (const view of views) {
          const name = `${word}-${tick}-${view[0]}`;
          const a = render(scene, view, x, y);
          await save(name);
          const { warmth, burstTicks } = subject;
          subject.warmth = subject.burstTicks = undefined;
          const cold = render(scene, view, x, y);
          Object.assign(subject, { warmth, burstTicks });
          const pixels = difference(
            cold,
            a,
            500,
            240,
            Math.floor(item.w * 0.67) + 12,
            Math.floor(item.h * 0.67) + 40,
          );
          check(name, word === "bomb" || tick < 108 ? pixels >= 12 : pixels === 0, pixels);
        }
      }
      scene.dispose();
    }
    const personal = world();
    personal.startRace();
    advance(personal, 25);
    check("personal ladder", personal.buildCrossing(0, "ladder"));
    check("personal fire", personal.buildCrossing(0, "fire"));
    advance(personal, 58);
    const ladder = personal.crossings[0][0];
    const at = ladder.body.translation();
    check("owner heat", ladder.warmth === 48);
    for (const view of views) {
      const visible = render(personal, view, at.x, at.y);
      await save(`private-${view[0]}`);
      const heat = ladder.warmth;
      ladder.warmth = 0;
      const cold = render(personal, view, at.x, at.y);
      ladder.warmth = heat;
      const pixels = difference(visible, cold, 500, 240, 45, 130);
      check(`private heat ${view[0]}`, view[1] === 0 ? pixels >= 12 : pixels === 0, pixels);
    }
    personal.dispose();
    const crowd = world();
    crowd.startRace();
    for (const [seat, word] of ["ladder", "ball", "balloon", "pole", "fan", "wing"].entries()) {
      check(`equip ${word}`, crowd.buildCrossing(seat, `equip ${word}`));
      advance(crowd, 1);
    }
    advance(crowd, 25);
    crowd.race(idle.map((m) => ({ ...m, jump: true })));
    check(
      "simultaneous takeoff",
      crowd.racers.every((r) => r.rising),
      crowd.racers.map((r) => r.rising?.tool),
    );
    advance(crowd, 15);
    for (const view of views) {
      render(crowd, view, 135, 220);
      await save(`overlap-${view[0]}`);
    }
    crowd.dispose();

    const blasts = world();
    for (let i = 0; i < 6; i++) {
      const x = 135 + (i - 2.5) * 76;
      blasts.drop(coursePiece("bomb"), { x, y: 205 });
      blasts.drop(coursePiece("fire"), { x, y: 175 });
    }
    blasts.startRace();
    advance(blasts, 58);
    const charges = blasts.props.filter((p) => p.word === "bomb");
    check("six simultaneous bursts", charges.filter((p) => p.burstTicks > 0).length === 6);
    for (const view of views) {
      const active = render(blasts, view, 135, 205);
      await save(`burst-line-${view[0]}`);
      const ticks = charges.map((p) => p.burstTicks);
      for (const p of charges) p.burstTicks = 0;
      const spent = render(blasts, view, 135, 205);
      for (const [i, p] of charges.entries()) {
        p.burstTicks = ticks[i];
        const x = Math.round(500 + (i - 2.5) * 76 * 1.35);
        const rays = difference(active, spent, x, 240, 50, 60);
        check(`burst ${i} ${view[0]}`, rays > 12 && rays < 5000, rays);
      }
      check(
        `burst leaves racers clear ${view[0]}`,
        difference(active, spent, 500, 360, 70, 45) === 0,
      );
    }
    blasts.dispose();

    const gallery = world();
    for (const [word, x, y] of [
      ["boat", 500, 330],
      ["anvil", 368, 285],
      ["plane", 305, 115],
      ["coin", 180, 100],
      ["ladder", 235, 238],
      ["lava", 65, 90],
    ]) {
      gallery.drop(coursePiece(word), { x, y });
    }
    gallery.startRace();
    for (const t of [1, 18, 25]) {
      advance(gallery, t);
      for (const view of views) {
        render(gallery, view, 330, 225);
        await save(`roles-${t}-${view[0]}`);
      }
    }
    gallery.dispose();
    return { images, checks };
  }, idle);
  writeFileSync(`${output}/report.json`, JSON.stringify(report, null, 2));
  const failures = report.checks.filter((c) => !c.ok);
  console.log(report.images.length, "frames", report.checks.length, "checks", failures);
  assert.equal(failures.length, 0);
} finally {
  await browser.close();
  await game.server.close();
}
