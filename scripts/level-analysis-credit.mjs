// #3. Derive assignment, location, first-use and outcome contrasts independently
// from the shared host records. No imports from a simulation or its decision code.
import assert from "node:assert/strict";
import {
  auditRecords,
  roles,
  count,
  sum,
  combine,
  by,
  outcomes,
  paired,
  firstLoop,
  margin,
  dominates,
  checkResults,
} from "./level-analysis-assignments.mjs";
import { interval } from "./level-analysis-spacing.mjs";

const screen = ["base", "prior", "stock", "trial"];
const tests = ["pier", "native", "near", "far", "rotate1", "rotate2"];
const names = ["normal", "bank", "roof"];
const field = [
  "012012",
  "201201",
  "021012",
  "100221",
  "210120",
  "122100",
  "001122",
  "122010",
  "212001",
  "021120",
  "100212",
  "210201",
];
const end = 5400;
const decode = (r) => JSON.parse(decodeURIComponent(r.hash.split("#race=6.")[1]));
const placements = [
  null,
  ["wings", 2900, -2322.5],
  ["umbrella", 3070, -2332],
  ["parachute", 2900, -2331],
];
const aid = ["fast conveyor", 500, 320];
const startKey = (profile, i) => [profile, Math.floor(i / 36), Math.floor(i / 6) % 6, i % 6];
const hasSail = (p) => /^equip (sail|sheet|flag|blanket)$/.test(p);

