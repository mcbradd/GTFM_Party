import assert from "node:assert/strict";
export function summary(seat) {
  const { hash, finish, totals, history, preOverride, compared } = qa.result();
  const trace = qa.trace.map((a) => a[seat]);
  const rows = trace.flatMap((s, t) => {
    const p = trace[t - 1];
    const edge = p && s[13] !== p[13];
    if (
      !t ||
      edge ||
      s[5] !== p[5] ||
      s[10] !== p[10] ||
      s[7].length !== p[7].length ||
      s[16].length !== p[16].length
    )
      return [[t, s[13], s[3], s[4], s[5], s[10], s[7], s[16], s[21]]];
    return [];
  });
  const first = trace.findIndex((s) => !!s[10]);
  const hand = trace.findIndex((s) => s[27].bags.some((b) => b[6]));
  const contact = hand < 0 ? null : [hand, trace[hand][27].bags, trace[hand][5], trace[hand][7]];
  const launches = trace.flatMap((s, t) =>
    s[10] && !trace[t - 1]?.[10] ? [[t, s[10], s[3], s[4], s[5], s[21]]] : [],
  );
  const physical = history[seat].inputs;
  const goals = history[seat].goals;
  return {
    hash,
    finish,
    totals,
    preOverride,
    compared,
    contact,
    launches,
    first,
    physical,
    rows,
    goals,
    used: trace.at(-1)[7],
    built: trace.at(-1)[16],
    final: trace.at(-1).slice(0, 10),
    replies: qa.replies,
    draws: qa.draws,
  };
}
export function validate(r) {
  const pts = r.finish.map(
    (t, i) =>
      (t === null ? 0 : r.finish.filter((s) => s === null || s > t).length) +
      (i ? 0 : t === null ? -5 : 1),
  );
  assert.deepEqual(pts, r.totals);
  if (r.compared) assert.deepEqual(r.preOverride, r.finish);
  for (const [, name, , , d] of r.launches)
    if (name === "climbing chalk") assert(r.contact && d >= 0);
}
