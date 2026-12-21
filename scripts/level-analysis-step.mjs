// Post-hoc decomposition of the H5 assignment test. No extra simulations.
// Keep all counterpart assignments, including misses, for the main contrast.
import assert from "node:assert/strict";

const average = (rows, fn) =>
  rows.length ? rows.reduce((n, row) => n + Number(fn(row)), 0) / rows.length : null;
const tally = (rows, fn) => rows.filter(fn).length;
const groups = (rows, key, summarize) =>
  Object.fromEntries(Object.entries(Object.groupBy(rows, key)).map(([k, g]) => [k, summarize(g)]));
const counts = (rows, key) => groups(rows, key, (rows) => rows.length);
const kit = (p) => p.route[0]?.[5] ?? "none";
const rooms = (rows) => new Set(rows.map((r) => r.profile)).size;

function data(r, seat, words, limit) {
  const p = r.racers[seat],
    [launch, next] = p.route;
  const word = words[r.assigned[seat]];
  const drafts = r.draws.filter((d) => d.seat === seat && d.phrase === word);
  const taken = drafts.find((d) => d.accepted);
  return {
    wpm: r.wpm[seat],
    opening: r.policies[seat],
    assigned: r.assigned[seat],
    first: kit(p),
    credited: p.used.includes(word),
    attempt: drafts.length > 0,
    accepted: !!taken,
    reject: drafts.some((d) => d.accepted === false),
    pending: drafts.some((d) => !d.submitted),
    owner: launch?.[4] === seat,
    keys: word.length,
    price: taken ? taken.submitted - taken.tick : null,
    typing: p.typing,
    extra: p.built.filter((s) => s !== word).join("|"),
    mill: p.millTick,
    chalk: p.chalkTick,
    launch: launch?.[0],
    next: next?.[0],
    x: launch?.[1],
    y: launch?.[2],
    through: next ? next[0] - launch[0] : null,
    nextX: next?.[1],
    active: p.actions[kit(p)],
    allChalk: p.route.length === 7 && p.route.slice(1).every((t) => t[5] === "chalk"),
    top: p.topTick,
    finish: p.finish,
    capped: p.finish ?? limit,
    beats: r.racers.filter((other) => (p.finish ?? Infinity) < (other.finish ?? Infinity)).length,
  };
}
function exposure(players) {
  return {
    assigned: players.length,
    tried: tally(players, (p) => p.attempt),
    accepted: tally(players, (p) => p.accepted),
    rejected: tally(players, (p) => p.reject),
    pending: tally(players, (p) => p.pending),
    credited: tally(players, (p) => p.credited),
    launched: tally(players, (p) => p.first === p.assigned),
    otherFirst: counts(
      players.filter((p) => p.assigned !== p.first),
      (p) => p.first,
    ),
    finished: tally(players, (p) => p.finish),
    meanBeats: average(players, (p) => p.beats),
    meanTyping: average(players, (p) => p.typing),
  };
}
const difference = (pairs, fn) => average(pairs, ({ a, b }) => fn(a) - fn(b));
const matches = (p) =>
  [p.a, p.b].every(
    (r) =>
      r.first === r.assigned &&
      r.owner &&
      r.accepted &&
      r.allChalk &&
      r.top &&
      r.finish &&
      r.mill &&
      r.chalk &&
      r.price,
  );
