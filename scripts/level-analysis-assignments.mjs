// #3. Recompute simultaneous starts, places and test assignments from raw host records.
// Keep host decisions and this audit independent.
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

export {
  seats,
  roles,
  sum,
  count,
  combine,
  by,
  summarize,
  outcomes,
  paired,
  firstLoop,
  margin,
  dominates,
  checkResults,
};

export function auditRecords({
  sourceTree,
  protocol,
  pilotProtocol = protocol,
  audit,
  totals,
  describe,
}) {
  const partial = mode === "sample";
  const m = JSON.parse(read("manifest.json"));
  assert.equal(m.sourceTree, sourceTree);
  assert.equal(m.protocol, m.args.pilot ? pilotProtocol : protocol);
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
      ...audit(groups, rows, log, m),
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
  const report = { overall, ...describe(levels) };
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
}
