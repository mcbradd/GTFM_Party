// Reuse the packet wire and controls recorder from loop 01. Build-only hooks
// extend the independent physics snapshot. No tests set a body, use or clock result.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { prepare } from "../level-qa/drive.mjs";
import { server } from "../level-qa/host.mjs";
export const source = execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim();

function extra(src, id) {
  if (!id.endsWith("/edition/party.ts")) return;
  function patch(mark, next) {
    assert.equal(src.split(mark).length, 2, `Expected single ${mark}`);
    src = src.replace(mark, next);
  }
  patch(
    "startSharedCourse(cpuCourse(globalThis.qa.test.profile%6,rematches,scene.terrain.seed).hash);",
    "startSharedCourse(qa.test.links?.[maker]??(maker===0?qa.test.link:undefined)??cpuCourse(qa.test.profile%6,rematches,scene.terrain.seed).hash);",
  );
  patch(
    "if (!maker && !room) assign();",
    'if (!maker && !room) assign(); if (qa.test?.editorLink && room&&maker===0) history.replaceState(null,"",qa.test.editorLink);',
  );
  patch(
    "const hash=cpuCourse(qa.test.profile%6,rematches,scene.terrain.seed).hash;",
    `
   const hash=qa.test.links?.[maker]??(maker===0?qa.test.link:undefined)??cpuCourse(qa.test.profile%6,rematches,scene.terrain.seed).hash;`,
  );
  patch(
    "qa.open=()=>{",
    `
   qa.course=()=>new URL(raceLink(scene)).hash;
   qa.open=()=>{`,
  );
  patch(
    "[...route.attempts].map(([v,n])=>[v.name,v.creator,n])];",
    `
   [...route.attempts].map(([v,n])=>[v.name,v.creator,n]),{
     pursuits:[...(route.pursuits??[])].map(([bag,state])=>[scene.props.indexOf(bag),state.first,state.steps]),
     pursuing:route.pursuing?scene.props.indexOf(route.pursuing):-1,
     bags:scene.props.flatMap((b,k)=>b.climbingChalk?[[k,b.creator??null,b.body.translation().x,b.body.translation().y,
       scene.objectLayer(b),b.body.isEnabled(),r.usedPickups.has(b),r.chalk?.item===b]]:[]),
     builds:scene.buildsBySeat[i].map(b=>[b.name,b.creator,scene.props.indexOf(b)]),
     actions:[seats[i].up,seats[i].down,seats[i].use,seats[i].take,seats[i].direction],
     at:[r.body.linvel().x,r.body.linvel().y],
   }];`,
  );
  return src;
}
export function issue({ profile, layout = profile % 6, bag, stone, objective }) {
  const [parcel, pieces, trigger] = structuredClone(
    objective ??
      [
        [[728, 268], [["fixed tiny crate", 242, 300.75]], false],
        [[805, 290], [], false],
        [null, [["fixed tiny triggered bell", 228, Math.fround(306.8)]], true],
        [null, [["left dragon", 620, 269]], false],
        [0, [["fixed tiny crate", 250, 300.75]], false],
        [[728, 268], [["fixed tiny crate", 242, 300.75]], false],
      ][layout],
  );
  if (stone) pieces.push(["fixed stone", stone, 285]);
  if (bag) pieces.push(["climbing chalk", ...bag]);
  return `#race=6.${encodeURIComponent(JSON.stringify([profile, parcel, pieces, trigger, 0]))}`;
}
export const setup = async (port = 4552, observer) => {
  const b = await server(
    port,
    observer
      ? (source, id) => {
          const normal = extra(source, id);
          if (normal !== undefined) return observer(normal, id) ?? normal;
        }
      : extra,
  );
  const open = async (opts) => {
    const task = { block: 0, maker: 0, seconds: 45, humans: [0], reference: [{}], ...opts };
    if (!task.link) task.link = issue(task);
    const portrait = !!task.portrait;
    const page = await b.open(task, prepare, {
      viewport: portrait ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      hasTouch: portrait,
      reducedMotion: portrait ? "reduce" : "no-preference",
      permissions: ["clipboard-read", "clipboard-write"],
    });
    return page;
  };
  return { open, close: b.close };
};
export async function capture(page, out, stem, seat = 0, paint = true) {
  mkdirSync(out, { recursive: true });
  const meta = await page.evaluate(
    ([seat, paint]) => {
      const q = seat ? qa.guest : qa;
      if (paint) q.paintOnce();
      const { ticks, goal, info, hash, phase, maker } = q.state();
      return {
        profile: q.test.profile,
        seat: q.test.seat,
        ticks,
        maker,
        phase,
        goal,
        info,
        locator: document.querySelector("#chalkPlacement")?.textContent,
        hash: phase === "build" ? q.course() : hash,
      };
    },
    [seat, paint],
  );
  const path = resolve(out, `${stem}.png`);
  if (seat) {
    await page.locator("#peer").screenshot({ path });
    await page.evaluate(() => scrollTo(0, 0));
  } else await page.screenshot({ path });
  const row = { ...meta, source, viewport: page.viewportSize(), stem };
  writeFileSync(resolve(out, `${stem}.json`), JSON.stringify(row, null, 2));
  return row;
}

// Keep the original cadence even at captures. Draw the guest only on the
// normal one-in-three step. Never issue an extra frame to the control loop.
export async function shots(p, out, stem, times, dual = false) {
  const records = [];
  for (const t of times) {
    if (dual) assert.equal(t % 3, 1);
    const data = await p.evaluate((t) => {
      qa.run(t - 1);
      qa.paint = true;
      if (qa.guest) qa.guest.paint = true;
      qa.step();
      qa.paint = false;
      if (qa.guest) qa.guest.paint = false;
      return qa.trace.at(-1).map((s) => [s[3], s[4], s[5], s[10], s[13], s[27].bags]);
    }, t);
    for (const i of dual ? [0, 1] : [0]) {
      const meta = await capture(p, out, `${stem}-${t}-P${i + 1}`, i, false);
      records.push({ ...meta, t, players: data });
    }
  }
  writeFileSync(resolve(out, `${stem}-frames.json`), JSON.stringify(records));
  return records;
}
