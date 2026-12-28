import { idle, sample } from "../item-qa/simulation.mjs";

const groups = {
  land: "roll stride pedal race skate",
  water: "paddle float swim surf dive waterjet ferry",
  fall: "sail glide brake",
  launch: "bounce spring fan vault lift thrust flap rotor drone",
  grip: "climb step",
  line: "line",
};
export function family(role) {
  return Object.keys(groups).find((k) => groups[k].split(" ").includes(role));
}
const projectiles = new Set([
  "grappling hook",
  "rope gun",
  "grapnel",
  "grappling gun",
  "grapple gun",
  "grappling line",
  "tether",
  "harpoon",
  "harpoon gun",
  "speargun",
  "spear gun",
]);
export const rigRole = (word) => (projectiles.has(word) ? "line" : "climb");

export function toolTrial(g, word, role, seat, shared, scenario) {
  const kind = family(role);
  // The original cliff, bank, hook and cap are generation 8 geometry.
  // The current Demo course has open water here. Its walls are exercised by J07.
  const cliff = ["grip", "line", "launch"].includes(kind);
  const s = g.river(
    undefined,
    undefined,
    undefined,
    g.courseBounds,
    0,
    false,
    cliff ? 8 : undefined,
  );
  const observations = { seat, shared, scenario };
  const checks = [];
  function check(name, expected, actual) {
    checks.push({
      name,
      expected,
      actual,
      ok: JSON.stringify(expected) === JSON.stringify(actual),
    });
  }
  try {
    s.lineUp();
    s.startRace();
    const racer = s.racers[seat],
      rival = s.racers[(seat + 1) % 6];
    const tick = (n, input = {}) => {
      const commands = idle.map((m) => ({ ...m, ...input }));
      for (let i = 0; i < n; i++) s.race(commands);
    };
    tick(24);
    check("build", true, s.buildCrossing(seat, word, shared));
    tick(5);
    const gear = s.buildsBySeat[seat][0];
    const held = (r) => r.rig === gear || r.tools.get(role) === gear;
    const credit = () => racer.assists.has(gear.useKey);
    check("pickup", true, held(racer));
    check("idle credit", false, credit());
    check(
      "passive theft",
      false,
      s.racers.some((r) => r !== racer && held(r)),
    );
    // Seed zero has a cliff centred at 188, above a bank. Its left lip
    // extends to 64, well beyond the continuous rock face.
    const x = scenario === "gap" ? 70 : 188;
    const place = (x, y, vy = 0) => {
      for (const r of s.racers) {
        r.body.setTranslation({ x, y }, true);
        r.body.setLinvel({ x: 0, y: vy }, true);
      }
    };
    place(x, g.bank - 24);
    tick(10);
    if (kind === "water") {
      tick(4, { direction: 1 });
      check("dry land cannot swim", sample(rival.body), sample(racer.body));
      check("no dry credit", false, credit());
    }
    if (kind === "water") place(500, g.water + 10);
    if (kind === "fall") {
      place(135, 140, 240);
      tick(1);
    }
    if (scenario === "grace") place(x, g.bank - 32);
    observations.start = sample(racer.body);
    if (["land", "water", "fall"].includes(kind)) {
      tick(8, { direction: 1 });
      const [px, py, vx, vy] = sample(racer.body),
        [cx, cy, cvx, cvy] = sample(rival.body);
      check(
        "travel",
        true,
        ["glide", "brake"].includes(role) ? vy < cvy && py < cy : vx > cvx && px > cx,
      );
      if (["surf", "ferry", "float"].includes(role)) check("buoyancy", true, py < cy);
      if (role === "waterjet") {
        tick(20, { direction: 1 });
        check("spent", false, racer.tools.has(role));
      }
    } else {
      let differentAt = null;
      let activation = false;
      let apex = 0;
      let launches = 0;
      let lastSpeed = observations.start[3];
      observations.jumpFrames = 0;
      for (let frame = 1; frame <= 160; frame++) {
        const jump =
          frame === 1 ||
          scenario === "drop" ||
          (scenario === "drift" && frame <= 60 && frame % 2 === 1);
        tick(1, {
          jump,
          direction: scenario === "drift" && frame > 20 && frame < 60 ? -1 : 0,
          down: scenario === "drop" && frame === 2,
        });
        const body = sample(racer.body);
        if (body[3] < -g.jumpSpeed * 0.6 && lastSpeed - body[3] > g.jumpSpeed * 0.75) launches++;
        lastSpeed = body[3];
        observations.jumpFrames++;
        if (frame === 1) observations.first = [body, racer.rising?.tool, credit()];
        if (s.racers.some((r) => r.rising || r.tether || r.gripping || r.chalkGrip) || credit())
          activation = true;
        if (
          differentAt === null &&
          s.racers.some((r) => sample(r.body).some((v, i) => Math.abs(v - body[i]) > 0.01))
        )
          differentAt = frame;
        apex = Math.max(apex, observations.start[1] - body[1]);
      }
      check("no air climb", false, activation);
      check("ordinary jump", null, differentAt);
      check("impulses", scenario === "grace" ? 0 : 1, launches);
      const height = g.jumpSpeed ** 2 / (2 * g.gravity);
      check(
        "single jump height",
        true,
        scenario === "grace"
          ? apex < 1
          : scenario === "drop"
            ? apex > 3 && apex < 5
            : Math.abs(apex - height) < 2,
      );
      check(
        "returned to bank",
        true,
        s.racers.every((r) => r.grace && Math.abs(r.body.translation().y - g.bank + 24) < 1),
      );
      check("jump keeps equipment", true, held(racer));
      check("jump earns no credit", false, credit());
      // Re-centre all six after drift. Only the explicit transport input
      // may operate a shot or powered crossing. Grip tools remain inert.
      place(188, g.bank - 24);
      tick(10);
      tick(1, { fly: true });
      if (kind === "grip") {
        tick(120, { fly: true });
        check(
          "no grip ascent",
          true,
          s.racers.every(
            (r) => !r.rising && !r.tether && Math.abs(r.body.translation().y - g.bank + 24) < 1,
          ),
        );
      } else {
        if (kind === "line") check("shot", true, !!racer.tether);
        else check("engage", role, racer.rising?.tool);
        tick(310);
        check(
          "land on cap",
          true,
          Math.abs(racer.body.translation().y + 24 + 17) < 2 && !!racer.grace,
        );
        check(
          "all bare racers stay below",
          true,
          s.racers.every((r) => r === racer || r.body.translation().y > 200),
        );
        if (kind === "line") {
          tick(1, { fly: true });
          tick(260);
          check(
            "spent rope cannot lift rivals",
            true,
            s.racers.every((r) =>
              r === racer ? r.body.translation().y < 0 : r.body.translation().y > 200,
            ),
          );
        }
      }
    }
    check("creator credit", kind !== "grip", credit());
    check(
      "rival credit",
      false,
      s.racers.some((r) => r !== racer && r.assists.has(gear.useKey)),
    );
    observations.end = sample(racer.body);
    observations.bare = sample(rival.body);
  } catch (e) {
    check("exception", "none", e.message);
  } finally {
    s.dispose();
  }
  return { observations, checks };
}