const close = (p) => matches(p) && Math.abs(p.a.x - p.b.x) <= 2;
// Pair the three leftward and three rightward steering targets within
// each room. A room with both provides one contrast, regardless of uptake.
function withinRoom(pairs) {
  const contrasts = [];
  for (const rows of Object.values(Object.groupBy(pairs, (p) => p.profile))) {
    const left = rows.filter((p) => p.target < 2978);
    const right = rows.filter((p) => p.target >= 2978);
    if (!left.length || !right.length) continue;
    const delta = (fn) => difference(left, fn) - difference(right, fn);
    contrasts.push({
      time: delta((p) => p.through),
      end: delta((p) => p.finish),
      beats: delta((p) => p.beats),
    });
  }
  return {
    rooms: contrasts.length,
    largerStepSavingsOnLeft: tally(contrasts, (c) => c.time < 0),
    launchToNext: average(contrasts, (c) => c.time),
    finish: average(contrasts, (c) => c.end),
    beats: average(contrasts, (c) => c.beats),
  };
}
function phases(pairs) {
  const active = pairs.filter(({ a, b }) => a.active && b.active && b.first !== "line");
  return {
    rooms: rooms(pairs),
    pairs: pairs.length,
    meanWPM: average(pairs, (p) => p.a.wpm),
    letters: difference(pairs, (x) => x.keys),
    kitTyping: difference(pairs, (x) => x.price),
    allTyping: difference(pairs, (x) => x.typing),
    atMill: difference(pairs, (x) => x.mill),
    millToLaunch: difference(pairs, (x) => x.launch - x.mill),
    atLaunch: difference(pairs, (x) => x.launch),
    launchToNext: difference(pairs, (x) => x.through),
    stepDuration: average(pairs, (p) => p.a.through),
    alternativeDuration: average(pairs, (p) => p.b.through),
    nextToTop: difference(pairs, (x) => x.top - x.next),
    topToFinish: difference(pairs, (x) => x.finish - x.top),
    atFinish: difference(pairs, (x) => x.finish),
    stepFasterToNext: tally(pairs, ({ a, b }) => a.through < b.through),
    stepFasterToFinish: tally(pairs, ({ a, b }) => a.finish < b.finish),
    activeCount: active.length,
    stepActive: average(active, (p) => p.a.active),
    alternativeActive: average(active, (p) => p.b.active),
    stepOther: average(active, (p) => p.a.through - p.a.active),
    alternativeOther: average(active, (p) => p.b.through - p.b.active),
  };
}
function outcomes(pairs) {
  return {
    rooms: rooms(pairs),
    pairs: pairs.length,
    beats: difference(pairs, (p) => p.beats),
    completion: difference(pairs, (p) => Number(p.finish !== null)),
    deadlineCapped: difference(pairs, (p) => p.capped),
    stepQuicker: tally(pairs, ({ a, b }) => a.capped < b.capped),
    rivalQuicker: tally(pairs, ({ a, b }) => a.capped > b.capped),
    bothMiss: tally(pairs, ({ a, b }) => a.finish === null && b.finish === null),
    actual: tally(pairs, matches),
    withinTwoUnits: tally(pairs, close),
  };
}
function details(pairs) {
  return {
    ...outcomes(pairs),
    step: exposure(pairs.map((p) => p.a)),
    other: exposure(pairs.map((p) => p.b)),
    sameApproach: phases(pairs.filter(close)),
  };
}

