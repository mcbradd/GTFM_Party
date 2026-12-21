// #3. Rebuild loop 02 outcomes from all assigned seats, including failed pickups and wipeouts.
// No renderer, host analysis, release panel or production code is imported.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const [mode, dir, dest] = process.argv.slice(2);
const seats = [0, 1, 2, 3, 4, 5];
const roles = [0, 1, 2];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const dump = (x) => JSON.stringify(x, null, 2) + "\n";
const read = (name) => readFileSync(join(dir, name));
const lines = (b) =>
  b
    .toString()
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
const count = (a, fn) => a.filter(fn).length;
const sum = (a, fn) => a.reduce((total, x, i) => total + fn(x, i), 0);
const combine = (rows) => {
  const t = {};
  for (const row of rows) {
    for (const [key, n] of Object.entries(row)) {
      assert(Number.isFinite(n), "Missing count for " + key);
      t[key] = (t[key] ?? 0) + n;
    }
  }
  return t;
};
const by = (rows, key, reduce) =>
  Object.fromEntries(
    Object.entries(Object.groupBy(rows, key)).map(([k, list]) => [k, reduce(list)]),
  );

function entries(rows, end) {
  assert.equal(rows.length, 12);
  const totals = seats.map(() => 0);
  return rows.map((row, j) => {
    const { racers, maker, approach, policies, wpm, scores } = row;
    assert.equal(maker, j % 6);
    if (!maker) totals.fill(0);
    const times = racers.map((p) => p.finish ?? Infinity);
    const first = Math.min(...times);
    const tied = count(times, (t) => t === first) > 1;
    const field = racers.map((p, seat) => {
      const finish = p.finish;
      assert(finish === null || (Number.isInteger(finish) && finish > 0 && finish <= end));
      const finished = finish !== null;
      const won = finish === first;
      const beats = count(times, (t) => t > times[seat]);
      const score = beats + (maker === seat ? (finished ? 1 : -5) : 0);
      assert.equal(scores[seat], score);
      totals[seat] += score;
      const contact = p.touch?.[0];
      assert.equal(contact, p.chalkTick);
      if (contact) assert.equal(p.touch[6], 6);
      assert.equal(
        count(p.route, (m) => m[5] === "chalk"),
        p.chalk,
      );
      if (p.chalk) assert(contact);
      const launch = p.route[0]?.[0];
      const line = p.route[0]?.[5] === "line";
      const signature = JSON.stringify([p.waterTicks.map((x) => x > 0), p.route.map((x) => x[5])]);
      return {
        seat,
        maker: maker === seat,
        opening: policies[seat],
        group: approach[seat],
        speed: wpm[seat],
        finish,
        finished,
        score,
        beats,
        won,
        tied,
        signature,
        capped: finish ?? end,
        near: finished && finish <= first + 120,
        search: p.seek,
        late: p.fallback,
        effort: p.seeking ?? 0,
        layer: p.firstBag?.[6],
        touch: contact,
        item: p.firstBag?.[3],
        entry: p.entryTick,
        assists: p.assists,
        chalk: p.chalk,
        top: p.topTick,
        launch,
        line,
        sharedLine: line && p.route[0][4] !== seat,
      };
    });
    assert.deepEqual(row.totals, totals);
    return field;
  });
}