function enrich(groups, rows, log, m) {
  const { room, profile, layout, recipe, priorRecipe, site } = log[0];
  assert.equal(layout, profile % 6);
  assert([recipe, priorRecipe].every((r) => Number.isInteger(r) && r >= 0 && r < 8));
  assert.deepEqual(m.placements, placements);
  assert.deepEqual(m.aid, aid);
  assert.deepEqual(m.runways, [runway(0), runway(1)]);
  assert.equal(m.previous, "07d9d142b7d2ed4e61d6b0f7df6a93f29e42134134faa664b8c443603fa7f706");
  const edge = layout % 2 ? 2792 + 38 * (layout % 3) + 30 * ((profile * 137 + room) % 7) : 0;
  const near = Math.max(2980, edge + 25);
  const far = 3270;
  const x = recipe % 2 ? near : far;
  assert.deepEqual(site, { stone: 3170, bag: x });
  const prior = [
    3270,
    near,
    3080,
    3270,
    Math.max(3080, edge + 42),
    near,
    Math.max(3048, edge + 42),
    3114,
  ][priorRecipe];
  const pickup = placements[Math.floor(recipe / 2)];
  for (const [arm, races] of Object.entries(groups)) {
    const plain = ["base", "prior", "stock"].includes(arm);
    const shift = arm === "rotate1" ? 1 : arm === "rotate2" ? 2 : 0;
    const course = decode(rows.base[0]);
    const bag = arm === "near" ? near : arm === "far" ? far : x;
    assert.equal(course[0], profile);
    if (arm !== "base") {
      course[2].push(["fixed stone", 3170, 285]);
      if (arm === "prior")
        course[2].push(
          [4, 6].includes(priorRecipe)
            ? ["umbrella", prior, 293]
            : ["climbing chalk", prior, [2, 3, 5].includes(priorRecipe) ? 237 : 305],
        );
      else {
        course[2].push(["climbing chalk", bag, 305]);
        if (pickup) course[2].push(pickup);
        if (arm === "aid") course[2].push(aid);
        if (arm === "runway") course[2].push(runway(layout));
      }
    }
    for (const [j, race] of races.entries()) {
      const row = rows[arm][j];
      assert.deepEqual(decode(row), course);
      assert.equal(race.length, 6);
      assert.deepEqual(row.wpm, rows.base[0].wpm);
      for (const p of race) {
        const i = p.seat,
          raw = row.racers[i],
          draws = row.draws.filter((d) => d.seat === i);
        const plan = draws.filter((d) => d.plan);
        const credited = (d) =>
          !!d.prop && raw.credits.some((c) => c[0] >= d.submitted && c[1].includes(d.prop[0]));
        assert.equal(p.opening, j < 6 ? (j + i) % 6 : (19 - j - i) % 6);
        assert.equal(p.group, plain ? 0 : (Number(field[j][i]) + shift) % 3);
        if (!plain || arm === "stock")
          assert.deepEqual(raw.firstBag.slice(0, 4), [1, bag, 305, null]);
        assert.equal(raw.credits.at(-1)[1].length, p.assists);
        for (const c of raw.credits) assert.equal(new Set(c[1]).size, c[1].length);
        const t = raw.credits.find((c) => c[1].length >= 3)?.[0];
        assert.equal(t, raw.third?.[0]);
        if (p.finished) assert(t <= p.finish);
        if (raw.belt) assert(["aid", "runway"].includes(arm) && raw.belt[2] >= raw.belt[3]);
        if (raw.sharedRoof) assert.equal(raw.sharedRoof[1], pickup[0]);
        if (raw.defer) assert(p.group === 2 && raw.opportunity <= raw.defer);
        if (raw.opportunity) assert(p.group && raw.eligible <= raw.opportunity);
        for (const d of draws) {
          assert.equal(!!d.prop, !!d.accepted);
          if (!d.plan) continue;
          assert(d.plan === p.group && raw.opportunity <= d.tick && d.at[4] < 3);
          if (d.plan === 2)
            assert(arm === "pier" ? d.at[2] !== -1 && d.at[2] <= 319 : raw.roof?.tick <= d.tick);
        }
        Object.assign(p, {
          third: t,
          roof: raw.roof?.tick,
          thin: raw.roof?.credits < 3,
          thinDepart: raw.depart?.[1] < 3,
          opportunity: raw.opportunity,
          defer: raw.defer,
          noOption: raw.noOption,
          planned: plan.length > 0,
          accepted: plan.some((d) => d.accepted),
          activated: plan.some(credited),
          firstPlan: plan[0]?.phrase,
          planDuration: sum(plan, (d) => d.due - d.tick),
          planCount: plan.length,
          aboveBank: plan.some(
            (d) => d.at[2] < 320 && d.at[2] !== -1 && d.tick < (raw.roof?.tick ?? Infinity),
          ),
          belowRoof: plan.some((d) => d.at[2] >= 320),
          far: raw.farTick,
          mill: raw.millTick,
          belt: raw.belt?.[2] ?? 0,
          beltTyping: raw.belt?.[3] ?? 0,
          sharedRoof: raw.sharedRoof?.[1],
          unusedSail: raw.built.some((word) => hasSail(word) && !raw.used.includes(word)),
          drafts: draws.length,
          phrases: draws.map((d) => d.phrase),
          corrections: draws.map((d) => d.corrections),
          rejected: count(draws, (d) => d.accepted === false),
          pending: count(draws, (d) => !d.submitted),
          typing: raw.typing,
          used: raw.used,
          tool: raw.route[0]?.[5],
          built: raw.built,
        });
      }
    }
    const record = log.find((e) => e.type === "observation" && e.arm === arm);
    for (const role of roles) {
      const entrants = races.flat().filter((p) => p.group === role);
      const recomputed = stats(entrants);
      const actual = record.stats.tactics[role];
      for (const key of [
        "opportunities",
        "deferred",
        "planned",
        "accepted",
        "activated",
        "roof",
        "roofReady",
        "third",
        "thirdTicks",
        "under30",
        "under30Finish",
        "late",
        "belt",
        "beltTyping",
        "shared",
        "thin",
        "short",
        "farTicks",
      ])
        assert.equal(recomputed[key], actual[key], arm + " " + key);
    }
  }
}