export function stepStudy() {
  const pairs = [],
    natural = [],
    tested = [];
  function observe(profile, arms, log, checks, limit) {
    for (const r of arms.base) {
      const first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
      for (const [seat, p] of r.racers.entries())
        natural.push({
          profile,
          kit: kit(p),
          phrase: p.route[0]?.[3],
          first: p.finish === first,
          wpm: r.wpm[seat],
          finish: p.finish,
          launch: p.route[0]?.[0],
          secondX: p.route[1]?.[1],
          next: p.route[1]?.[0],
          chalk: p.route[1]?.[5] === "chalk",
        });
    }
    if (!arms.cross1) return;
    const plan = log.find((e) => e.type === "ascent-hypothesis");
    const words = Object.fromEntries(plan.kits.map((k) => [k.mechanic, k.word]));
    const success = checks.tests.h5;
    const verdict = log.find((e) => e.type === "ascent-verdict");
    const cross = [verdict.comparisons.cross1, verdict.comparisons.cross2];
    tested.push({
      profile,
      kit: plan.mechanic,
      success,
      exposed: cross.every((c) => c.uses >= 8),
      margin: cross.every((c) => 2 * c.numerator >= c.denominator),
    });
    if (!words.step) return;
    const cohort = plan.mechanic === "step" ? (success ? "retained" : "lost") : "differentLeader";
    for (const [n, r] of arms.cross1.entries()) {
      const t = arms.cross2[n];
      assert.deepEqual(
        [r.profile, r.hash, r.maker, r.wpm, r.policies],
        [t.profile, t.hash, t.maker, t.wpm, t.policies],
      );
      for (const [step, other] of [
        [r, t],
        [t, r],
      ]) {
        const i = step.assigned.indexOf("step");
        assert.ok(i >= 0 && other.assigned[i] !== "step");
        const a = data(step, i, words, limit),
          b = data(other, i, words, limit);
        assert.notEqual(a.assigned, b.assigned);
        // party.ts cpuTarget and the first directed ascent. This is a target,
        // not a recorded position. The launch trace samples the first tick only.
        const lane = (i + profile + r.room + ((profile >> 1) % 6)) % 6;
        const target = 2760 + 218 - 184 + 29 + lane * 62;
        const steering = ["fan", "lift", "flap", "vault"].includes(b.assigned);
        pairs.push({
          profile,
          n,
          seat: i,
          a,
          b,
          cohort,
          width: r.right - r.left,
          target,
          steering,
        });
      }
    }
  }
  function report() {
    const comparable = pairs.filter(close);
    const stable = comparable.filter((p) => p.a.extra === p.b.extra);
    const steering = stable.filter((p) => p.steering);
    const ballistic = stable.filter((p) => ["spring", "bounce", "thrust"].includes(p.b.first));
    const laneGroups = (sample) => groups(sample, (p) => p.target, phases);
    const baseSummary = (rows) => ({
      rooms: rooms(rows),
      users: rows.length,
      winners: tally(rows, (p) => p.first),
      finished: tally(rows, (p) => p.finish),
      wpm: average(rows, (p) => p.wpm),
      launch: average(
        rows.filter((p) => p.launch),
        (p) => p.launch,
      ),
      toChalk: average(
        rows.filter((p) => p.chalk),
        (p) => p.next - p.launch,
      ),
    });
    const trace = ({ profile, n, seat, target, steering, a, b }) => ({
      profile,
      block: Math.floor(n / 6),
      maker: n % 6,
      seat,
      target,
      steering,
      a,
      b,
    });
    const chalk = natural.filter((p) => p.chalk);
    return {
      natural: groups(natural, (p) => p.kit, baseSummary),
      stepWords: groups(
        natural.filter((p) => p.kit === "step"),
        (p) => p.phrase,
        baseSummary,
      ),
      secondLaunchChalk: {
        total: chalk.length,
        left: tally(chalk, (p) => Math.abs(2846 - p.secondX) <= 14),
        right: tally(chalk, (p) => Math.abs(3110 - p.secondX) <= 14),
      },
      selection: groups(
        tested,
        (t) => t.kit,
        (g) => ({
          selected: g.length,
          retained: tally(g, (t) => t.success),
          missedExposureOnly: tally(g, (t) => !t.exposed && t.margin),
          missedMarginOnly: tally(g, (t) => t.exposed && !t.margin),
          missedBoth: tally(g, (t) => !t.exposed && !t.margin),
        }),
      ),
      paired: details(pairs),
      byCohort: groups(pairs, (p) => p.cohort, details),
      byComparison: groups(pairs, (p) => p.b.assigned, details),
      bySpeed: groups(
        pairs,
        (p) => (p.a.wpm < 30 ? "below30" : p.a.wpm < 60 ? "30to60" : "60plus"),
        outcomes,
      ),
      byLayout: groups(pairs, (p) => p.profile % 6, outcomes),
      byCreekWidth: groups(pairs, (p) => p.width, outcomes),
      byOpening: groups(pairs, (p) => p.a.opening, outcomes),
      allPairedFinishes: phases(pairs.filter(matches)),
      sameOtherBuilds: phases(comparable.filter((p) => p.a.extra === p.b.extra)),
      simultaneous: phases(comparable.filter((p) => p.a.launch === p.b.launch)),
      sameOtherBuildsAndSimultaneous: phases(
        comparable.filter((p) => p.a.extra === p.b.extra && p.a.launch === p.b.launch),
      ),
      byPosition: groups(comparable, (p) => Math.floor((p.a.x - 3000) / 20) * 20 + 3000, phases),
      steeringTargets: laneGroups(steering),
      predictedTargetsWithoutSteering: laneGroups(ballistic),
      byTargetAndKit: groups(steering, (p) => p.b.first, laneGroups),
      byNearerPier: groups(steering, (p) => (p.target < 2978 ? "left" : "right"), phases),
      withinRoom: { steered: withinRoom(steering), unsteered: withinRoom(ballistic) },
      examples: [
        steering.find(
          (p) => p.a.launch === p.b.launch && p.target < 2978 && p.a.finish < p.b.finish,
        ),
        steering.find((p) => p.target > 2978 && p.a.finish > p.b.finish),
        ballistic.find((p) => p.a.launch === p.b.launch && p.a.finish < p.b.finish),
        pairs.find((p) => p.a.accepted && p.a.first !== "step"),
      ]
        .filter(Boolean)
        .map(trace),
    };
  }
  return { observe, report };
}
