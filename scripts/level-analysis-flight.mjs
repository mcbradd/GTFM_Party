// #3. Verify loop 03 directly from end-of-race gameplay and pre-launch assignments.
// No implementation, host treatment or journal analysis functions are imported.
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

const screen = ["base", "prior", "stock", "trial"],
  tests = ["low", "mirror", "rotate1", "rotate2", "kit1", "kit2"];
const approaches = ["stock", "vertical", "intercept"];
const gear = ["fan", "lift", "vault", "step", "spring", "bounce"];
const words = [
  "equip fan",
  "equip balloon",
  "equip pole",
  "equip steps",
  "equip spring",
  "equip ball",
];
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
const kit = [
  [3, 0, 4, 1, 5, 2],
  [1, 2, 5, 0, 4, 3],
  [5, 2, 1, 4, 0, 3],
  [0, 3, 2, 5, 1, 4],
  [4, 5, 1, 2, 3, 0],
  [3, 1, 0, 2, 4, 5],
  [2, 4, 5, 1, 3, 0],
  [4, 0, 2, 3, 1, 5],
  [1, 3, 4, 0, 5, 2],
  [0, 5, 3, 4, 2, 1],
  [2, 1, 3, 5, 0, 4],
  [5, 4, 0, 3, 2, 1],
];
const decode = (r) => JSON.parse(decodeURIComponent(r.hash.split("#race=6.")[1]));

function enrich(groups, rows, info) {
  const { room, profile, layout, recipe, priorRecipe, site } = info;
  assert.equal(layout, profile % 6);
  assert(Number.isInteger(recipe) && recipe >= 0 && recipe < 54);
  assert(Number.isInteger(priorRecipe) && priorRecipe >= 0 && priorRecipe < 8);
  const edge = layout % 2 ? 2792 + 38 * (layout % 3) + 30 * ((profile * 137 + room) % 7) : 0;
  const x = Math.max(edge + 25, [3044, 3052, 3064, 3072, 3080, 3088, 3096, 3108, 3116][recipe % 9]);
  const y = [237, 210, 175, 120, 78, 52][Math.floor(recipe / 9)];
  assert.deepEqual(site, { stone: 3170, bag: x, y });
  const prior = [
    3270,
    Math.max(2980, edge + 25),
    3080,
    3270,
    Math.max(3080, edge + 42),
    Math.max(2980, edge + 25),
    Math.max(3048, edge + 42),
    3114,
  ][priorRecipe];
  for (const [arm, fields] of Object.entries(groups)) {
    const plain = ["base", "prior", "stock"].includes(arm);
    const shifted = arm === "rotate1" ? 1 : arm === "rotate2" ? 2 : 0;
    const assigned = arm === "kit1" || arm === "kit2";
    const course = decode(rows.base[0]);
    assert.equal(course[0], profile);
    if (arm !== "base") {
      course[2].push(["fixed stone", 3170, 285]);
      if (arm === "prior")
        course[2].push(
          [4, 6].includes(priorRecipe)
            ? ["umbrella", prior, 293]
            : ["climbing chalk", prior, [2, 3, 5].includes(priorRecipe) ? 237 : 305],
        );
      else
        course[2].push([
          "climbing chalk",
          arm === "mirror" ? 6160 - x : x,
          arm === "low" ? 305 : y,
        ]);
    }
    for (const [j, r] of fields.entries()) {
      const row = rows[arm][j];
      assert.deepEqual(decode(row), course);
      assert.equal(r.length, 6);
      assert.deepEqual(row.wpm, rows.base[0].wpm);
      assert.deepEqual(
        row.assigned,
        assigned ? kit[j].map((k) => gear[(k + (arm === "kit2" ? 3 : 0)) % 6]) : [],
      );
      for (const p of r) {
        const i = p.seat,
          raw = row.racers[i],
          tool = raw.route[0]?.[5] ?? "none";
        const priority = row.assigned[i];
        assert.equal(p.opening, j < 6 ? (j + i) % 6 : (19 - j - i) % 6);
        assert.equal(p.group, plain ? 0 : (Number(field[j][i]) + shifted) % 3);
        if (raw.air) {
          assert(p.group && !p.line && raw.air.first > p.launch && raw.air.tool === tool);
          assert(!p.touch || p.touch >= raw.air.last);
          assert.equal(raw.air.active, raw.air.neutral + raw.air.left + raw.air.right);
          if (p.group === 1) assert.equal(raw.air.active, raw.air.neutral);
        }
        if (arm !== "base" && arm !== "prior")
          assert.deepEqual(raw.firstBag.slice(0, 4), [1, ...course[2].at(-1).slice(1), null]);
        const draws = row.draws.filter((d) => d.seat === i);
        const builds = assigned
          ? draws.filter((d) => d.phrase === words[gear.indexOf(priority)])
          : [];
        Object.assign(p, {
          tool,
          priority,
          used: tool === priority,
          steered: assigned && gear.indexOf(priority) < 3,
          creator: raw.route[0]?.[4],
          missed: raw.missed,
          typing: raw.typing,
          air: raw.air?.active ?? 0,
          changed: raw.air?.changed ?? 0,
          startX: raw.launch?.[1],
          startY: raw.launch?.[2],
          gap: raw.nearest?.[3],
          level: raw.levelAt?.[0],
          drafts: draws.length,
          rejected: count(draws, (d) => d.accepted === false),
          pending: count(draws, (d) => d.submitted === undefined),
          kitTyped: builds.length > 0,
          kitTicks: sum(builds, (d) => d.due - d.tick),
          kitRefusal: count(builds, (d) => d.accepted === false),
        });
      }
    }
  }
}