function stats(list) {
  return {
    starts: list.length,
    finishes: count(list, (p) => p.finished),
    makers: count(list, (p) => p.maker),
    makerFinishes: count(list, (p) => p.maker && p.finished),
    points: sum(list, (p) => p.score),
    beats: sum(list, (p) => p.beats),
    sole: count(list, (p) => p.won && !p.tied),
    sharedFirst: count(list, (p) => p.won && p.tied),
    finishTicks: sum(list, (p) => p.finish ?? 0),
    capped: sum(list, (p) => p.capped),
    opportunities: count(list, (p) => p.opportunity),
    deferred: count(list, (p) => p.defer),
    noOption: count(list, (p) => p.noOption),
    planned: count(list, (p) => p.planned),
    planDuration: sum(list, (p) => p.planDuration),
    planCount: sum(list, (p) => p.planCount),
    planBank: count(list, (p) => p.belowRoof),
    planMid: count(list, (p) => p.aboveBank),
    accepted: count(list, (p) => p.accepted),
    activated: count(list, (p) => p.activated),
    roof: count(list, (p) => p.roof),
    roofReady: count(list, (p) => p.roof && !p.thin),
    third: count(list, (p) => p.third),
    thirdTicks: sum(list, (p) => p.third ?? end),
    under30: count(list, (p) => p.speed < 30),
    under30Finish: count(list, (p) => p.speed < 30 && p.finished),
    late: count(list, (p) => p.third > p.roof),
    belt: count(list, (p) => p.belt),
    beltTicks: sum(list, (p) => p.belt),
    glance: count(list, (p) => p.belt === 1),
    beltTyping: count(list, (p) => p.beltTyping),
    shared: count(list, (p) => p.sharedRoof),
    thin: count(list, (p) => p.thin),
    thinDepart: count(list, (p) => p.thinDepart),
    short: count(list, (p) => p.roof && !p.third),
    thinFinished: count(list, (p) => p.thin && p.finished),
    sailShort: count(list, (p) => p.roof && !p.third && p.unusedSail),
    unusedSail: count(list, (p) => p.unusedSail),
    farTicks: sum(list, (p) => p.far ?? end),
    millTicks: sum(list, (p) => p.mill ?? end),
    roofTicks: sum(list, (p) => p.roof ?? end),
    launchTicks: sum(list, (p) => p.launch ?? end),
    noLaunch: count(list, (p) => !p.launch),
    receipts: count(list, (p) => p.touch),
    sharedLine: count(list, (p) => p.sharedLine),
    typing: sum(list, (p) => p.typing),
    drafts: sum(list, (p) => p.drafts),
    rejected: sum(list, (p) => p.rejected),
    pending: sum(list, (p) => p.pending),
  };
}

const runway = (layout) => ["fast conveyor", layout % 2 ? 1200 : 2500, 304];
const pace = ["aid", "runway"];
const arrayDiff = (a, b) => a.length !== b.length || a.some((t, i) => t !== b[i]);
function contrast(before, after) {
  const changes = paired([before], [after]);
  const list = before.map((p, i) => {
    const q = after[i];
    const delta = (k) => (p[k] ?? end) - (q[k] ?? end);
    const lost = p.finished && !q.finished;
    const gained = !p.finished && q.finished;
    const changedDrafts = arrayDiff(p.phrases, q.phrases);
    const changedCorrections = !changedDrafts && arrayDiff(p.corrections, q.corrections);
    return {
      starts: 1,
      farSaved: delta("far"),
      millSaved: delta("mill"),
      roofSaved: delta("roof"),
      launchSaved: delta("launch"),
      thirdSaved: delta("third"),
      finishSaved: delta("finish"),
      typingSaved: p.typing - q.typing,
      changedDrafts: +changedDrafts,
      sameDraftsNewCorrections: +changedCorrections,
      lostMoreTyping: +(lost && q.typing > p.typing),
      lostNewDrafts: +(lost && changedDrafts),
      lostNewCorrections: +(lost && changedCorrections),
      gainedLessTyping: +(gained && q.typing < p.typing),
      gainedNewDrafts: +(gained && changedDrafts),
      gainedNewCorrections: +(gained && changedCorrections),
      changedWords: +arrayDiff(p.built, q.built),
      changedUses: +arrayDiff(p.used, q.used),
      changedFirstKit: +(p.tool !== q.tool),
      gainedThird: +(!p.third && !!q.third),
      lostThird: +(!!p.third && !q.third),
      lostWithEarlierFar: +(p.finished && !q.finished && delta("far") > 0),
      lostWithEarlierMill: +(p.finished && !q.finished && delta("mill") > 0),
      lostShort: +(p.finished && !q.finished && !q.third),
      gainedFromShort: +(!p.finished && q.finished && !p.third),
      gainedSlow: +(p.speed < 30 && !p.finished && q.finished),
      lostSlow: +(p.speed < 30 && p.finished && !q.finished),
      slow: +(p.speed < 30),
      slowFarSaved: p.speed < 30 ? delta("far") : 0,
      slowMillSaved: p.speed < 30 ? delta("mill") : 0,
      belt: +!!q.belt,
      beltTicks: q.belt,
    };
  });
  return { ...changes, ...combine(list) };
}
function subgroup(a, b, f) {
  return by(
    a.map((p, i) => [p, b[i]]),
    ([p, q]) => f(p, q),
    (ls) =>
      contrast(
        ls.map((x) => x[0]),
        ls.map((x) => x[1]),
      ),
  );
}

