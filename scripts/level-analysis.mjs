// Issue #3. Read-only analysis of six-racer host records. No engine imports.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { stepStudy } from "./level-analysis-step.mjs";
import { audit } from "./level-analysis-verdicts.mjs";

const [mode, first, second] = process.argv.slice(2);
const seats = [0, 1, 2, 3, 4, 5];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => sum(a) / a.length;
const rate = (a) => mean(a.map(Number));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const print = (x) =>
  console.log(JSON.stringify(x, (_, v) => (typeof v === "number" ? Number(v.toFixed(6)) : v), 2));
const lines = (data) =>
  data
    .toString()
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

// The common panel and each fresh panel use disjoint offsets in this fixed shuffle.
// One independent room per profile. Exclude the random room seen by QA in the pilot.
function panel(start, size) {
  const bag = Array.from({ length: 16384 }, (_, i) => 49152 + i).filter((n) => n !== 60527);
  assert.ok(
    Number.isInteger(start) &&
      start >= 0 &&
      Number.isInteger(size) &&
      size > 0 &&
      start + size <= bag.length,
  );
  const profiles = [];
  for (let i = 0; i < start + size; i++) {
    const draw = createHash("sha256").update(`GTFM_Party #3 held-out room ${i}`).digest();
    const j = i + Math.floor((draw.readUInt32LE() / 2 ** 32) * (bag.length - i));
    [bag[i], bag[j]] = [bag[j], bag[i]];
    profiles.push(6 * bag[i] + Math.floor((draw.readUInt32LE(4) / 2 ** 32) * 6));
  }
  return profiles.slice(start);
}

function distinctRoutes(racers) {
  return new Set(
    racers.map((p) =>
      JSON.stringify([p.waterTicks.map((t) => t > 0), p.route.map((step) => step[5])]),
    ),
  ).size;
}

// Outcome rates are per race unless noted. Equal-weight each room, including stalls.
function measure(rows, deadline, openings) {
  assert.equal(rows.length, 12);
  const openingBeats = seats.map(() => 0);
  const metrics = rows.map(({ racers, maker, draws, policies, wpm, scores }) => {
    const times = racers.map((p) => p.finish ?? Infinity);
    const first = Math.min(...times);
    const finishers = racers.filter((p) => p.finish !== null);
    const winners = finishers.filter((p) => p.finish === first);
    const near = finishers.filter((p) => p.finish <= first + 120);
    const bySpeed = seats.toSorted((a, b) => wpm[a] - wpm[b]);
    const result = {
      finished: finishers.length / 6,
      makerFinished: Number(Number.isFinite(times[maker])),
      wipeout: Number(!finishers.length),
      allFinished: Number(finishers.length === 6),
      tiedFirst: Number(winners.length > 1),
      distinctRoutes: distinctRoutes(finishers),
      closeRoutes: Number(distinctRoutes(near) >= 2),
      firstSeconds: Math.min(first, deadline) / 120,
      lastSeconds: Math.min(Math.max(...times), deadline) / 120,
      racerSeconds: mean(times.map((t) => Math.min(t, deadline))) / 120,
      rejectedPerRace: draws.filter((d) => d.accepted === false).length,
      pendingPerRace: draws.filter((d) => d.submitted === undefined).length,
      noFirstChannel: rate(racers.map((p) => !p.farTick)),
      noSecondBank: rate(racers.map((p) => !p.bankTick)),
      noMill: rate(racers.map((p) => !p.millTick)),
      noAscent: rate(racers.map((p) => !p.route.length)),
      noSummit: rate(racers.map((p) => !p.topTick)),
      chalkContact: rate(racers.map((p) => !!p.chalkTick)),
      slow: rate(wpm.map((s) => s < 30)),
      slowFinished: rate(wpm.map((s, i) => s < 30 && Number.isFinite(times[i]))),
      chalk5: rate(racers.map((p) => p.chalk >= 5)),
      typingSeconds: mean(racers.map((p) => p.typing)) / 120,
      makerPoints: scores[maker],
    };
    for (const i of seats) {
      const p = policies[i];
      const beats = times.filter((t) => t > times[i]).length;
      const finished = Number(Number.isFinite(times[i]));
      const won = Number(finished && times[i] === first);
      openingBeats[p] += beats;
      result[`seat${i + 1}Finished`] = finished;
      result[`seat${i + 1}Beats`] = beats;
      result[`seat${i + 1}First`] = won;
      result[`speedRank${bySpeed.indexOf(i) + 1}Finished`] = finished;
      result[`speedRank${bySpeed.indexOf(i) + 1}Beats`] = beats;
      result[`${openings[p]} finished`] = finished;
      result[`${openings[p]} beats`] = beats;
      result[`${openings[p]} first`] = won;
      result[`${openings[p]} used`] = Number(racers[i].used.includes(openings[p]));
    }
    return result;
  });
  const ranked = openingBeats.toSorted((a, b) => b - a);
  return { ...averages(metrics), topGap: (ranked[0] - ranked[1]) / 12 };
}