function summarize(list) {
  return {
    starts: list.length,
    finishes: count(list, (p) => p.finished),
    makers: count(list, (p) => p.maker),
    makerFinishes: count(list, (p) => p.finished && p.maker),
    makerPoints: sum(list, (p) => (p.maker ? p.score : 0)),
    points: sum(list, (p) => p.score),
    beats: sum(list, (p) => p.beats),
    sole: count(list, (p) => p.won && !p.tied),
    sharedFirst: count(list, (p) => p.won && p.tied),
    cappedTicks: sum(list, (p) => p.capped),
    searches: count(list, (p) => p.search),
    fallbacks: count(list, (p) => p.late),
    searchTicks: sum(list, (p) => p.effort),
    receipts: count(list, (p) => p.touch),
    usedChalk: count(list, (p) => p.chalk),
    noLaunch: count(list, (p) => !p.launch),
    launchWithoutPriorReceipt: count(list, (p) => p.launch && (!p.touch || p.touch >= p.launch)),
    receiptAtLaunchTick: count(list, (p) => p.touch && p.touch === p.launch),
    makerProvided: count(list, (p) => p.touch && p.item === null),
    ownBag: count(list, (p) => p.touch && p.item === p.seat),
    noPickupFinish: count(list, (p) => !p.touch && p.finished),
    pickupButMiss: count(list, (p) => p.touch && !p.finished),
    missBeforeMill: count(list, (p) => !p.finished && !p.entry),
    missWithoutReceiptOnApproach: count(list, (p) => !p.finished && p.entry && !p.touch),
    missAfterReceiptBelowRoof: count(list, (p) => !p.finished && p.touch && !p.top),
    missAtRoofShort: count(list, (p) => !p.finished && p.touch && p.top && p.assists < 3),
    missAtRoofQualified: count(list, (p) => !p.finished && p.touch && p.top && p.assists >= 3),
    slowMissAfterReceipt: count(list, (p) => !p.finished && p.touch && p.speed < 30),
    slowMissWithoutReceipt: count(list, (p) => !p.finished && !p.touch && p.speed < 30),
    priorReceipt: count(list, (p) => p.touch && p.launch && p.touch < p.launch),
    laterReceipt: count(list, (p) => p.touch && p.launch && p.touch > p.launch),
    targetedNoReceipt: count(list, (p) => p.search && !p.touch),
    noSearchFinish: count(list, (p) => !p.search && p.finished),
    ownBagFinish: count(list, (p) => p.touch && p.item === p.seat && p.finished),
    sharedBag: count(list, (p) => p.touch && p.item !== p.seat && p.item !== null),
    noUseFinish: count(list, (p) => !p.chalk && p.finished),
    noSearchReceipt: count(list, (p) => !p.search && p.touch),
    otherLineFirst: count(list, (p) => p.sharedLine),
    otherLineFinish: count(list, (p) => p.sharedLine && p.finished),
    slow: count(list, (p) => p.speed < 30),
    slowFinish: count(list, (p) => p.speed < 30 && p.finished),
  };
}

function outcomes(races, rows) {
  const totals = seats
    .map((i) => sum(races.flat(), (p) => (i === p.opening ? p.beats : 0)))
    .sort((a, b) => b - a);
  return {
    ...summarize(races.flat()),
    races: races.length,
    openingGapSum: totals[0] - totals[1],
    rejected: sum(rows, (r) => count(r.draws, (d) => d.accepted === false)),
    pending: sum(rows, (r) => count(r.draws, (d) => d.submitted === undefined)),
    stalled: count(races, (r) => r.every((p) => !p.finished)),
    all: count(races, (r) => r.every((p) => p.finished)),
    tiedFirst: count(races, (r) => r.some((p) => p.won && p.tied)),
    close: count(races, (r) => new Set(r.filter((p) => p.near).map((p) => p.signature)).size >= 2),
    routes: sum(races, (r) => new Set(r.filter((p) => p.finished).map((p) => p.signature)).size),
  };
}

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