function audit(groups, rows, log, m) {
  const { profile, priorRecipe, recipe, site } = log[0];
  enrich(groups, rows, log, m);
  const s = groups.stock.flat(),
    t = groups.trial.flat();
  const pairs = [];
  for (const a of roles)
    for (const b of roles) if (a !== b && dominates(groups.trial, a, b)) pairs.push([a, b]);
  const arms = pairs.length ? [...screen, ...tests, ...pace] : [...screen, ...pace];
  assert.deepEqual(Object.keys(groups).sort(), [...arms].sort());
  assert.deepEqual(
    log.map((e) => (e.type === "observation" ? e.arm : e.type)),
    [
      "level",
      ...screen,
      ...(pairs.length ? ["hypothesis", ...tests, "verdict"] : ["no-dominance"]),
      "aid-plan",
      ...pace,
      "aid-verdict",
      "aid-verdict",
      "level-complete",
    ],
  );
  const previous = firstLoop(groups.base, rows.base);
  assert.equal(previous.opening, +(log[1].opening !== -1));
  assert.equal(previous.ascent, +(log[1].ascent !== null));
  const sizes = {};
  for (const arm of arms) {
    const all = outcomes(groups[arm], rows[arm]);
    for (const key of Object.keys(all)) if (/search|targeted|fallback/i.test(key)) delete all[key];
    sizes[arm] = { ...all, ...stats(groups[arm].flat()) };
  }
  const examples = {};
  const stage = (p) =>
    p.finished
      ? "finished"
      : !p.launch
        ? "no-launch"
        : !p.roof
          ? "below-roof"
          : !p.third
            ? p.unusedSail
              ? "unused-sail"
              : "short"
            : "qualified";
  for (const arm of ["base", "prior", "stock", "trial", ...pace]) {
    for (const [i, p] of groups[arm].flat().entries()) {
      const q = pace.includes(arm) ? t[i] : s[i];
      if (p.finished && q.finished) continue;
      const key = [
        arm,
        p.finished ? "gain" : q.finished ? "loss" : "miss",
        stage(p.finished ? q : p),
      ].join("/");
      examples[key] ??= {
        id: startKey(profile, i),
        tactic: names[p.group],
        wpm: p.speed,
        opening: p.opening,
        used: p.used,
        built: p.built,
        earlier: [q.far, q.mill, q.third, q.roof, q.finish],
        current: [p.far, p.mill, p.third, p.roof, p.finish],
      };
    }
  }
  const result = {
    priorRecipe,
    previous,
    sizes,
    examples,
    predictions: [],
    trialVsStock: contrast(s, t),
    unconditional: by(t, (p) => p.group, stats),
    bySeat: by(t, (p) => p.seat, stats),
    bySpeed: by(t, (p) => (p.speed < 30 ? "slow" : "other"), stats),
    byOpening: by(t, (p) => p.opening, stats),
    byFirstPlan: by(t, (p) => [names[p.group], p.firstPlan ?? "none"].join("/"), stats),
    byTool: by(t, (p) => [names[p.group], p.tool ?? "none"].join("/"), stats),
    timing: {},
    effect: {},
    support: {},
  };
  assert.deepEqual(log.find((e) => e.type === "aid-plan").tests, pace);
  for (const [i, arm] of pace.entries()) {
    const to = groups[arm].flat();
    const diff = contrast(t, to);
    const checkpoint = arm === "aid" ? "far" : "mill";
    const saved = diff[checkpoint + "Saved"];
    const gained = diff.gained - diff.lost;
    const slow = diff.gainedSlow - diff.lostSlow;
    const support = saved > 0 && gained > 0 && !diff.lost;
    const observed = log.filter((e) => e.type === "aid-verdict")[i];
    for (const [k, v] of Object.entries({
      arm,
      checkpoint: checkpoint + "Ticks",
      saved,
      gained,
      slow,
      lost: diff.lost,
      support,
    }))
      assert.equal(observed[k], v, k);
    result.support[arm] = +support;
    result.timing[arm] = diff;
    for (const [key, f] of Object.entries({
      seat: (p) => p.seat,
      opening: (p) => p.opening,
      maker: (p) => Number(p.maker),
      touch: (_, q) => (q.belt > 1 ? "stood" : q.belt ? "glance" : "none"),
      status: (p) => stage(p),
      role: (p) => p.group,
    })) {
      Object.assign(
        result.effect,
        subgroup(t, to, (p, q) => [arm, key, f(p, q)].join("/")),
      );
    }
  }
  result.timing.laterVsEarlier = contrast(groups.aid.flat(), groups.runway.flat());
  if (!pairs.length) return result;
  const hypothesis = log.find((e) => e.type === "hypothesis");
  const verdict = log.find((e) => e.type === "verdict");
  assert.deepEqual(hypothesis.site.site, site);
  assert.deepEqual(hypothesis.tests, tests);
  assert.equal(verdict.repeat, recipe % 2 ? "near" : "far");
  // The unchanged placement is a replay check, not a second independent test.
  const normalize = (fields) =>
    JSON.stringify(fields, (k, v) => (["intervals", "startedMs"].includes(k) ? undefined : v));
  assert.equal(
    normalize(rows.trial),
    normalize(rows[verdict.repeat]),
    "Repeated placement changed",
  );
  result.predictions = pairs.map(([winner, rival], i) => {
    const effects = {};
    for (const arm of ["trial", ...tests]) {
      const field = groups[arm].flat();
      const diff = (f) =>
        sum(field, (p) => (p.group === winner ? 1 : p.group === rival ? -1 : 0) * f(p));
      effects[arm] = {
        beats: diff((p) => p.beats),
        ticks: -diff((p) => p.third ?? end) || 0,
        uses: diff((p) => +!!p.third),
        finishes: diff((p) => +p.finished),
      };
    }
    assert.deepEqual(verdict.results[i].effects, effects);
    const record = hypothesis.pairs[i].margin;
    const expected = margin(t, winner, rival);
    const series = groups.trial.map((r) => margin(r, winner, rival).beats);
    assert.deepEqual(record, {
      beats: expected.beats,
      contacts: expected.receipts,
      finishes: effects.trial.finishes,
      block: [sum(series.slice(0, 6), (v) => v), sum(series.slice(6), (v) => v)],
      ahead: count(series, (v) => v > 0),
    });
    const { trial, pier, native, near, far, rotate1, rotate2 } = effects;
    const pass = (a, b = { beats: 0, ticks: 0 }) =>
      a.beats - b.beats >= 12 && a.ticks - b.ticks >= 1440;
    return {
      winner,
      rival,
      h1: pass(trial, pier),
      h2: pass(native),
      h3: pass(near) && pass(far),
      h4: pass(rotate1) && pass(rotate2),
    };
  });
  checkResults(result.predictions, hypothesis, verdict);
  const selections = roles.map((id) =>
    t.map((p, i) => {
      const choices = [
        p,
        groups.rotate1[Math.floor(i / 6)][i % 6],
        groups.rotate2[Math.floor(i / 6)][i % 6],
      ];
      assert.equal(
        count(choices, (q) => q.group === id),
        1,
      );
      return choices.find((q) => q.group === id);
    }),
  );
  return {
    ...result,
    crossed: {
      bankVsNormal: contrast(selections[0], selections[1]),
      roofVsNormal: contrast(selections[0], selections[2]),
      bankVsRoof: contrast(selections[2], selections[1]),
      normalVsStock: contrast(s, selections[0]),
      pierVsTrial: contrast(t, groups.pier.flat()),
      nativeVsTrial: contrast(t, groups.native.flat()),
      nearVsFar: contrast(groups.far.flat(), groups.near.flat()),
    },
    crossover: by(selections.flat(), (p) => p.group, stats),
    timingAssignments: by(
      ["trial", "pier", "native", "near", "far"].flatMap((arm) =>
        groups[arm].flat().map((p) => ({ ...p, arm })),
      ),
      (p) => p.arm + "/" + p.group,
      stats,
    ),
  };
}
function tally(pairs) {
  return {
    n: pairs.length,
    h1: count(pairs, (p) => p.h1),
    h2: count(pairs, (p) => p.h2),
    h3: count(pairs, (p) => p.h3),
    h4: count(pairs, (p) => p.h4),
    joint: count(pairs, (p) => p.h1 && p.h2 && p.h3 && p.h4),
  };
}
const aggregate = (levels, key) =>
  by(
    levels.flatMap((l) => Object.entries(l[key] ?? {})),
    (e) => e[0],
    (rows) => combine(rows.map((e) => e[1])),
  );