function averages(rows) {
  return Object.fromEntries(Object.keys(rows[0]).map((k) => [k, mean(rows.map((r) => r[k]))]));
}

function load(dir, partial = false, inspect) {
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const ledger = readFileSync(join(dir, "events.jsonl"));
  let events = lines(partial ? ledger.subarray(0, ledger.lastIndexOf(10) + 1) : ledger);
  if (partial) {
    const end = events.findLastIndex((e) => e.type === "level-complete");
    assert.ok(end >= 0);
    events = events.slice(0, end + 1);
  } else {
    assert.equal(events.at(-1).type, "complete", "Refuse partial evidence");
    assert.ok(events.at(-1).activeMs >= manifest.activeTargetMs);
  }
  const byProfile = Object.groupBy(
    events.filter((e) => e.profile !== undefined),
    (e) => e.profile,
  );
  const rooms = new Set();
  const levels = [];
  for (const [key, log] of Object.entries(byProfile)) {
    const profile = Number(key);
    const room = Math.floor(profile / 6);
    assert.ok(!rooms.has(room), "Repeated room would invalidate paired intervals");
    rooms.add(room);
    const raw = readFileSync(join(dir, "levels", `${key}.jsonl.gz`));
    assert.equal(log.at(-1).type, "level-complete");
    assert.equal(sha(raw), log.at(-1).sha256);
    const matches = lines(gunzipSync(raw));
    const arms = {};
    for (const [name, blocks] of Object.entries(Object.groupBy(matches, (m) => m.arm))) {
      blocks.sort((a, b) => a.block - b.block);
      assert.deepEqual(
        blocks.map((m) => m.block),
        [0, 1],
      );
      assert.ok(blocks.every((m) => m.profile === profile && m.rows.length === 6));
      arms[name] = blocks.flatMap((m) => m.rows);
    }
    const deadline = manifest.seconds * 120;
    const checks = audit(arms, log, manifest);
    inspect?.(profile, arms, log, checks, deadline);
    const outcomes = {};
    for (const [name, rows] of Object.entries(arms))
      outcomes[name] = measure(rows, deadline, manifest.openings);
    const rows = arms.base;
    outcomes.base.dominant = Number(checks.opening !== null);
    outcomes.base.ascentDominant = Number(checks.ascent !== null);
    const schedule = rows.map((r) => [r.profile, r.room, r.hash, r.maker, r.policies, r.wpm]);
    const replay = sha(
      JSON.stringify(
        Object.keys(arms)
          .sort()
          .map((name) => [name, arms[name]]),
        (key, value) => (key === "intervals" || key === "startedMs" ? undefined : value),
      ),
    );
    const wins = rows.flatMap((r) =>
      r.racers.filter(
        (p) =>
          p.finish !== null && p.finish === Math.min(...r.racers.map((q) => q.finish ?? Infinity)),
      ),
    );
    const winnersUsingChalk = wins.filter((p) => p.chalk >= 5).length;
    levels.push({
      profile,
      schedule,
      outcomes,
      checks,
      replay,
      winners: wins.length,
      winnersUsingChalk,
    });
  }
  assert.equal(levels.length, events.at(-1).count);
  const completion = events.at(-1);
  assert.equal(levels.filter((l) => l.checks.opening !== null).length, completion.leaders);
  assert.equal(levels.filter((l) => l.checks.ascent !== null).length, completion.ascentLeaders);
  assert.equal(sum(levels.map((l) => Object.keys(l.outcomes).length * 12)), completion.races);
  return { manifest, levels, completion, ledger };
}

const core = [
  "finished",
  "makerFinished",
  "makerPoints",
  "wipeout",
  "allFinished",
  "closeRoutes",
  "distinctRoutes",
  "tiedFirst",
  "topGap",
  "dominant",
  "ascentDominant",
  "firstSeconds",
  "lastSeconds",
  "racerSeconds",
  "rejectedPerRace",
  "pendingPerRace",
  "noFirstChannel",
  "noSecondBank",
  "noMill",
  "noAscent",
  "noSummit",
  "chalkContact",
  "slow",
  "slowFinished",
  "chalk5",
];
const subset = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));
const baseline = (level) => level.outcomes.base;
const changes = (before, after) =>
  Object.fromEntries(
    Object.keys(after).map((k) => {
      const value = after[k] - before[k];
      return [k, Math.abs(value) < 1e-10 ? 0 : value];
    }),
  );
