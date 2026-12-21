import { idle, sample } from "../item-qa/simulation.mjs";

const groups = {
  land: "roll stride pedal race skate",
  water: "paddle float swim surf dive waterjet ferry",
  fall: "sail glide brake",
  launch: "bounce spring fan vault lift thrust flap step",
  grip: "climb",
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
  const s = g.river(undefined, undefined, undefined, g.courseBounds, 0);
  const kind = family(role);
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
      tick(1, { jump: true });
      observations.first = [sample(racer.body), racer.rising?.tool, credit()];
      if (scenario === "gap" || scenario === "grace") {
        check("no air climb", false, !!racer.rising);
        tick(75);
        check("ordinary jump", sample(rival.body), sample(racer.body));
      } else if (scenario === "drop" || scenario === "drift") {
        check("engage", role, racer.rising?.tool);
        if (scenario === "drift") {
          tick(35);
          for (let i = 0; i < 45 && racer.rising; i++) tick(1, { direction: -1 });
          check("steer clear", true, racer.body.translation().x < 125);
        } else tick(1, { down: true });
        check("stop", true, !racer.rising && racer.body.linvel().y >= 0);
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
          tick(1, { jump: true });
          tick(260);
          check(
            "existing rope shared",
            true,
            s.racers.every((r) => r.body.translation().y < 0),
          );
        }
      }
    }
    const delay = /^(piton|ice )/.test(word);
    check(
      "creator credit",
      !["gap", "grace"].includes(scenario) && !(delay && scenario === "drop"),
      credit(),
    );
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
