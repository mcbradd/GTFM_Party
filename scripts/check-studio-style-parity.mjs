import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";
import { bank, gap, generateTerrain } from "../src/games/edition/terrain.ts";
import { buildPair, scoreTurn, standings } from "./studio/makerMatch.ts";

const seats = [0, 1, 2, 3, 4, 5];
const styles = ["GTFM_Party", "Chibinauts"];

function checkSeats(players, first) {
  assert.equal(players.length, 6);
  for (const i of seats) {
    assert.equal(players[i].seat, i);
    assert.equal(players[i].style, styles[(first + i) % 2]);
  }
}

export function compareReplay(a, b) {
  assert.equal(a.seed, b.seed);
  checkSeats(a.seats, 0);
  checkSeats(b.seats, 1);
  for (const i of seats) {
    const { style, art, ...left } = a.seats[i];
    const { style: other, art: alternate, ...right } = b.seats[i];
    assert.notEqual(style, other);
    assert.notDeepEqual(art, alternate, "presentation did not change");
    assert.deepEqual(left, right, `P${i + 1} mechanics differed across styles`);
  }
  assert(
    new Set(a.seats.map((s) => JSON.stringify(s.camera.slice(0, 2).map(({ x, y }) => [x, y]))))
      .size > 1,
    "all views followed one seat",
  );
}

// Each real room owns its clock. Compare all peer receipts within that
// room and the same requested controls across rooms. Exact tick equality
// between styles is tested separately with the identical input replay.
function verifyQuick(room) {
  let totals = seats.map(() => 0);
  assert.equal(room.rounds.length, 6);
  for (const [maker, round] of room.rounds.entries()) {
    assert.equal(round.maker, maker);
    assert.equal(round.user, maker % 2 ? (maker + 2) % 6 : maker);
    const expected = scoreTurn(maker, totals, round.scores);
    for (const [key, value] of Object.entries(expected)) assert.deepEqual(round[key], value);
    assert(!expected.ticks.includes(null));
    totals = expected.totals;
    assert.equal(round.controls.length, 6);
    for (const [seat, c] of round.controls.entries()) {
      assert.equal(c.seat, seat);
      assert.equal(c.delayMs, 0);
      assert.equal(c.start.x, 2);
      assert(Math.abs(c.start.y - 24.615) < 0.001);
      assert.equal(c.press.x, c.start.x);
      assert(Math.abs(c.press.y - c.start.y) < 0.01);
      assert(c.finish.x >= 90 && c.finish.y < 5);
      if (seat === round.user) {
        assert(c.jump.x >= 44.75);
        if (!maker) assert(c.peak.x >= 47 && c.peak.y >= 28);
        if (maker >= 4) assert(c.turn && c.drop);
        else assert(!c.turn && !c.drop);
      } else {
        assert.equal(c.jump, null);
        assert.equal(c.peak, null);
        assert(c.turn.x >= 50 && c.turn.x < 56 && c.turn.y > 16 && c.turn.y <= 17);
        assert(c.drop.x < 30 && c.drop.y > 4 && c.drop.y <= 11);
      }
    }
  }
  assert.deepEqual(
    room.totals,
    standings(
      room.rounds.map((r) => r.points),
      room.final,
    ),
  );
  assert.equal(room.rematch.match, 2);
  assert.equal(room.rematch.seed, room.seed);
}

export function compareRooms(a, b, mode = "Race") {
  assert.notEqual(a.code, b.code);
  assert.equal(a.build, b.build);
  for (const room of [a, b]) {
    assert.match(room.code, /^[A-Z]{6}$/);
    assert(Number.isSafeInteger(room.seed) && room.seed >= 0);
    const first = styles.indexOf(room.players[0].product);
    assert(first >= 0);
    checkSeats(room.players, first);
    for (const p of room.players) {
      assert.equal(p.product, p.style);
      assert.equal(buildPair(p), room.build);
      const twin = a.players.find((peer) => peer.style === p.style);
      assert.equal(p.sha, twin.sha);
      assert.equal(p.site, twin.site);
    }
    if (mode === "Quick") verifyQuick(room);
    else {
      assert.equal(mode, "Race");
      assert.equal(room.seed, 1008);
      const terrain = terrainReceipt(generateTerrain(room.seed, bank, gap)).id;
      for (const p of room.players) assert.equal(p.terrain, terrain);
      assert.equal(room.ticks.length, 6);
      for (const t of room.ticks.slice(0, 2)) assert(Number.isInteger(t) && t > 0);
      assert.deepEqual(room.ticks.slice(2), [null, null, null, null]);
    }
  }
  assert.notEqual(a.players[0].product, b.players[0].product);
  if (mode === "Quick") {
    for (const [i, round] of a.rounds.entries()) {
      const reverse = b.rounds[i];
      assert.equal(reverse.phrase, round.phrase);
      assert.deepEqual(
        reverse.controls.map((c) => c.delayMs),
        round.controls.map((c) => c.delayMs),
      );
    }
  }
}

