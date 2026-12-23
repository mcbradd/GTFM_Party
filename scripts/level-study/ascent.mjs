import assert from "node:assert/strict";

export const ascentArms = {
  quick: { chalkKeys: 3 },
  slow: { chalkKeys: 18 },
  early: { bag: 738 },
  foot: { bag: 3080 },
  cross1: { shift: 0 },
  cross2: { shift: 3 },
};
const first = (p) => p.route[0]?.[5];
const beats = (row, p) =>
  p.finish === null ? 0 : row.racers.filter((r) => p.finish < (r.finish ?? Infinity)).length;
const kitWords = {
  bounce: "equip ball",
  step: "equip steps",
  vault: "equip pole",
  flap: "equip wing",
  fan: "equip fan",
  spring: "equip spring",
  thrust: "equip jet",
  lift: "equip balloon",
  line: "grappling gun",
};

export function ascentStats(rows) {
  const counts = {};
  let slower = 0,
    slowFinishes = 0,
    chalkContacts = 0,
    makers = 0;
  for (const row of rows) {
    const best = Math.min(...row.racers.map((r) => r.finish ?? Infinity));
    const winners = new Set();
    for (const [i, p] of row.racers.entries()) {
      const name = first(p) ?? "none";
      counts[name] ??= { uses: 0, beats: 0, wins: 0, winningSeats: [] };
      const record = counts[name];
      record.uses++;
      record.beats += beats(row, p);
      if (p.finish === best) {
        winners.add(name);
        if (!record.winningSeats.includes(i)) record.winningSeats.push(i);
      }
      if (p.chalkTick) chalkContacts++;
      if (row.wpm[i] < 30) {
        slower++;
        if (p.finish) slowFinishes++;
      }
      if (i === row.maker && p.finish) makers++;
    }
    for (const name of winners) counts[name].wins++;
  }
  return { counts, slower, slowFinishes, chalkContacts, makers };
}

export function ascentLeader({ counts }) {
  return Object.keys(counts)
    .filter(
      (name) =>
        Object.hasOwn(kitWords, name) &&
        counts[name].wins >= 7 &&
        counts[name].beats * 2 >= 7 * counts[name].uses,
    )
    .sort(
      (a, b) =>
        counts[b].wins - counts[a].wins ||
        counts[b].beats / counts[b].uses - counts[a].beats / counts[a].uses ||
        a.localeCompare(b),
    )[0];
}

export function ascentPlan(mechanic, base) {
  const choices = [mechanic, ...Object.keys(kitWords).filter((k) => k !== mechanic)];
  // Prefer other observed approaches when choosing the controlled opposition.
  const kits = [...choices.filter((k) => base.counts[k]), ...choices.filter((k) => !base.counts[k])]
    .slice(0, 6)
    .map((mechanic) => ({ mechanic, word: kitWords[mechanic] }));
  return {
    mechanic,
    kits,
    tests: Object.keys(ascentArms),
    h3: "The shared chalk wait compresses the two earliest arrivals. From 3 to 18 chalk characters, their mean wait must rise and mean absolute first-ascent gap must fall at least 30 ticks. Compare the same pair in each arm, fixed at baseline. Require at least eight complete pairs.",
    h4: `This convergence helps ${mechanic}. H3 must hold. Its original users gain at least half a strict beat relative to rivals in the 18 vs 3 character arm and lose at least half against the preplaced foot pickup. All other baseline seats stay in the rival group.`,
    h5: `The ${mechanic} lead survives reassignment controlling for speed. In both balanced kit rotations it must gain at least 0.5 strict beats relative to rivals on assignment and at least 8 of 12 must actually launch with that mechanic.`,
    h6: "Preplacing the maker bag at the mill improves finishes compared to early placement on the far bank, with more chalk contacts and no loss of maker finishes. Count under-30-WPM finishers in each arm separately.",
  };
}