// Compare identical assignments before and after the entire field changes strategy.
// Kept separate from within-field margins between different entrants.
function paired(before, after) {
  const a = before.flat(),
    b = after.flat();
  assert.equal(a.length, b.length);
  return combine(
    a.map((x, i) => {
      const y = b[i];
      assert.deepEqual(
        [x.seat, x.maker, x.opening, x.speed],
        [y.seat, y.maker, y.opening, y.speed],
      );
      return {
        gained: +(!x.finished && y.finished),
        lost: +(x.finished && !y.finished),
        makerGained: +(x.maker && !x.finished && y.finished),
        makerLost: +(x.maker && x.finished && !y.finished),
        gainedContact: +(!x.touch && !!y.touch),
        lostContact: +(!!x.touch && !y.touch),
        newContactAndFinish: +(!x.touch && !!y.touch && !x.finished && y.finished),
        gainedBeats: +(x.beats < y.beats),
        lostBeats: +(x.beats > y.beats),
        quicker: +(x.finished && y.finished && x.finish > y.finish),
        slower: +(x.finished && y.finished && x.finish < y.finish),
        matchedTicks: x.finished && y.finished ? y.finish - x.finish : 0,
      };
    }),
  );
}

function firstLoop(races, rows) {
  const kit = (p, j) => rows[j].racers[p.seat].route[0]?.[5];
  const eligible = ["fan", "flap", "line", "thrust", "lift", "step", "spring", "bounce", "vault"];
  const ascent = eligible.some((k) => {
    const chosen = races.map((r, j) => r.filter((p) => kit(p, j) === k));
    return (
      count(chosen, (r) => r.some((p) => p.won)) >= 7 &&
      2 * sum(chosen.flat(), (p) => p.beats) >= 7 * chosen.flat().length
    );
  });
  const groups = seats.map((i) => races.map((r) => r.find((p) => p.opening === i)));
  const opening = groups.some(
    (g) =>
      count(g, (p) => p.finished) >= 8 &&
      count(g, (p) => p.won) >= 6 &&
      groups.every(
        (h) =>
          g === h ||
          (sum(g, (p, j) => p.beats - h[j].beats) >= 12 &&
            sum(g, (p, j) => +((p.finish ?? Infinity) < (h[j].finish ?? Infinity))) >= 7),
      ),
  );
  return { opening: +opening, ascent: +ascent };
}