const counts = (values) =>
  Object.fromEntries(
    Object.entries(Object.groupBy(values, (x) => x)).map(([k, v]) => [k, v.length]),
  );

function summary({ manifest, levels, completion }) {
  const family = {};
  for (const [key, group] of Object.entries(Object.groupBy(levels, (l) => l.profile % 6))) {
    family[key] = { rooms: group.length, ...subset(averages(group.map(baseline)), core) };
  }
  const tests = {};
  for (const name of new Set(levels.flatMap((l) => Object.keys(l.checks.tests)))) {
    const group = levels.filter((l) => name in l.checks.tests);
    const held = group.filter((l) => l.checks.tests[name]);
    tests[name] = {
      tested: group.length,
      held: held.length,
      failed: group.length - held.length,
      heldExamples: held.slice(0, 4).map((l) => l.profile),
      failedExamples: group
        .filter((l) => !l.checks.tests[name])
        .slice(0, 4)
        .map((l) => l.profile),
    };
  }
  const effects = {};
  for (const arm of new Set(levels.flatMap((l) => Object.keys(l.outcomes)))) {
    if (arm === "base") continue;
    const group = levels.filter((l) => arm in l.outcomes);
    effects[arm] = {
      rooms: group.length,
      deltaFromSameRooms: subset(
        averages(group.map((l) => changes(baseline(l), l.outcomes[arm]))),
        core,
      ),
    };
  }
  const ascents = Object.groupBy(
    levels.filter((l) => l.checks.ascent),
    (l) => l.checks.ascent,
  );
  const byAscent = Object.fromEntries(
    Object.entries(ascents).map(([kit, group]) => [
      kit,
      {
        rooms: group.length,
        baseline: subset(averages(group.map(baseline)), [
          "makerFinished",
          "finished",
          "closeRoutes",
          "topGap",
        ]),
        held: Object.fromEntries(
          ["h3", "h4", "h5", "h6"]
            .filter((k) => k in group[0].checks.tests)
            .map((k) => [k, group.filter((l) => l.checks.tests[k]).length]),
        ),
      },
    ]),
  );
  return {
    revision: manifest.revision,
    seconds: manifest.seconds,
    completion,
    baseline: averages(levels.map(baseline)),
    family,
    openingLeaders: counts(levels.map((l) => l.checks.opening ?? "none")),
    ascentLeaders: counts(levels.map((l) => l.checks.ascent ?? "none")),
    winners: sum(levels.map((l) => l.winners)),
    winnersUsingChalkFiveTimes: sum(levels.map((l) => l.winnersUsingChalk)),
    byAscent,
    tests,
    effects,
  };
}

// Paired whole-room percentile bootstrap. The same draw is used for each metric.
function interval(paired) {
  let state = 0x3210dcba;
  const means = [];
  for (let b = 0; b < 2500; b++) {
    const sample = paired.map(() => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return paired[Math.floor((state / 2 ** 32) * paired.length)];
    });
    means.push(averages(sample));
  }
  return Object.fromEntries(
    Object.keys(paired[0]).map((k) => {
      const sorted = means.map((row) => row[k]).sort((x, y) => x - y);
      const values = paired.map((row) => row[k]);
      return [
        k,
        {
          delta: mean(values),
          lower: sorted[62],
          upper: sorted[2437],
          up: values.filter((x) => x > 0).length,
          down: values.filter((x) => x < 0).length,
        },
      ];
    }),
  );
}

function compare(a, b) {
  assert.deepEqual(a.manifest.openings, b.manifest.openings, "Opening list changed");
  assert.equal(a.manifest.seconds, b.manifest.seconds, "Race timer changed");
  assert.deepEqual(
    a.levels.map((l) => l.schedule),
    b.levels.map((l) => l.schedule),
    "Course input, room, timing or assignments differ",
  );
  const paired = a.levels.map((l, i) => changes(baseline(l), baseline(b.levels[i])));
  const extremes = {};
  for (const k of ["finished", "makerFinished", "closeRoutes", "topGap", "racerSeconds"]) {
    const ordered = paired
      .map((row, i) => [a.levels[i].profile, row[k]])
      .filter(([, v]) => v !== 0)
      .sort((x, y) => x[1] - y[1]);
    extremes[k] = {
      decreases: ordered.filter(([, v]) => v < 0).slice(0, 4),
      increases: ordered.filter(([, v]) => v > 0).slice(-4),
    };
  }
  return {
    from: a.manifest.revision,
    to: b.manifest.revision,
    seconds: a.manifest.seconds,
    rooms: a.levels.length,
    zeroEventUpper95: 1 - 0.05 ** (1 / a.levels.length),
    before: subset(averages(a.levels.map(baseline)), core),
    after: subset(averages(b.levels.map(baseline)), core),
    paired: interval(paired),
    extremes,
  };
}