function stats(list) {
  return {
    starts: list.length,
    finishes: count(list, (p) => p.finished),
    makers: count(list, (p) => p.maker),
    makerFinishes: count(list, (p) => p.maker && p.finished),
    beats: sum(list, (p) => p.beats),
    sole: count(list, (p) => p.won && !p.tied),
    shared: count(list, (p) => p.won && p.tied),
    finishTicks: sum(list, (p) => p.finish ?? 0),
    capped: sum(list, (p) => p.capped),
    receipts: count(list, (p) => p.touch),
    before: count(list, (p) => p.launch && p.touch < p.launch),
    sameTick: count(list, (p) => p.touch && p.touch === p.launch),
    later: count(list, (p) => p.touch && p.touch > p.launch),
    suppliedMiss: count(list, (p) => p.touch && !p.finished),
    shortAtRoof: count(list, (p) => p.touch && p.top && p.assists < 3 && !p.finished),
    chalkUsed: count(list, (p) => p.chalk),
    line: count(list, (p) => p.line),
    rivalLine: count(list, (p) => p.sharedLine),
    launch: count(list, (p) => p.launch),
    launchTicks: sum(list, (p) => p.launch ?? 0),
    active: count(list, (p) => p.air),
    activeTicks: sum(list, (p) => p.air),
    changed: count(list, (p) => p.changed),
    changedTicks: sum(list, (p) => p.changed),
    noSupplyPastHeight: count(list, (p) => !p.touch && p.level),
    noSupplyGapUpToTen: count(list, (p) => !p.touch && p.gap <= 10),
    typing: sum(list, (p) => p.typing),
    drafts: sum(list, (p) => p.drafts),
    rejections: sum(list, (p) => p.rejected),
    pending: sum(list, (p) => p.pending),
    assigned: count(list, (p) => p.priority),
    firstAsAssigned: count(list, (p) => p.used),
    assignedTyped: count(list, (p) => p.kitTyped),
    assignedTicks: sum(list, (p) => p.kitTicks),
    assignedRefusals: sum(list, (p) => p.kitRefusal),
  };
}

// Exact identification for an unchanged seat, opening, clock, maker and physical course.
// Rivals also rotate. Unchanged launch subsets describe trajectories, not causal strata.
function contrast(before, after) {
  const changes = paired([before], [after]);
  let same = 0,
    gain = 0,
    loss = 0,
    transfers = 0;
  for (const [i, p] of before.entries()) {
    const q = after[i];
    if (
      !p.launch ||
      p.launch !== q.launch ||
      p.startX !== q.startX ||
      p.startY !== q.startY ||
      p.tool !== q.tool ||
      p.creator !== q.creator
    )
      continue;
    same++;
    if (!p.touch && q.touch) {
      gain++;
      if (q.finished && !p.finished) transfers++;
    }
    if (p.touch && !q.touch) loss++;
  }
  return {
    ...changes,
    starts: before.length,
    sameLaunch: same,
    sameLaunchGain: gain,
    sameLaunchLoss: loss,
    sameLaunchConverted: transfers,
  };
}