function margin(field, a, b) {
  const diff = (f) => sum(field, (p) => (p.group === a ? 1 : p.group === b ? -1 : 0) * f(p));
  return { beats: diff((p) => p.beats), receipts: diff((p) => +!!p.touch) };
}
function dominates(races, a, b) {
  const series = races.map((r) => margin(r, a, b).beats);
  return (
    count(races.flat(), (p) => p.group === a && p.finished) >= 16 &&
    count(series, (n) => n > 0) >= 7 &&
    sum(series, (n) => n) >= 24 &&
    sum(series.slice(0, 6), (n) => n) > 0 &&
    sum(series.slice(6), (n) => n) > 0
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

function checkResults(expected, hypothesis, verdict) {
  const pairs = expected.map(({ winner, rival }) => [winner, rival]);
  assert.deepEqual(
    pairs,
    hypothesis.pairs.map(({ leader, rival }) => [leader, rival]),
  );
  assert.deepEqual(
    pairs,
    verdict.results.map(({ leader, rival }) => [leader, rival]),
  );
  for (const [i, { winner, rival, ...holds }] of expected.entries()) {
    assert.deepEqual(verdict.results[i].holds, holds);
    assert.equal(verdict.results[i].support, Object.values(holds).every(Boolean));
  }
}

const partial = mode === "sample";
const m = JSON.parse(read("manifest.json"));
assert.equal(m.sourceTree, "9153133e2164e919a8401a205e56f808baf36a3d");
assert.equal(m.protocol, "2f129c074b5b268adace93a25a704845a3ecdfe1");
assert.equal(m.seconds, 45);
const ledger = read("events.jsonl");
const events = lines(partial ? ledger.subarray(0, ledger.lastIndexOf(10) + 1) : ledger);
if (!partial) {
  assert.equal(events.at(-1).type, "complete");
  assert(events.at(-1).activeMs >= m.activeTargetMs);
}
const final = events.findLast((e) => e.type === "level-complete");
assert(final, "No complete levels");
const logs = Object.groupBy(events.slice(0, events.indexOf(final) + 1), (e) => e.profile);
const rooms = new Set();
const levels = [];
for (const { profile, recipe, room } of events
  .slice(0, events.indexOf(final) + 1)
  .filter((e) => e.type === "level")) {
  const log = logs[profile];
  assert.equal(log.at(-1).type, "level-complete");
  assert.equal(profile, room * 6 + (profile % 6));
  assert(!rooms.has(room));
  rooms.add(room);
  if (!m.args.pilot) assert(room < 49152 && !m.exclude.includes(room));
  const raw = read("levels/" + profile + ".jsonl.gz");
  assert.equal(sha(raw), log.at(-1).sha256);
  const blocks = lines(gunzipSync(raw));
  const rows = {},
    groups = {};
  for (const [arm, b] of Object.entries(Object.groupBy(blocks, (b) => b.arm)).sort()) {
    b.sort((x, y) => x.block - y.block);
    assert.deepEqual(
      b.map((x) => x.block),
      [0, 1],
    );
    assert(b.every((x) => x.profile === profile && x.rows.length === 6));
    rows[arm] = b.flatMap((x) => x.rows);
    groups[arm] = entries(rows[arm], m.seconds * 120);
    const obs = log.find((e) => e.type === "observation" && e.arm === arm);
    assert(rows[arm].every((r) => r.hash === obs.course));
    for (const id of roles) {
      const t = summarize(groups[arm].flat().filter((p) => p.group === id));
      const recorded = obs.stats.tactics[id];
      assert.deepEqual(
        [t.beats, t.finishes, t.receipts, t.makerFinishes, t.sole, t.points],
        [
          recorded.beats,
          recorded.finishes,
          recorded.contacts,
          recorded.makerFinishes,
          recorded.outright,
          recorded.points,
        ],
      );
    }
  }
  const replay = sha(
    JSON.stringify(rows, (k, v) => (k === "startedMs" || k === "intervals" ? undefined : v)),
  );
  levels.push({
    profile,
    recipe,
    duplicate: log.at(-2).repeat ?? false,
    replay,
    ...audit(groups, rows, log),
  });
}
const overall = totals(levels);
assert.equal(overall.rooms, final.count);
assert.equal(overall.triggered, final.triggered);
assert.equal(overall.contrasts.n, final.pairs);
assert.equal(overall.contrasts.joint, final.held);
assert.equal(
  sum(Object.values(overall.arms), (v) => v.races),
  final.races,
);
const report = {
  overall,
  byRecipe: by(levels, (l) => l.recipe, totals),
  examples: counterexamples(levels),
};
const replays = Object.fromEntries(levels.map((l) => [l.profile, l.replay]));
if (mode === "archive") {
  assert(m.activeTargetMs >= 3600000 && !m.args.pilot);
  mkdirSync(dest);
  const write = (name, v) => writeFileSync(join(dest, name), v, { flag: "wx" });
  const { args, pid, port, ...meta } = m;
  write("index.json", dump({ ...meta, ledgerSha256: sha(ledger), replays }));
  write("profiles.json", dump(levels.map((l) => l.profile)));
  write("summary.json.gz", gzipSync(dump(report), { level: 9 }));
  write("events.jsonl.gz", gzipSync(ledger, { level: 9 }));
  console.log(dump({ overall, ledgerSha256: sha(ledger) }));
} else if (mode === "replay") {
  const index = JSON.parse(readFileSync(join(dest, "index.json")));
  assert.equal(index.sourceTree, m.sourceTree);
  assert.equal(index.seconds, m.seconds);
  for (const [profile, digest] of Object.entries(replays))
    assert.equal(index.replays[profile], digest);
  console.log("Reproduced", levels.length, "profiles including all strategies.");
} else if (partial || mode === "summary") console.log(dump(report));
else throw Error("Expected sample, summary or archive RAW [DEST], or replay RAW ARCHIVE.");
