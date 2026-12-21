import { openServer, capture, source } from "./control-host.mjs";
import { start, layout } from "./policy.mjs";
import { summary, validate } from "../level-qa2/observe.mjs";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const lowerLeft = process.argv.includes("--lower-left");
const root = process.env.QA3_OUT ?? "test-results/p3/" + source.slice(0, 8);
const out = lowerLeft ? join(root, "lower-left") : root;
const server = await openServer();
try {
  const tape = layout();
  tape.portrait = true;
  tape.reference[0][0].words[906] = "equip ball";
  tape.reference[0][1].words[600] = "equip steps";
  const p = await server.open(tape);
  const wire = await p.context().newCDPSession(p);
  const rows = [];
  const run = (t) => p.evaluate((t) => qa.run(t), t);
  const shot = async (name, t) => {
    if (t) await run(t);
    const r = await capture(p, out, "touch-" + name);
    const record = await p.evaluate(() => ({
      cam: qa.camera(),
      focused: document.hasFocus(),
      field: document.querySelector("#crossing input").value,
      mask: qa.trace.at(-1)[0][13],
      player: qa.trace.at(-1)[0].slice(3, 6),
    }));
    rows.push({ ...r, ...record });
    console.log(name, r.ticks, r.goal, record.mask, record.player);
    return r.goal;
  };
  const point = async (css) => {
    const box = await p.locator(css).boundingBox({ timeout: 3000 });
    if (!box) throw Error("Missing " + css);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  };
  const touch = (type, pt) =>
    wire.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: pt ? [pt] : [],
    });
  await start(p);
  await p.evaluate(() => {
    qa.reader = undefined;
    qa.pointers = [];
    for (const kind of ["pointerup", "pointermove", "pointerdown"])
      document.addEventListener(
        kind,
        (e) => {
          const t = qa.state().ticks;
          Object.defineProperty(e, "timeStamp", {
            value: qa.zero + (t * 1000) / 120 + 0.001,
          });
          qa.pointers.push([
            t,
            e.type,
            e.target.className,
            e.isTrusted,
            e.clientX,
            e.clientY,
          ]);
        },
        true,
      );
  });
  await run(2169);
  const key = (k) =>
    p.locator('[data-letter="' + k + '"]').tap({ timeout: 2500 });
  await key("b");
  await shot("typing", 2173);
  await p.locator("#crossing input").blur();
  await run(2188);
  await key("a");
  await shot("refocus", 2191);
  await key("Backspace");
  await key("Backspace");
  await p.locator("#crossing input").blur();
  await shot("ready", 2207);
  await p.evaluate(() => {
    const buttons = Array.from({ length: 17 }, (_, i) => ({
      pressed: [0, 15].includes(i),
      value: [0, 15].includes(i) ? 1 : 0,
    }));
    const pad = {
      mapping: "standard",
      id: "QA standard",
      index: 0,
      connected: true,
      axes: [1, 0, 1, 0],
      buttons,
    };
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => [pad],
    });
  });
  await shot("pad", 2220);
  await p.evaluate(() => {
    delete navigator.getGamepads;
  });
  await touch("Start", await point(".touch-act [data-key=KeyW]"));
  await run(2223);
  await touch("End");
  let cue = await shot("active", 2235);
  if (/steer right/i.test(cue)) {
    await run(2241);
    const origin = await point(".touch-move");
    if (lowerLeft) {
      origin.x = 72;
      origin.y = 460;
    }
    await touch("Start", origin);
    await touch("Move", { ...origin, x: origin.x + 55 });
    await shot("press", 2244);
    const first = await p.evaluate(() => {
      while (
        !/release sides|Chalk ×/i.test(qa.state().goal) &&
        qa.state().ticks < 2275
      )
        qa.step();
      return qa.state().ticks;
    });
    await shot("release", first);
    await run(first + 6);
    await touch("End");
    await shot("released", first + 18);
  }
  await shot("receipt", 2288);
  await shot("landing", 2329);
  await p.evaluate(() => qa.run());
  const host = await p.evaluate(summary, 0);
  const other = await p.evaluate(() => ({
    pointers: qa.pointers,
    queue: qa.schedule.filter(([s, t]) => !s && t >= 2160 && t < 2400),
  }));
  writeFileSync(
    join(out, "touch.json"),
    JSON.stringify({ source, rows, host, other }),
  );
  validate(host);
  console.log("contact", host.contact?.[0], "first", host.first);
} finally {
  await server.close();
}
