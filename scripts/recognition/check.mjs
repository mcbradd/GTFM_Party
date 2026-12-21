import assert from "node:assert/strict";
import { key, tickets } from "../item-resolution/tasks.mjs";
import { reviewer } from "../item-resolution/review.mjs";

export function snapshot(d, forms, designs) {
  const all = tickets(d),
    check = reviewer(d, designs);
  const rows = d.rows.map((r) => {
    const {
      id,
      kind,
      input,
      word,
      useKey,
      name,
      noun,
      family,
      views,
      logic,
      simulation: s,
      recognition,
      source,
    } = r;
    assert(
      s?.tick >= 12 &&
        s.final?.length === 6 &&
        s.failures.length === 0 &&
        logic.checks.every((c) => c.ok),
      "Incomplete simulation or contract " + input,
    );
    for (const v of ["idle", "later", "shown", "identity"])
      assert(
        views[v]?.area > 0 && /^[a-f0-9]{24}$/.test(views[v].key),
        "Invalid capture " + input,
      );
    assert(Number.isFinite(recognition.idle.rank));
    const swap = recognition.idle.swap;
    if (swap) assert(swap.label && Number.isFinite(swap.margin));
    return {
      id,
      kind,
      input,
      word,
      useKey,
      name,
      noun,
      family,
      views,
      logic,
      simulation: s,
      recognition,
      source,
      library: r.library,
      role: views.identity.role,
      invariant: key([
        id,
        kind,
        input,
        name,
        word,
        noun,
        family,
        useKey,
        r.library,
        r.host,
        r.mods,
        r.material,
        r.personal,
        r.card,
        logic,
        s,
        views.identity,
      ]),
    };
  });
  const { totals: t, model: m, meta } = d;
  assert(
    meta.digest &&
      meta.reuse === false &&
      Object.keys(meta.controls).length &&
      Object.values(meta.controls).every(Boolean),
    "Incomplete or cached run",
  );
  assert(
    !t.unresolved &&
      !t.aliasDifferences &&
      !t.issues.failure &&
      !t.issues.gap &&
      t.scored === rows.length &&
      t.simulated === rows.length &&
      t.checks > 0 &&
      t.combinations > 0 &&
      t.scoreCases > 0 &&
      t.combinations === d.combinations.length &&
      d.combinations.every((x) => x.ok),
    "Incomplete QA",
  );
  const threshold = m.controls.threshold;
  assert(Number.isFinite(threshold) && m.model && m.revision);
  const warnings = all
    .filter((x) => x.issue.type === "recognition")
    .map((ticket) => {
      const r = d.rows[ticket.issue.id];
      assert.deepEqual(ticket.issue.detail, r.recognition.idle.swap);
      return { id: ticket.id, index: r.id, review: check(ticket, r) };
    });
  assert.deepEqual(
    warnings.map((x) => x.index).sort((a, b) => a - b),
    rows
      .filter((r) => r.recognition.idle.swap?.margin < threshold)
      .map((r) => r.id),
    "Missing raw alerts",
  );
  const contract = key([
    meta.revision,
    m.model,
    m.revision,
    m.labels,
    forms,
    t.spellings,
    t.scoreCases,
    t.checks,
    d.combinations,
    rows.map((r) => r.invariant),
  ]);
  const issues = all
    .filter(
      (t) => !["change", "recognition", "lookalike"].includes(t.issue.type),
    )
    .map((t) => [t.id, t.issue]);
  const signature = key([
    contract,
    meta.digest,
    m.controls,
    warnings,
    issues,
    rows.map((r) => [r.views, r.recognition]),
  ]);
  return {
    rows,
    threshold,
    warnings,
    contract,
    issues: key(issues),
    signature,
  };
}
export function designTable(source) {
  const boundary = source.indexOf("if (!k) return false;");
  assert(boundary > 0, "Missing design lookup");
  const prefix = source.slice(0, boundary),
    table = new Map();
  for (const [, kind, list] of prefix
    .slice(0, prefix.indexOf("const kinds"))
    .matchAll(/^  (\w+): "([^"]+)",/gm))
    for (const word of list.split("|")) table.set(word, kind);
  for (const w of ["strawberry shake", "lemon lime soda"])
    table.set(w, "drink");
  assert(table.size > 2, "Missing design aliases");
  return { prefix, table };
}
export function group(rows, target, table) {
  const design = (r) => table.get(r.word.replaceAll("-", " "));
  return new Set(
    rows
      .filter(
        (r) =>
          r.id === target.id ||
          (design(target) && design(r) === design(target)) ||
          (r.noun === target.noun &&
            r.useKey === target.useKey &&
            r.views.idle.key === target.views.idle.key),
      )
      .map((r) => r.id),
  );
}
export function scope(files, before, after) {
  assert(
    files.length &&
      files.every((x) =>
        /^src\/games\/edition\/(draw|recognitionArt|illustrations\/[\w-]+)\.ts$/.test(
          x,
        ),
      ),
    "Missing or out-of-scope edits",
  );
  assert.equal(key(before.prefix), key(after.prefix), "Alias lookup changed");
}
export function compare(base, next, id, allowed) {
  assert.equal(
    base.contract,
    next.contract,
    "Gameplay, mapping, identity or model changed",
  );
  assert.equal(base.issues, next.issues, "Other findings changed");
  const original = base.rows[id].recognition.idle.swap;
  assert(original && original.margin < base.threshold, "No baseline warning");
  const changed = [],
    recalibrated = [];
  const groups = Object.groupBy(next.rows, (r) => r.views.idle.key);
  for (const a of base.rows) {
    const b = next.rows[a.id],
      x = a.recognition.idle.swap,
      y = b.recognition.idle.swap;
    if (x) assert(y, "Missing swap " + a.input);
    if (y && y.margin < base.threshold)
      assert(
        x && x.margin < base.threshold && y.margin >= x.margin,
        "Frozen regression " + a.input,
      );
    if (y && y.margin < next.threshold && !(x?.margin < base.threshold)) {
      assert.equal(a.views.idle.key, b.views.idle.key, "New alert " + a.input);
      assert.deepEqual(x, y, "New comparison alert " + a.input);
      recalibrated.push(a.input);
    }
    if (key(a.views) === key(b.views)) continue;
    assert(
      allowed.has(a.id) && a.input !== original.label,
      "Unrelated rendering " + a.input,
    );
    changed.push(a.id);
    for (const view of ["idle", "later", "shown"]) {
      assert(
        b.views[view].edge <= a.views[view].edge,
        "New clipping " + a.input,
      );
      assert.deepEqual(
        b.views[view].labels,
        a.views[view].labels,
        "Label changed",
      );
    }
    if (a.views.idle.key !== a.views.later.key)
      assert.notEqual(b.views.idle.key, b.views.later.key, "Lost motion");
    for (const peer of groups[b.views.idle.key])
      if (peer.useKey !== a.useKey)
        assert.equal(
          base.rows[peer.id].views.idle.key,
          a.views.idle.key,
          "New collision",
        );
    if (x)
      assert(
        y.label === x.label && y.margin >= x.margin,
        "Alias regression " + a.input,
      );
  }
  for (const w of base.warnings)
    if (w.review && next.warnings.some((z) => z.index === w.index && !z.review))
      throw Error("Lost reviewed exception");
  const target = next.rows[id],
    swap = target.recognition.idle.swap;
  assert.notEqual(
    target.views.idle.key,
    base.rows[id].views.idle.key,
    "Unchanged target",
  );
  assert(
    swap?.label === original.label &&
      swap.margin > original.margin &&
      swap.margin >= base.threshold &&
      swap.margin >= next.threshold,
    "Target still confused or rival changed",
  );
  return {
    changed,
    recalibrated,
    original,
    swap,
    overallRank: [
      base.rows[id].recognition.idle.rank,
      target.recognition.idle.rank,
    ],
  };
}
export function decision(phase, answer, hash) {
  assert.equal(answer.hash, hash, "Stale judgment");
  assert.equal(answer.certain, true, "Uncertain judgment");
  const fields =
    phase === "blind"
      ? ["object", "action", "contact", "availability"]
      : ["shape", "contrast", "motion", "ownership", "rival"];
  for (const k of fields)
    assert(
      typeof answer[k] === "string" && answer[k].trim().length > 2,
      "Missing " + k,
    );
  if (phase === "compare")
    for (const k of [
      "predictionCorrect",
      "clearer",
      "statesPreserved",
      "noTricks",
    ])
      assert.equal(answer[k], true, k);
}
