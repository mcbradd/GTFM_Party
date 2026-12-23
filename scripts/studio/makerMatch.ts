import assert from "node:assert/strict";

// The browser proof must not import the game's scores, receipts or replay.
type Build = { product: string; sha: string; upstream?: string };
export function buildPair(main: Build, peer?: Build) {
  function source(build: Build) {
    assert.match(build.sha, /^[0-9a-f]{40}$/);
    if (build.product === "Chibinauts") {
      assert(build.upstream && /^[0-9a-f]{40}$/.test(build.upstream));
      return build.upstream;
    }
    assert.equal(build.product, "GTFM_Party");
    assert.equal(build.upstream, undefined);
    return build.sha;
  }
  const sha = source(main);
  if (peer) {
    assert.notEqual(main.product, peer.product);
    assert.equal(source(peer), sha, "Different game revisions");
  }
  return sha;
}

type Scoreboard = {
  verdict: string;
  title: string;
  leaders?: string;
  rows: { seat: string; tick?: string; place: string; detail: string; sum: string }[];
};
const seats = [0, 1, 2, 3, 4, 5];
function compare(screens: Scoreboard[], title: string) {
  assert.equal(screens.length, 6);
  for (const s of screens) {
    assert.equal(s.verdict, "Agreed");
    assert.equal(s.title, title);
    assert.equal(s.rows.length, 6);
    assert.deepEqual(s, screens[0], "Browser results disagree");
  }
  return screens[0];
}
const label = (s: number) => `P${s + 1}`;
const total = (n: number) => String(n).replace("-", "−");
const signed = (n: number) => (n < 0 ? total(n) : `+${n}`);

export function scoreTurn(maker: number, prior: number[], screens: Scoreboard[]) {
  assert(seats.includes(maker) && prior.length === 6 && prior.every(Number.isInteger));
  const { rows } = compare(screens, `Turn ${maker + 1} · ${label(maker)} made Pin Ferry`);
  const ticks = rows.map(({ seat, tick, place }, s) => {
    assert.equal(seat, String(s));
    if (tick === "miss") {
      assert.equal(place, "Missed");
      return null;
    }
    assert(tick && /^(0|[1-9]\d{0,3})$/.test(tick) && Number(tick) < 2400, "Invalid crossing tick");
    const t = Number(tick);
    assert.equal(place, `${((t + 1) / 60).toFixed(2)}s`);
    return t;
  });
  // In each of the 15 pairings only the earlier finisher scores.
  const wins = seats.map(() => 0);
  for (const a of seats)
    for (const b of seats) {
      if (a >= b) continue;
      const x = ticks[a] ?? Infinity,
        y = ticks[b] ?? Infinity;
      if (x !== y) wins[x < y ? a : b]++;
    }
  const bonus = ticks[maker] === null ? -5 : 1;
  const points = wins.map((w, i) => w + (i === maker ? bonus : 0));
  const totals = prior.map((n, i) => n + points[i]);
  for (const i of seats) {
    const makerText = i === maker ? ` · Maker ${signed(bonus)}` : "";
    assert.equal(rows[i].detail, `Beat ${wins[i]}${makerText}`);
    assert.equal(rows[i].sum, `${total(prior[i])} ${signed(points[i])} = ${total(totals[i])}`);
  }
  const times = ticks.filter((t) => t !== null);
  return {
    ticks,
    points,
    totals,
    first: times.length ? Math.min(...times) : null,
    last: times.length ? Math.max(...times) : null,
  };
}

export function standings(rounds: number[][], screens: Scoreboard[]) {
  assert(rounds.length === 6 && rounds.every((r) => r.length === 6 && r.every(Number.isInteger)));
  const { rows, leaders } = compare(screens, "Final standings");
  const totals = seats.map((i) => rounds.reduce((n, r) => n + r[i], 0));
  const order = [...seats].sort((a, b) => totals[b] - totals[a]);
  const winners = order.filter((i) => totals[i] === totals[order[0]]);
  assert.equal(
    leaders,
    `${winners.map(label).join(", ")} ${winners.length === 1 ? "wins" : "share first"}`,
  );
  for (const [rank, row] of rows.entries()) {
    const i = order[rank];
    assert.equal(row.seat, String(i));
    assert.equal(row.place, `#${1 + order.findIndex((s) => totals[s] === totals[i])}`);
    assert.equal(row.detail, rounds.map((r) => signed(r[i])).join(" "));
    assert.equal(row.sum, `${total(totals[i])} pts`);
  }
  return totals;
}