export function ascentVerdict(rows, stats, { mechanic }) {
  const baseline = rows.base;
  const pairs = baseline.map((r) =>
    r.racers
      .map((p, i) => ({ at: p.millTick, policy: r.policies[i], i }))
      .filter((x) => x.at)
      .sort((a, b) => a.at - b.at || a.policy - b.policy)
      .slice(0, 2)
      .map((x) => x.i),
  );
  const timing = { pairs: 0, waitChange: 0, gapChange: 0, finishPairs: 0, finishGapChange: 0 };
  const gap = (a, b) => Math.abs(a - b);
  for (const [index, pair] of pairs.entries()) {
    const [a, b] = pair;
    if (pair.length !== 2) continue;
    const q = rows.quick[index].racers,
      s = rows.slow[index].racers;
    if (![q[a], q[b], s[a], s[b]].every((p) => p.millTick && p.chalkTick && first(p))) continue;
    const wait = (p) => Math.max(0, p.chalkTick - p.millTick);
    timing.pairs++;
    timing.waitChange += wait(s[a]) + wait(s[b]) - wait(q[a]) - wait(q[b]);
    timing.gapChange +=
      gap(s[a].route[0][0], s[b].route[0][0]) - gap(q[a].route[0][0], q[b].route[0][0]);
    if ([q[a], q[b], s[a], s[b]].every((p) => p.finish)) {
      timing.finishPairs++;
      timing.finishGapChange += gap(s[a].finish, s[b].finish) - gap(q[a].finish, q[b].finish);
    }
  }
  const h3 = timing.pairs >= 8 && timing.waitChange > 0 && timing.gapChange <= -30 * timing.pairs;
  function contrast(arm, assigned = false) {
    let uses = 0,
      n = 0,
      total = 0,
      all = 0;
    const seats = Array(6).fill(0),
      openings = Array(6).fill(0);
    let makers = 0;
    for (const [i, r] of rows[arm].entries()) {
      for (const [j, p] of r.racers.entries()) {
        const b = beats(r, p);
        all += b;
        if ((assigned ? r.assigned[j] : first(baseline[i].racers[j])) !== mechanic) continue;
        n++;
        total += b;
        if (first(p) === mechanic) uses++;
        seats[j]++;
        openings[r.policies[j]]++;
        if (j === r.maker) makers++;
      }
    }
    if (assigned) {
      assert.equal(makers, 2);
      assert.deepEqual(seats, [2, 2, 2, 2, 2, 2]);
      assert.deepEqual(openings, [2, 2, 2, 2, 2, 2]);
    }
    assert.ok(n > 0 && n < 72);
    const numerator = 72 * total - all * n,
      denominator = n * (72 - n);
    return { n, uses, total, all, numerator, denominator, margin: numerator / denominator };
  }
  const comparisons = Object.fromEntries(
    ["base", "quick", "slow", "foot", "early", "cross1", "cross2"].map((arm) => [
      arm,
      contrast(arm, arm.startsWith("cross")),
    ]),
  );
  const { quick, slow, base, foot, cross1, cross2 } = comparisons;
  const h4 =
    h3 &&
    2 * (slow.numerator - quick.numerator) >= base.denominator &&
    2 * (base.numerator - foot.numerator) >= base.denominator;
  const h5 = [cross1, cross2].every((c) => c.uses >= 8 && 2 * c.numerator >= c.denominator);
  const count = (arm) => rows[arm].flatMap((r) => r.racers).filter((p) => p.finish).length;
  const h6 =
    count("foot") > count("early") &&
    stats.foot.chalkContacts > stats.early.chalkContacts &&
    stats.foot.makers >= stats.early.makers;
  const gapChange = timing.pairs ? (timing.gapChange / timing.pairs).toFixed(1) : "unmeasured";
  return {
    mechanic,
    h3,
    h4,
    h5,
    h6,
    timing,
    comparisons,
    note: `Across ${timing.pairs} paired races the mean first-ascent gap changed by ${gapChange} ticks. ${mechanic} gained ${(slow.margin - quick.margin).toFixed(2)} beats relative to rivals with the longer wait. Its reassigned margins were ${cross1.margin.toFixed(2)} and ${cross2.margin.toFixed(2)}. Mill and early bags led to ${count("foot")} and ${count("early")} finishes, compared with ${count("base")} at baseline. Under 30 WPM, finishes were ${stats.foot.slowFinishes}, ${stats.early.slowFinishes} and ${stats.base.slowFinishes} of ${stats.base.slower}.`,
  };
}
