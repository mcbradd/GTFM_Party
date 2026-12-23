// #3. Rebuild loop 02 outcomes from all assigned seats, including failed pickups and wipeouts.
// No renderer, host analysis, release panel or production code is imported.
import assert from "node:assert/strict";
import {
  auditRecords,
  by,
  checkResults,
  combine,
  count,
  dominates,
  firstLoop,
  margin,
  outcomes,
  paired,
  roles,
  seats,
  sum,
  summarize,
} from "./level-analysis-assignments.mjs";

// The live bag can miss even if a draft succeeds. Classify on the first actual
// body position in that race, never on the intended edit or a later touch.
function exposures(races, rows) {
  const entries = races.map((r, j) => {
    const row = rows[j];
    const bag = row.racers.find((p) => p.firstBag)?.firstBag;
    const kind = !bag ? "absent" : bag[3] === null ? "maker" : "race";
    const dx = bag && bag[1] - 3080;
    const region = !bag
      ? "absent"
      : bag[6] !== 0
        ? "otherLayer"
        : dx > 32
          ? "right"
          : dx < -32
            ? "left"
            : "middle";
    const claims = row.draws.filter((d) => d.phrase === "climbing chalk");
    return {
      kind,
      region,
      counts: {
        races: 1,
        starts: r.length,
        accepted: count(claims, (d) => d.accepted),
        refused: count(claims, (d) => d.accepted === false),
        pending: count(claims, (d) => d.submitted === undefined),
        noContact: +r.every((p) => !p.touch),
        contactAll: +r.every((p) => p.touch),
        receipts: count(r, (p) => p.touch),
        finishes: count(r, (p) => p.finished),
        makerFinish: +r[row.maker].finished,
        wipeout: +r.every((p) => !p.finished),
        launcher: count(r, (p) => p.launch && (!p.touch || p.touch >= p.launch)),
        launchedWithoutPickup: count(r, (p) => p.launch && !p.touch),
        pickupAfterLaunch: count(r, (p) => p.launch && p.touch > p.launch),
        failedBeforePickUp: count(r, (p) => !p.finished && !p.touch),
        earlyLine: count(r, (p) => p.sharedLine && (!p.touch || p.touch >= p.launch)),
        lineFinish: count(r, (p) => p.sharedLine && p.finished),
      },
    };
  });
  return by(
    entries,
    (e) => e.kind + "-" + e.region,
    (a) => combine(a.map((e) => e.counts)),
  );
}

function predict(groups, a, b) {
  const m = (k) => margin(groups[k].flat(), a, b);
  const pass = (x, y = { beats: 0, receipts: 0 }) =>
    x.beats - y.beats >= 12 && x.receipts - y.receipts >= 4;
  return {
    h1: pass(m("trial"), m("center")),
    h2: pass(m("clear")),
    h3: pass(m("rotate1")) && pass(m("rotate2")),
    h4: pass(m("remote"), m("center")),
  };
}

// Each highlighted profile is one counterexample, never an extra independent draw.
function cases(races, before) {
  const list = [];
  for (const [j, field] of races.entries())
    for (const p of field) {
      const prev = before[j][p.seat];
      const outcome = p.finished
        ? prev.finished
          ? "stable"
          : "gain"
        : prev.finished
          ? "loss"
          : "miss";
      if (outcome === "stable" && !p.sharedLine && p.touch) continue;
      list.push({
        block: Math.floor(j / 6),
        maker: j % 6,
        seat: p.seat,
        group: p.group,
        outcome,
        received: !!p.touch,
        searched: !!p.search,
        shared: p.sharedLine,
        previous: prev.finish,
        finish: p.finish,
      });
    }
  return list;
}

