// #3. Extend the existing paired room report with the supply-specific evidence.
// An invocation is one pair of releases and one cohort. Never pool exposures.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { scenario } from "./level-study/approach.mjs";
import { closePiers } from "./level-study/piers.mjs";

const [before, after, panel, scope, out] = process.argv.slice(2);
assert(["common", "fresh"].includes(panel) && ["standard", "challenge"].includes(scope) && out);
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const put = (name, v) => writeFileSync(join(out, name), v, { flag: "wx" });
const sha = (v) => createHash("sha256").update(v).digest("hex");
const count = (list, f) => list.filter(f).length;
const grouped = (list, f, reduce) =>
  Object.fromEntries(Object.entries(Object.groupBy(list, f)).map(([k, rows]) => [k, reduce(rows)]));
const balanced = scope === "challenge";

function load(root, seconds) {
  const dir = join(root, panel + "-" + seconds),
    meta = json(join(dir, "manifest.json"));
  const rooms = meta.profiles.map((profile, index) => {
    const blocks = gunzipSync(readFileSync(join(dir, "levels", profile + ".jsonl.gz")))
      .toString()
      .trim()
      .split("\n")
      .map((s) => JSON.parse(s));
    const recipe = balanced ? index % 8 : null;
    const rows = blocks.flatMap((b) => {
      assert.equal(b.recipe ?? null, recipe, "Recipe requires original panel order");
      assert(!b.mixed);
      return b.rows;
    });
    assert.equal(rows.length, 12);
    for (const r of rows) {
      assert.equal(r.profile, profile);
      if (r.approach) assert(r.approach.every((p) => p === 0));
      const course = JSON.parse(decodeURIComponent(r.hash.split("#race=6.")[1]));
      assert.equal(course[0], profile);
      const pieces = course[2];
      if (balanced) {
        const site = scenario(profile, recipe);
        const expected = site.bag
          ? ["climbing chalk", site.bag, site.y ?? 305]
          : ["umbrella", site.umbrella, 293];
        assert.deepEqual(pieces.slice(-2), [["fixed stone", site.stone, 285], expected]);
        assert(r.racers.every((p) => p.touch?.[0] === p.chalkTick));
        if (site.bag)
          assert(
            r.racers.every((p) => p.firstBag[1] === site.bag && p.firstBag[2] === expected[2]),
          );
      } else assert(!pieces.some((p) => p[0] === "climbing chalk" || p[0] === "umbrella"));
    }
    return { profile, recipe, rows };
  });
  return { meta, rooms };
}

function inspect(r, i) {
  const p = r.racers[i],
    touch = p.chalkTick,
    launch = p.route[0]?.[0];
  const line = p.route[0]?.[5] === "line" && p.route[0][4] !== i;
  if (p.touch) assert(p.touch[0] === touch && p.touch[6] === 6 && p.touch[7] === 0);
  if (p.chalk) assert(touch);
  const stage =
    p.finish !== null
      ? "finished"
      : !touch
        ? !p.bankTick
          ? "beforeBank"
          : "noReceipt"
        : !launch
          ? "noLaunch"
          : !p.topTick
            ? "belowRoof"
            : p.assists < 3
              ? "shortAtRoof"
              : "otherAtRoof";
  const timing = !touch
    ? "none"
    : !launch
      ? "noLaunch"
      : touch < launch
        ? "earlier"
        : touch === launch
          ? "same"
          : "later";
  return {
    seat: i,
    maker: r.maker === i,
    wpm: r.wpm[i],
    stage,
    timing,
    received: !!touch,
    touch,
    launch,
    line,
    chalk: p.chalk,
    finish: p.finish,
    completed: p.finish !== null,
    beats: count(r.racers, (q) => (q.finish ?? Infinity) > (p.finish ?? Infinity)),
    points: r.scores[i],
    bag: p.firstBag?.slice(0, 4),
    credited: p.assists,
  };
}

