import assert from "node:assert/strict";
import { contactStats, leaders, verifyContact } from "./contact-metrics.mjs";
import { allocation, gear } from "./flight.mjs";

export { leaders };
export const names = ["stock", "vertical", "intercept"];
export const conditions = ["low", "mirror", "rotate1", "rotate2", "kit1", "kit2"];
export function verifyFlight(rows, task, base, deadline) {
  verifyContact(rows, task, base, deadline);
  for (const r of rows) {
    assert.deepEqual(
      r.assigned,
      task.kits
        ? allocation[6 * task.block + r.maker].map((k) => gear[(k + task.kitShift) % 6].mechanic)
        : [],
    );
    for (const [i, p] of r.racers.entries()) {
      if (!r.approach[i]) assert(!p.launchPlan && !p.air);
      if (p.air) {
        assert(p.air.first > p.launch[0] && p.air.last >= p.air.first);
        assert(!p.touch || p.touch[0] >= p.air.last);
        assert.equal(p.air.active, p.air.left + p.air.right + p.air.neutral);
        if (r.approach[i] === 1) assert.equal(p.air.active, p.air.neutral);
        assert.equal(p.route[0][5], p.air.tool);
      }
    }
  }
}
const empty = () => ({ n: 0, contacts: 0, finishes: 0, beats: 0, used: 0 });
export function flightStats(rows, deadline, openings) {
  const summary = contactStats(rows, deadline, openings);
  for (const [i, t] of summary.tactics.entries()) {
    Object.assign(t, {
      name: names[i],
      earlyPlans: 0,
      airborne: 0,
      changed: 0,
      after: 0,
      on: 0,
      priorities: [empty(), empty()],
      tools: {},
    });
  }
  const checks = gear.map(() => ({
    maker: 0,
    seat: Array(6).fill(0),
    approach: [0, 0, 0],
    opening: Array(6).fill(0),
  }));
  for (const r of rows)
    for (const [i, p] of r.racers.entries()) {
      const role = r.approach[i],
        t = summary.tactics[role];
      if (p.launchPlan) t.earlyPlans++;
      if (p.air) t.airborne++;
      if (p.air?.changed) t.changed++;
      if (p.launch && p.touch) {
        if (p.touch[0] > p.launch[0]) t.after++;
        if (p.touch[0] === p.launch[0]) t.on++;
      }
      const tool = p.route[0]?.[5] ?? "none";
      const beats = r.racers.filter((q) => (q.finish ?? Infinity) > (p.finish ?? Infinity)).length;
      function add(x) {
        x.n++;
        x.beats += beats;
        x.contacts += Number(!!p.touch);
        x.finishes += Number(!!p.finish);
      }
      t.tools[tool] ??= empty();
      const observed = t.tools[tool];
      add(observed);
      observed.used += Number(!!p.chalk);
      if (r.assigned.length) {
        const k = gear.findIndex((g) => g.mechanic === r.assigned[i]),
          c = checks[k];
        c.maker += Number(i === r.maker);
        c.seat[i]++;
        c.approach[role]++;
        c.opening[r.policies[i]]++;
        const x = t.priorities[Number(k >= 3)];
        add(x);
        x.used += Number(tool === r.assigned[i]);
      }
    }
  if (rows[0].assigned.length)
    for (const c of checks) {
      assert.equal(c.maker, 2);
      assert(
        c.seat.every((n) => n === 2) &&
          c.opening.every((n) => n === 2) &&
          c.approach.every((n) => n === 4),
      );
    }
  return summary;
}
export function plan(pairs, site) {
  return {
    pairs,
    tests: conditions,
    site,
    hypothesis: pairs.map(
      ({ leader, rival }) =>
        names[leader] +
        " beats " +
        names[rival] +
        " because its early launch path reaches this elevated supply more reliably. The lead should survive horizontal reflection and reassignment and grow more on steering-sensitive equipment.",
    ),
    h1: "Lowering the bag to bank level at the same x reduces the selected margin by at least 12 strict beats and 4 contacts.",
    h2: "Mirroring the elevated bag about x 3080 retains a margin of at least 12 beats and 4 contacts. A centered mirror is a repeat only.",
    h3: "Both cyclic reassignments separately retain at least 12 beats and 4 contacts.",
    h4: "Pooled across two paired gear schedules, the selected margin is at least 12 beats and 4 contacts larger with fan, lift or vault priority than with step, spring or bounce priority. Count all 24 assignments per policy per class, including failed or unused assignments.",
  };
}
export function conclude(stats, pairs) {
  return pairs.map(({ leader, rival }) => {
    function contrast(a, b) {
      return {
        beats: a.beats - b.beats,
        contacts: a.contacts - b.contacts,
        finishes: a.finishes - b.finishes,
      };
    }
    const effects = Object.fromEntries(
      ["trial", ...conditions].map((k) => [
        k,
        contrast(stats[k].tactics[leader], stats[k].tactics[rival]),
      ]),
    );
    function assigned(role, c) {
      const x = empty();
      for (const key of ["kit1", "kit2"]) {
        const q = stats[key].tactics[role].priorities[c];
        for (const field of Object.keys(x)) x[field] += q[field];
      }
      assert.equal(x.n, 24);
      return x;
    }
    const steering = contrast(assigned(leader, 0), assigned(rival, 0));
    const fixed = contrast(assigned(leader, 1), assigned(rival, 1));
    const pass = (a, b = { beats: 0, contacts: 0 }) =>
      a.beats - b.beats >= 12 && a.contacts - b.contacts >= 4;
    const { trial, low, mirror, rotate1, rotate2 } = effects;
    const holds = {
      h1: pass(trial, low),
      h2: pass(mirror),
      h3: pass(rotate1) && pass(rotate2),
      h4: pass(steering, fixed),
    };
    const support = Object.values(holds).every(Boolean);
    const result = support
      ? "all four predictions held"
      : "failed " +
        Object.keys(holds)
          .filter((k) => !holds[k])
          .join(", ");
    return {
      leader,
      rival,
      effects,
      steering,
      fixed,
      holds,
      support,
      note:
        names[leader] +
        " over " +
        names[rival] +
        " " +
        result +
        ". Beats and contacts in trial, low, mirror, first rotation, second rotation, steering and comparison kit groups were " +
        [trial, low, mirror, rotate1, rotate2, steering, fixed]
          .map((a) => a.beats + " / " + a.contacts)
          .join(", ") +
        ". These contrasts concern this course and CPU field.",
    };
  });
}