// One browser. Reuse the simultaneous plans from check-landscape-races
// and the real opening controller. Keep one independent camera per seat.
// Hash full input/contact traces here to avoid sending megabytes over CDP.
async function replay({ seats, styles, first }) {
  const { initMatter, sweep } = await import("/src/games/edition/matter/solver.ts");
  await initMatter();
  const { preferences } = await import("/src/ui/settings/store.ts");
  const { crew } = (await import("/src/chibinauts/product/adapter.ts")).default;
  const { courseView } = await import("/src/games/edition/courseView.ts");
  const { river, courseBounds } = await import("/src/games/edition/river.ts");
  const { cpuCourse } = await import("/src/games/edition/cpuCourses.ts");
  const { openRace } = await import("/src/games/edition/raceLink.ts");
  const { landscapePlans, landscapeMove } = await import("/src/games/edition/landscapeRoute.ts");
  const { ferryPrint, ferryWorld, ferryStep, ferryExit, ferryRoute, pinFerry } = await import(
    "/src/games/edition/maker/opening.ts"
  );
  const { startTravel } = await import("/src/games/edition/matter/travel.ts");
  const { paintFerry } = await import("/src/games/edition/maker/paint.ts");
  const { raceScores } = await import("/src/core/raceScores.ts");
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 480;
  canvas.style.cssText = "width:1000px;height:480px;display:block";
  document.body.replaceChildren(canvas);
  const ctx = canvas.getContext("2d");
  function select(seat) {
    const presentation = styles[(first + seat) % 2];
    if (!preferences.preview({ presentation })) throw Error("Rejected presentation");
    return preferences.draft.presentation;
  }
  const digest = async (data) =>
    Array.from(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(data))),
      ),
    );
  const record = () =>
    seats.map((seat) => ({
      seat,
      style: select(seat),
      controls: [],
      contacts: [],
      camera: [],
      points: null,
    }));
  async function save(seed, records) {
    for (const s of records) {
      if (!s.tick || !s.camera.length || !s.contacts.length || !s.controls.length || !s.art)
        throw Error(`Missing P${s.seat + 1} observations`);
      s.art = await digest(s.art);
      s.controls = await digest(s.controls);
      s.contacts = await digest(s.contacts);
    }
    return { seed, seats: records };
  }
  function camera(row, tick, center, p) {
    if (!(p.x > 0 && p.x < 1000 && p.y > 0 && p.y < 480)) throw Error("Local player left view");
    row.camera.push({ tick, x: center.x, y: center.y, px: p.x, py: p.y });
    row.art ??= canvas.toDataURL();
  }
  async function race() {
    const rows = record();
    select(0);
    const scene = river(undefined, undefined, undefined, courseBounds, 1008);
    try {
      if (!openRace(scene, cpuCourse(scene.terrain).hash)) throw Error("Rejected generated course");
      scene.startRace();
      const views = rows.map((row) => {
        const view = courseView(canvas, canvas, () => {});
        view.startRace(scene);
        const collider = scene.racers[row.seat].body.collider(0);
        row.shape = [collider.radius(), collider.radius() + collider.halfHeight()];
        return view;
      });
      const idle = {
        direction: 0,
        vertical: 0,
        jump: false,
        use: false,
        take: false,
        down: false,
        dropPressed: false,
        nextDevice: false,
        nextCargo: false,
      };
      for (let wave = 0; wave < 3; wave++) {
        for (const i of seats) {
          const seat = (i + wave) % 6;
          const tool = landscapePlans(scene, seat)
            .next()
            .value.find((word) => scene.buildCrossing(seat, word, false));
          if (!tool) throw Error("Missing gear");
          rows[seat].controls.push(tool);
        }
        scene.race(seats.map(() => idle));
      }
      const prior = seats.map(() => ({ ...idle, up: false }));
      for (let tick = 0; tick < 120 / scene.dt && rows.some((r) => !r.tick); tick++) {
        const inputs = rows.map((row, i) => {
          const last = prior[i],
            move = landscapeMove(scene, i, last, tick);
          prior[i] = move;
          const input = {
            ...idle,
            ...move,
            vertical: Number(move.down) - Number(move.up),
            jump: move.up && !last.up,
            dropPressed: move.down && !last.down,
            use: move.use && !last.use,
            nextDevice: move.nextDevice && !last.nextDevice,
          };
          row.controls.push(input);
          return input;
        });
        scene.race(inputs);
        for (const [i, r] of scene.racers.entries()) {
          const row = rows[i];
          if (row.tick) continue;
          const p = r.body.translation();
          row.contacts.push([p.x, p.y, r.collected, r.switched, r.solved.size]);
          if (r.finished) row.tick = tick + 4;
          if (tick % 120 === 0 && !r.finished) {
            select(i);
            const v = views[i];
            v.follow(p);
            const q = v.project(p);
            ctx.clearRect(0, 0, 1000, 480);
            crew.draw(ctx, i, q, 1, 1);
            camera(row, tick, v.world({ x: 500, y: 240 }), q);
            select(0);
          }
        }
      }
      return await save(scene.terrain.seed, rows);
    } finally {
      scene.dispose();
    }
  }
  async function quick() {
    const rows = record();
    select(0);
    const stage = await pinFerry();
    const stamp = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
    const body = ferryPrint(stage)(stamp, []);
    if (typeof body === "string") throw Error(body);
    const edits = [{ body, stamp }];
    let field = await ferryWorld(edits);
    try {
      const riders = seats.map(() => startTravel(stage.from));
      const motions = seats.map((seat) => ({ seat, dx: 0, dy: 0 }));
      const walls = field.frame().surfaces;
      for (const row of rows) {
        select(row.seat);
        const side = sweep({ x: 1, y: 30 }, { x: -2, y: 0 }, walls);
        const floor = sweep({ x: 1, y: 26 }, { x: 0, y: -4 }, walls);
        if (!side.hits.length || !floor.hits.length) throw Error("Probe missed wall or floor");
        row.shape = [side.x, floor.y - 24];
      }
      select(0);
      for (let tick = 0; tick < 2400 && rows.some((r) => !r.tick); tick++) {
        const contacts = [];
        field.step(motions, ({ seat }, _, surfaces) => {
          const row = rows[seat],
            prev = riders[seat];
          if (row.tick) return prev;
          const input = ferryRoute(prev, seat % 2 === 0);
          row.controls.push(input);
          const next = ferryStep(prev, input, surfaces, () => contacts.push(seat));
          riders[seat] = next;
          row.contacts.push([next.x, next.y, next.hits, next.support?.id]);
          if (ferryExit(next)) row.tick = tick;
          return next;
        });
        if (contacts.length) {
          if (edits.length !== 1) throw Error("Spring used twice");
          riders[Math.min(...contacts)].vy = 570 / 40;
          edits.length = 0;
          field.dispose();
          field = await ferryWorld([], stage.decks);
        }
        if (tick === 0 || tick === 530 || tick === 630 || tick === 900) {
          for (const row of rows) {
            const local = row.seat,
              style = select(local);
            const view = paintFerry(canvas, { stage, edits, style, local, riders, run: true });
            camera(row, tick, view.unproject({ x: 500, y: 240 }), view.project(riders[local]));
          }
          select(0);
        }
      }
      for (const maker of seats) {
        const points = raceScores(
          maker,
          rows.map((r) => r.tick),
        );
        for (const row of rows) {
          row.points ??= [];
          row.points.push(points[row.seat]);
        }
      }
      return await save("Pin Ferry", rows);
    } finally {
      field.dispose();
    }
  }
  return { Race: await race(), Quick: await quick() };
}