// Save all events, including predictions, controls, outcomes and notes. Keep
// raw race traces local. Link the original compressed records via level-complete
// digests and deterministic replays via timing-independent gameplay digests.
function archive(run, out) {
  const { manifest, ledger, levels } = run;
  const { args, pid, port, ...method } = manifest;
  const tape = gzipSync(ledger, { level: 9 });
  const write = (name, data) => writeFileSync(join(out, name), data, { flag: "wx" });
  const json = (obj) => `${JSON.stringify(obj, null, 2)}\n`;
  const profiles = lines(ledger)
    .filter((e) => e.type === "level")
    .map((e) => e.profile);
  const index = {
    ...method,
    baseline: !!args.baseline,
    ledgerSha256: sha(ledger),
    replays: Object.fromEntries(levels.map((l) => [l.profile, l.replay])),
  };
  mkdirSync(out);
  write("index.json", json(index));
  write("profiles.json", json(profiles));
  write("events.jsonl.gz", tape);
  write("summary.json", json(summary(run)));
  print({ rooms: profiles.length, ledgerBytes: tape.length, ledgerSha256: index.ledgerSha256 });
}

function records(out, profile) {
  const index = JSON.parse(readFileSync(join(out, "index.json"), "utf8"));
  const ledger = gunzipSync(readFileSync(join(out, "events.jsonl.gz")));
  assert.equal(sha(ledger), index.ledgerSha256);
  const rows = lines(ledger).filter((e) => e.profile === Number(profile));
  assert.ok(rows.length, "Profile missing from archive");
  for (const row of rows) console.log(JSON.stringify(row));
}

function verifyReplay(out, run) {
  const index = JSON.parse(readFileSync(join(out, "index.json"), "utf8"));
  assert.equal(index.sourceTree, run.manifest.sourceTree);
  assert.equal(index.seconds, run.manifest.seconds);
  for (const level of run.levels)
    assert.equal(
      level.replay,
      index.replays[level.profile],
      `Replay diverged on profile ${level.profile}`,
    );
  print({ matched: run.levels.length, archived: Object.keys(index.replays).length });
}

// A larger fresh panel is collected as successive independent 96-room blocks.
// Re-read every raw profile and bootstrap once across the complete room set.
function pairedBlocks(firstDir, secondDir) {
  const a = load(firstDir),
    b = load(secondDir);
  for (const k of ["revision", "sourceTree", "seconds", "scripts", "openings", "scope"])
    assert.deepEqual(a.manifest[k], b.manifest[k], k);
  assert.equal(b.manifest.offset, a.manifest.offset + 96);
  for (const { manifest, levels } of [a, b]) {
    const expected = panel(manifest.offset, manifest.seconds === 45 ? 96 : 12);
    assert.deepEqual(manifest.profiles, expected);
    assert.deepEqual(
      levels.map((l) => l.profile),
      expected.toSorted((x, y) => x - y),
    );
  }
  const levels = [...a.levels, ...b.levels].sort((x, y) => x.profile - y.profile);
  assert.equal(new Set(levels.map((l) => Math.floor(l.profile / 6))).size, levels.length);
  return { manifest: a.manifest, levels };
}

if (mode === "panel") print(panel(Number(first), Number(second)));
else if (mode === "steps" || mode === "sample-steps") {
  const study = stepStudy();
  const run = load(first, mode === "sample-steps", study.observe);
  print({ revision: run.manifest.revision, completion: run.completion, ...study.report() });
} else if (mode === "sample") print(summary(load(first, true)));
else if (mode === "archive") archive(load(first), second);
else if (mode === "records") records(first, second);
else if (mode === "replay") verifyReplay(first, load(second));
else if (mode === "summary") print(summary(load(first)));
else if (mode === "compare") print(compare(load(first), load(second)));
else if (mode === "compare-blocks")
  print(compare(pairedBlocks(first, second), pairedBlocks(process.argv[5], process.argv[6])));
else
  throw Error(
    "Expected panel, sample, archive, records, replay, summary, compare, compare-blocks, steps or sample-steps. See docs/level-design.",
  );