function describeSite(levels) {
  const pairs = levels.flatMap((l) => l.predictions);
  return {
    rooms: levels.length,
    triggered: count(levels, (l) => l.predictions.length),
    contrasts: tally(pairs),
    both: roles.map((id) =>
      count(levels, (l) => count(l.predictions, (p) => p.winner === id) === 2),
    ),
    arms: aggregate(levels, "sizes"),
    trial: aggregate(levels, "unconditional"),
    selected: aggregate(levels, "crossover"),
  };
}

function totals(levels) {
  const pairs = levels.flatMap((l) => l.predictions);
  const timing = aggregate(levels, "timing");
  const effects = Object.fromEntries(
    Object.keys(timing).map((arm) => {
      const changes = levels.map((l) => l.timing[arm]);
      const perRace = changes.map((v) => (v.gained - v.lost) / 72);
      const maker = changes.map((v) => (v.makerGained - v.makerLost) / 12);
      return [
        arm,
        {
          ...timing[arm],
          finishRate: interval(perRace),
          makerRate: interval(maker),
          farSavedMean: interval(changes.map((v) => v.farSaved / 72)),
          millSavedMean: interval(changes.map((v) => v.millSaved / 72)),
          netSlow: timing[arm].gainedSlow - timing[arm].lostSlow,
        },
      ];
    }),
  );
  return {
    ...describeSite(levels),
    previous: combine(levels.map((l) => l.previous)),
    byPair: by(pairs, (p) => names[p.winner] + " over " + names[p.rival], tally),
    trialVsStock: combine(levels.map((l) => l.trialVsStock)),
    crossed: aggregate(levels, "crossed"),
    timing: effects,
    supported: combine(levels.map((l) => l.support)),
    nondominantWipeouts: count(levels, (l) => !l.predictions.length && l.sizes.trial.stalled),
    nondominantNoFinishes: count(levels, (l) => !l.predictions.length && !l.sizes.trial.finishes),
  };
}
function site(levels) {
  return {
    ...describeSite(levels),
    timing: aggregate(levels, "timing"),
    crossed: aggregate(levels, "crossed"),
  };
}
auditRecords({
  sourceTree: "fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004",
  protocol: "a75418d15f109637816cc6a0c760f7b1bb7936a2",
  pilotProtocol: null,
  audit,
  totals,
  describe(levels) {
    const examples = {};
    for (const l of levels) for (const [k, v] of Object.entries(l.examples)) examples[k] ??= v;
    return {
      byRecipe: by(levels, (l) => l.recipe, site),
      byLayout: by(levels, (l) => l.profile % 6, site),
      prior: by(
        levels,
        (l) => l.priorRecipe,
        (g) => combine(g.map((l) => l.sizes.prior)),
      ),
      ...Object.fromEntries(
        [
          "bySeat",
          "bySpeed",
          "byOpening",
          "byFirstPlan",
          "byTool",
          "timingAssignments",
          "effect",
        ].map((k) => [k, aggregate(levels, k)]),
      ),
      examples,
    };
  },
});