function stats(seats) {
  const group = (side) => {
    const part = seats.map((x) => x[side]);
    return {
      receipts: count(part, (p) => p.received),
      finishes: count(part, (p) => p.completed),
      makerFinishes: count(part, (p) => p.maker && p.completed),
      noPickupFinish: count(part, (p) => !p.received && p.completed),
      noChalkFinish: count(part, (p) => !p.chalk && p.completed),
      lineFirst: count(part, (p) => p.line),
      lineFirstFinish: count(part, (p) => p.line && p.completed),
      missesAfterReceipt: count(part, (p) => p.received && !p.completed),
      order: grouped(
        part,
        (p) => p.timing,
        (a) => a.length,
      ),
      stage: grouped(
        part,
        (p) => p.stage,
        (a) => a.length,
      ),
    };
  };
  return {
    starts: seats.length,
    before: group("a"),
    after: group("b"),
    gained: count(seats, (x) => x.gained),
    lost: count(seats, (x) => x.lost),
    makerGained: count(seats, (x) => x.gained && x.a.maker),
    makerLost: count(seats, (x) => x.lost && x.a.maker),
    gainedPickup: count(seats, ({ a, b }) => !a.received && b.received),
    lostPickup: count(seats, ({ a, b }) => a.received && !b.received),
    gainedBoth: count(seats, ({ a, b, gained }) => gained && !a.received && b.received),
    gainedOnlyFinish: count(seats, ({ a, gained }) => gained && a.received),
    gainedBeatsDespiteSlower: count(
      seats,
      ({ a, b }) => a.completed && b.completed && b.beats > a.beats && b.finish > a.finish,
    ),
    lostBeatsDespiteFaster: count(
      seats,
      ({ a, b }) => a.completed && b.completed && b.beats < a.beats && b.finish < a.finish,
    ),
    matchedSlower: count(seats, ({ a, b }) => a.completed && b.completed && b.finish > a.finish),
    matchedFaster: count(seats, ({ a, b }) => a.completed && b.completed && b.finish < a.finish),
  };
}

// The original checks retain room-paired intervals, strict placement, coarse and
// exact pier classifications, score totals and all individual regressions.
execFileSync(process.execPath, ["scripts/level-study/compare.mjs", before, after, panel, out], {
  stdio: "inherit",
});
for (const seconds of [45, 120]) {
  const report = json(join(out, seconds + "-comparison.json"));
  const [a, b] = [before, after].map((root) => load(root, seconds));
  assert.deepEqual(a.meta.profiles, b.meta.profiles);
  assert.equal(a.meta.revision, report.original.from);
  assert.equal(b.meta.revision, report.original.to);
  const pairs = a.rooms.flatMap(({ profile, recipe, rows }, j) =>
    rows.map((r, k) => {
      const s = b.rooms[j].rows[k];
      assert.equal(r.hash, s.hash);
      const id = [profile, Math.floor(k / 6), r.maker];
      const seats = r.racers.map((_, i) => {
        const a = inspect(r, i),
          b = inspect(s, i);
        const gained = !a.completed && b.completed,
          lost = a.completed && !b.completed;
        return { id: [...id, i], recipe, a, b, gained, lost };
      });
      return { id, recipe, seats, split: [closePiers(r), closePiers(s)] };
    }),
  );
  const all = pairs.flatMap((r) => r.seats),
    summary = stats(all);
  assert.equal(summary.before.finishes, report.base.finished);
  assert.equal(summary.after.finishes, report.current.finished);
  assert.equal(summary.gained, report.details.gained);
  assert.equal(summary.lost, report.details.lost);
  const byRecipe = grouped(
    pairs,
    (r) => r.recipe ?? "original",
    (cases) => ({
      rooms: cases.length / 12,
      ...stats(cases.flatMap((c) => c.seats)),
      splits: [0, 1].map((i) => count(cases, (c) => c.split[i])),
      wipeouts: ["a", "b"].map((key) =>
        count(cases, (c) => c.seats.every((s) => !s[key].completed)),
      ),
    }),
  );
  if (balanced && seconds === 45) {
    assert.equal(Object.keys(byRecipe).length, 8);
    for (const group of Object.values(byRecipe)) assert.equal(group.rooms, 12);
  }
  // Preserve every assignment including all failures and unchanged passes. These
  // diagnostics condition on control outcomes and are never new primaries.
  const bytes = gzipSync(JSON.stringify(pairs), { level: 9 });
  put(seconds + "-supplies.json.gz", bytes);
  const { finished, makerFinished, chalkContact } = report.original.paired;
  const details = {
    panel,
    scope,
    seconds,
    offset: a.meta.offset,
    from: a.meta.revision,
    to: b.meta.revision,
    rowsSha256: sha(bytes),
    sourceTrees: [a.meta.sourceTree, b.meta.sourceTree],
    fingerprints: report.replays,
    summary,
    byRecipe,
    byInitialStage: grouped(all, (x) => x.a.stage, stats),
    byInitialRoute: grouped(
      all,
      (x) => (x.a.line ? "sharedLine" : x.a.launch ? "other" : "noLaunch"),
      stats,
    ),
    byInitialReceipt: grouped(all, (x) => x.a.timing, stats),
    pairedRoomIntervals: { finished, makerFinished, chalkContact },
  };
  put(seconds + "-supplies.json", JSON.stringify(details, null, 2) + "\n");
  console.log({
    panel,
    scope,
    seconds,
    finished,
    makerFinished,
    gained: summary.gained,
    lost: summary.lost,
  });
}