function audit(groups, rows, log) {
  const { base, stock, trial } = groups;
  assert.equal(rows.stock[0].hash, rows.trial[0].hash);
  const expected = [];
  for (const a of roles)
    for (const b of roles) {
      if (a !== b && dominates(trial, a, b))
        expected.push({ winner: a, rival: b, ...predict(groups, a, b) });
    }
  for (const [arm, races] of Object.entries(groups)) {
    if (arm === "base" || arm === "stock") {
      assert(races.flat().every((p) => p.group === 0));
      continue;
    }
    for (const id of roles) {
      const selected = races.flat().filter((p) => p.group === id);
      assert(races.every((r) => count(r, (p) => p.group === id) === 2));
      assert.equal(
        count(selected, (p) => p.maker),
        4,
      );
      for (const s of seats) {
        assert.equal(
          count(selected, (p) => p.opening === s),
          4,
        );
        assert.equal(
          count(selected, (p) => p.seat === s),
          4,
        );
      }
    }
    const shift = arm === "rotate1" ? 1 : arm === "rotate2" ? 2 : 0;
    if (shift) assert.equal(rows[arm][0].hash, rows.trial[0].hash);
    for (const [j, r] of races.entries())
      for (const p of r) {
        const before = trial[j][p.seat];
        assert.equal(p.group, (before.group + shift) % 3);
        assert.equal(p.speed, before.speed);
        assert.equal(p.opening, before.opening);
      }
  }
  const hypothesized = log.findIndex((e) => e.type === "hypothesis");
  const declared = log.filter((e) => e.type === "observation").map((e) => e.arm);
  assert.deepEqual([...declared].sort(), Object.keys(groups).sort());
  if (expected.length) {
    assert.equal(hypothesized, 4);
    assert.equal(log.at(-2).type, "verdict");
    assert.equal(declared.length, 8);
    checkResults(expected, log[hypothesized], log.at(-2));
  } else {
    assert.equal(hypothesized, -1);
    assert.equal(log.at(-2).type, "no-dominance");
    assert.equal(declared.length, 3);
  }
  const previous = firstLoop(base, rows.base);
  const control = log.find((e) => e.arm === "base");
  assert.equal(previous.opening, +(control.opening !== -1));
  assert.equal(previous.ascent, +(control.ascent !== null));
  return {
    tests: expected,
    previous,
    exposure: Object.fromEntries(
      ["base", "stock", "trial"].map((k) => [k, exposures(groups[k], rows[k])]),
    ),
    sizes: Object.fromEntries(
      Object.entries(groups).map(([arm, g]) => [arm, outcomes(g, rows[arm])]),
    ),
    roles: roles.map((id) => summarize(trial.flat().filter((p) => p.group === id))),
    changes: paired(stock, trial),
    cases: cases(trial, stock),
    active: expected.length ? crossTrial(groups) : null,
    crossover: expected.length
      ? roles.map((id) => {
          const selected = trial.map((r, j) =>
            r.map(
              (p) =>
                [trial, groups.rotate1, groups.rotate2].find((g) => g[j][p.seat].group === id)[j][
                  p.seat
                ],
            ),
          );
          return paired(stock, selected);
        })
      : null,
  };
}

function crossTrial(groups) {
  const rounds = [groups.trial, groups.rotate1, groups.rotate2].map((r) => r.flat());
  const selected = roles.map((id) =>
    rounds[0].map((_, i) => rounds.find((r) => r[i].group === id)[i]),
  );
  return {
    directVsNormal: paired([selected[0]], [selected[1]]),
    lateVsNormal: paired([selected[0]], [selected[2]]),
    directVsLate: paired([selected[2]], [selected[1]]),
  };
}

function totals(levels) {
  const confirmed = levels.filter((l) => l.active);
  const verdicts = levels.flatMap((l) => l.tests);
  const tests = (pairs) => ({
    n: pairs.length,
    h1: count(pairs, (p) => p.h1),
    h2: count(pairs, (p) => p.h2),
    h3: count(pairs, (p) => p.h3),
    h4: count(pairs, (p) => p.h4),
    joint: count(pairs, (p) => p.h1 && p.h2 && p.h3 && p.h4),
  });
  return {
    rooms: levels.length,
    triggered: confirmed.length,
    winsAgainstBoth: roles.map((id) =>
      count(levels, (l) => count(l.tests, (t) => t.winner === id) === 2),
    ),
    bothBeatStock: count(levels, (l) => count(l.tests, (t) => t.rival === 0) === 2),
    previous: combine(levels.map((l) => l.previous)),
    exposure: Object.fromEntries(
      ["base", "stock", "trial"].map((k) => [
        k,
        by(
          levels.flatMap((l) => Object.entries(l.exposure[k])),
          (e) => e[0],
          (list) => combine(list.map((e) => e[1])),
        ),
      ]),
    ),
    contrasts: tests(verdicts),
    byPair: by(verdicts, (t) => t.winner + " over " + t.rival, tests),
    arms: Object.fromEntries(
      Object.keys(Object.assign({}, ...levels.map((l) => l.sizes))).map((k) => [
        k,
        combine(levels.flatMap((l) => (l.sizes[k] ? [l.sizes[k]] : []))),
      ]),
    ),
    trialRoles: roles.map((i) => combine(levels.map((l) => l.roles[i]))),
    trialVsStock: combine(levels.map((l) => l.changes)),
    screenedVsStock: roles.map((i) => combine(confirmed.map((l) => l.crossover[i]))),
    screenedComparisons: Object.fromEntries(
      ["directVsNormal", "lateVsNormal", "directVsLate"].map((k) => [
        k,
        combine(confirmed.map((l) => l.active[k])),
      ]),
    ),
    replicated: count(levels, (l) => l.duplicate),
  };
}

function counterexamples(levels) {
  const examples = {};
  for (const { cases, profile, recipe } of levels)
    for (const p of cases) {
      const key = [
        p.outcome,
        p.group,
        p.shared ? "shared" : "other",
        p.received ? "receipt" : "noReceipt",
      ].join("-");
      examples[key] ??= { profile, recipe, ...p };
    }
  return examples;
}

auditRecords({
  sourceTree: "9153133e2164e919a8401a205e56f808baf36a3d",
  protocol: "2f129c074b5b268adace93a25a704845a3ecdfe1",
  audit,
  totals,
  describe(levels) {
    return { byRecipe: by(levels, (l) => l.recipe, totals), examples: counterexamples(levels) };
  },
});
