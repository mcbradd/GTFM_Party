// Focused regression for the former direct-to-flag solution.

import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { river, courseBounds } = await server.ssrLoadModule("/src/games/edition/river.ts");
  const start = (seed = 1) => {
    const s = river(undefined, undefined, undefined, courseBounds, seed);
    s.lineUp();
    s.startRace();
    return s;
  };
  const idle = {
    direction: 0,
    vertical: 0,
    jump: false,
    down: false,
    dropPressed: false,
    use: false,
    take: false,
    nextCargo: false,
    nextDevice: false,
  };
  // Isolate contact at the truss, then clear sky off the starting bank.
  // Use the same public builds, steering and collision masks as the race.
  for (const [name, outcome, x] of [
    ["plane", "Crash landing", 317],
    ["blimp", "Bounced off", 317],
    ["jet", "Engine blew", 317],
    ["flying horse", "Bounced off", 317],
    ["hot air balloon", "Balloon popped", 135],
    ["jetpack", "Boost stopped", 135],
    ["helicopter", "Lift spent", -160],
  ]) {
    const s = start();
    const r = s.racers[0];
    r.body.setTranslation({ x, y: 295 }, true);
    assert.ok(s.buildCrossing(0, name));
    const vehicle = s.buildsBySeat[0][0];
    let flew = false;
    for (let k = 0; k < 450 && !r.impactTicks; k++) {
      s.race(
        s.racers.map((_, i) =>
          i
            ? idle
            : {
                ...idle,
                use: k === 4,
                jump: k === 4 || k === 21,
                vertical: -1,
                direction: k > 4 && x === 317 ? 1 : 0,
              },
        ),
      );
      if (r.mode?.item === vehicle) flew = true;
      if (x === 317) assert.ok(vehicle.body.translation().x + vehicle.w / 2 <= 510);
      if (x === -160 && k === 220) assert.ok(r.mode && r.body.translation().y < 0);
    }
    assert.ok(flew || vehicle.pickupOnly);
    assert.match(r.impact, new RegExp(outcome), name);
    assert.ok(!r.mode && !r.liftTicks);
    if (name === "jet") assert.ok(vehicle.blast);
    if (outcome === "Bounced off") assert.ok(vehicle.body.linvel().x < 0);
    s.dispose();
  }
  const spans = ["plank", "bridge", "walkway", "beam", "platform", "footbridge"];
  const gear = ["jetpack", "parachute", "rocket pack", "wings", "jet belt", "kite"];
  const craft = ["plane", "helicopter", "blimp", "drone", "magic carpet", "jet"];
  const kits = [
    "grappling hook",
    "climbing harness",
    "ascender",
    "climbing claws",
    "ice axe",
    "rope gun",
  ];

  const average = [];
  for (const fly of [false, true]) {
    const results = [];
    for (let seed = 0; seed < 6; seed++) {
      const s = start(seed);
      const rests = s.racers.map(() => new Set());
      const times = Array(6).fill(null);
      const log = Array(6).fill("");
      for (let i = 0; i < 6; i++) s.buildCrossing(i, spans[i]);
      for (let k = 0; k < 120 * 42; k++) {
        const commands = s.racers.map((r, i) => {
          const { x, y } = r.body.translation(),
            v = r.body.linvel();
          const own = s.buildsBySeat[i];
          if (r.finished) {
            times[i] ??= k;
            return idle;
          }
          if (r.rested < 0) rests[i].add(r.rested);
          if (x > 752 && own.length === 1) s.buildCrossing(i, gear[i]);
          if (x > 1040 && own.length === 2) s.buildCrossing(i, fly ? craft[i] : kits[i]);
          if (
            ["Crash landing", "Engine blew", "Bounced off", "Lift spent · find a ledge"].includes(
              r.impact,
            )
          )
            log[i] = r.impact;
          if (fly && own.length >= 3 && !log[i]) {
            if (r.mode) return { ...idle, direction: x < s.flag.x ? 1 : 0, vertical: -1 };
            return { ...idle, use: !!r.target?.flying };
          }
          if (fly && log[i] && own.length === 3) s.buildCrossing(i, kits[i]);
          if (r.tether) return idle;
          const near = Math.abs(s.flag.x - x) < 10;
          const creek = s.terrain.path.creek;
          const direction = near ? 0 : Math.sign(s.flag.x - x);
          const jump =
            !!r.grace &&
            (near ||
              (y > 320 && Math.abs(x - creek.right) < 120) ||
              s.terrain.jumpAhead(x, y + 24, direction) ||
              (x > 270 && Math.abs(v.x) < 10));
          return { ...idle, direction, jump, vertical: jump ? -1 : 0 };
        });
        s.race(commands);
        if (times.every(Boolean)) break;
      }
      assert.ok(times.every(Boolean), "All racers must finish after adapting");
      assert.ok(
        rests.every((landings) => landings.size >= 6),
        "A racer bypassed the terrain",
      );
      if (fly) assert.ok(log.every(Boolean), "Expected every diagonal flight to hit a support");
      results.push(...times);
      s.dispose();
    }
    const seconds = results.reduce((a, b) => a + b, 0) / results.length / 120;
    average.push(seconds);
    console.log(
      fly ? "Diagonal flight then recovery" : "Ground and climbing",
      results.length,
      "finishes, mean",
      seconds.toFixed(2),
      "seconds",
    );
  }
  assert.ok(average[1] >= average[0] * 0.95, "Direct flight gained more than five percent");
} finally {
  await server.close();
}