async function local() {
  const server = await createServer({
    base: "/",
    server: {
      host: "127.0.0.1",
      port: Number(process.env.PORT ?? 5196),
      strictPort: true,
      hmr: false,
    },
  });
  await server.listen();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls.local[0]);
    const both = [];
    for (const first of [0, 1]) both.push(await page.evaluate(replay, { seats, styles, first }));
    for (const mode of ["Race", "Quick"]) {
      const a = both[0][mode],
        b = both[1][mode];
      compareReplay(a, b);
      const expected = mode === "Quick" ? [0.335, 0.615] : [14, 24];
      for (const s of a.seats)
        assert(
          expected.every((d, i) => Math.abs(s.shape[i] - d) < 0.0001),
          String(s.shape),
        );
      console.log(
        "H26 same controls",
        mode,
        a.seed,
        a.seats.map((s) => s.tick),
        a.seats[0].shape,
      );
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

if (import.meta.main) {
  const files = process.argv.slice(2);
  if (!files.length) await local();
  else {
    assert.equal(files.length, 3, "Expected race.json quick.json reverse-quick.json");
    const [race, a, b] = files.map((f) => JSON.parse(readFileSync(f, "utf8")));
    assert.equal(race.length, 2);
    compareRooms(...race);
    compareRooms(a, b, "Quick");
    assert.equal(a.build, race[0].build);
    for (const p of a.players) {
      const peer = race[0].players.find((other) => other.style === p.style);
      assert.equal(peer.sha, p.sha);
      assert.equal(peer.site, p.site);
    }
    if (process.env.RELEASE_SHA) assert.equal(a.build, process.env.RELEASE_SHA);
    console.log("H26 verified both online host orientations for Race and Quick", a.build);
  }
}