// Descriptive launch bands from the unmodified course. 18 + 14 is a nominal
// half-width, not a replacement for the collider or a guarantee of contact.
function exposure(stock, selections, x) {
  return by(
    stock.map((p, i) => ({ p, i })),
    ({ p }) => {
      if (!p.launch) return "noLaunch";
      if (p.touch && p.touch <= p.launch) return "alreadySuppliedByLaunchTick";
      const group = p.line
        ? "line"
        : ["fan", "lift", "vault", "flap"].includes(p.tool)
          ? "steered"
          : "other";
      const dx = x - p.startX;
      return group + (dx < -32 ? "-left" : dx > 32 ? "-right" : "-inside");
    },
    (list) => {
      const pick = (a) => list.map(({ i }) => a[i]);
      return Object.fromEntries(
        roles.flatMap((id) =>
          Object.entries(contrast(pick(stock), pick(selections[id]))).map(([key, n]) => [
            approaches[id] + "-" + key,
            n,
          ]),
        ),
      );
    },
  );
}

function audit(groups, rows, log, m) {
  const { site, priorRecipe, profile } = log[0];
  assert.deepEqual(m.allocation, kit);
  assert.deepEqual(
    m.gear.map((x) => x.mechanic),
    gear,
  );
  assert.deepEqual(
    m.gear.map((x) => x.word),
    words,
  );
  assert.deepEqual(m.previous, "865ad5ec73147d282aae30f4a50a90b2e2413657383ec5d0e80e05093d9b2324");
  enrich(groups, rows, log[0]);
  const trial = groups.trial.flat(),
    stock = groups.stock.flat();
  const pairs = [];
  for (const a of roles)
    for (const b of roles) if (a !== b && dominates(groups.trial, a, b)) pairs.push([a, b]);
  const arms = pairs.length ? [...screen, ...tests] : screen;
  assert.deepEqual(Object.keys(groups).sort(), [...arms].sort());
  const events = log.map((e) => (e.type === "observation" ? e.arm : e.type));
  assert.deepEqual(events, [
    "level",
    ...screen,
    ...(pairs.length ? ["hypothesis", ...tests, "verdict"] : ["no-dominance"]),
    "level-complete",
  ]);
  const previous = firstLoop(groups.base, rows.base);
  assert.equal(previous.opening, +(log[1].opening !== -1));
  assert.equal(previous.ascent, +(log[1].ascent !== null));
  const sizes = Object.fromEntries(
    arms.map((arm) => {
      const o = outcomes(groups[arm], rows[arm]);
      // Loop 02's scripted seek/fallback controls are absent in this experiment.
      for (const key of Object.keys(o)) if (/search|targeted|fallback/i.test(key)) delete o[key];
      return [arm, o];
    }),
  );
  const result = {
    x: site.bag,
    y: site.y,
    priorRecipe,
    previous,
    sizes,
    trialVsStock: contrast(stock, trial),
    unconditional: by(trial, (p) => p.group, stats),
    bySeat: by(trial, (p) => p.seat, stats),
    bySpeed: by(trial, (p) => (p.speed < 30 ? "slow" : "other"), stats),
    trialTool: by(trial, (p) => approaches[p.group] + "-" + p.tool, stats),
    stockTool: by(stock, (p) => p.tool, stats),
    priorTool: by(groups.prior.flat(), (p) => p.tool, stats),
    examples: {},
    predictions: [],
  };
  for (const [i, p] of trial.entries()) {
    const q = stock[i];
    if (p.finished && q.finished) continue;
    const key = [
      approaches[p.group],
      p.finished ? "gain" : q.finished ? "loss" : "miss",
      p.touch ? "supplied" : "dry",
      p.line ? "line" : "other",
    ].join("-");
    result.examples[key] ??= {
      profile,
      block: Math.floor(i / 36),
      maker: Math.floor(i / 6) % 6,
      seat: p.seat,
      tool: p.tool,
      priorTool: q.tool,
      previous: q.finish,
      finish: p.finish,
      receipt: p.touch ?? null,
      miss: p.missed,
    };
  }
  if (!pairs.length) return result;
  const hypothesis = log[5],
    verdict = log.at(-2);
  assert.deepEqual(hypothesis.site, site);
  assert.deepEqual(hypothesis.tests, tests);
  assert.equal(verdict.repeat, site.bag === 3080);
  const kits = [...groups.kit1.flat(), ...groups.kit2.flat()];
  const steered = kits.filter((p) => p.steered),
    fixed = kits.filter((p) => !p.steered);
  for (const role of roles)
    for (const list of [steered, fixed])
      assert.equal(
        count(list, (p) => p.group === role),
        24,
      );
  result.predictions = pairs.map(([winner, rival], i) => {
    const effect = (list) => margin(list, winner, rival);
    const at = (arm) => effect(groups[arm].flat());
    const passed = (x, y = { beats: 0, receipts: 0 }) =>
      x.beats - y.beats >= 12 && x.receipts - y.receipts >= 4;
    const verify = (v, z) => assert.deepEqual([v.beats, v.contacts], [z.beats, z.receipts]);
    const recorded = verdict.results[i];
    for (const key of ["trial", ...tests]) verify(recorded.effects[key], at(key));
    verify(hypothesis.pairs[i].margin, at("trial"));
    verify(recorded.steering, effect(steered));
    verify(recorded.fixed, effect(fixed));
    return {
      winner,
      rival,
      h1: passed(at("trial"), at("low")),
      h2: passed(at("mirror")),
      h3: passed(at("rotate1")) && passed(at("rotate2")),
      h4: passed(effect(steered), effect(fixed)),
    };
  });
  checkResults(result.predictions, hypothesis, verdict);
  const selections = roles.map((id) =>
    trial.map((p, i) =>
      [p, groups.rotate1[Math.floor(i / 6)][i % 6], groups.rotate2[Math.floor(i / 6)][i % 6]].find(
        (q) => q.group === id,
      ),
    ),
  );
  return {
    ...result,
    crossed: {
      verticalVsNormal: contrast(selections[0], selections[1]),
      interceptVsNormal: contrast(selections[0], selections[2]),
      interceptVsVertical: contrast(selections[1], selections[2]),
      normalVsStock: contrast(stock, selections[0]),
    },
    crossover: by(selections.flat(), (p) => p.group, stats),
    fromStockLaunch: exposure(stock, selections, site.bag),
    priority: by(kits, (p) => p.priority, stats),
    priorityGroups: by(
      kits,
      (p) => approaches[p.group] + (p.steered ? "-steered" : "-other"),
      stats,
    ),
    kitTools: by(kits, (p) => p.priority + "-" + p.tool, stats),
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
  return {
    ...describeSite(levels),
    previous: combine(levels.map((l) => l.previous)),
    repeated: count(levels, (l) => l.duplicate),
    distinctMirrors: tally(levels.filter((l) => !l.duplicate).flatMap((l) => l.predictions)),
    byPair: by(pairs, (p) => approaches[p.winner] + " over " + approaches[p.rival], tally),
    trialVsStock: combine(levels.map((l) => l.trialVsStock)),
    crossed: aggregate(levels, "crossed"),
    nondominantWipeouts: count(levels, (l) => !l.predictions.length && l.sizes.trial.stalled),
    nondominantNoFinishes: count(levels, (l) => !l.predictions.length && !l.sizes.trial.finishes),
  };
}

auditRecords({
  sourceTree: "d6dc3c67c32346b092ec132a77dd0fcaa4b96c50",
  protocol: "07228e8f12e254a4dd09acc516c952407aad1079",
  pilotProtocol: null,
  audit,
  totals,
  describe(levels) {
    const examples = {};
    for (const l of levels)
      for (const [key, event] of Object.entries(l.examples)) examples[key] ??= event;
    return {
      byHeight: by(levels, (l) => l.y, describeSite),
      byPosition: by(levels, (l) => l.x, describeSite),
      bySite: by(levels, (l) => [l.x, l.y].join(","), describeSite),
      byLayout: by(levels, (l) => l.profile % 6, describeSite),
      fromStockLaunch: aggregate(levels, "fromStockLaunch"),
      prior: by(
        levels,
        (l) => l.priorRecipe,
        (g) => ({
          overall: combine(g.map((l) => l.sizes.prior)),
          tools: aggregate(g, "priorTool"),
        }),
      ),
      ...Object.fromEntries(
        [
          "trialTool",
          "stockTool",
          "priority",
          "priorityGroups",
          "kitTools",
          "bySeat",
          "bySpeed",
        ].map((key) => [key, aggregate(levels, key)]),
      ),
      examples,
    };
  },
});
