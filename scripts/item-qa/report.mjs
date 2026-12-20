import { readFileSync, writeFileSync } from "node:fs";
export function publish(root, { catalog, sim, logic, combo, vision, index, issues, meta }) {
  const { rows, forms, render, excluded, senses } = catalog;
  const { results, ...model } = vision;
  const { all, gaps, ...coverage } = logic;
  const counts = Object.fromEntries(
    ["failure", "gap", "candidate", "recognition", "alias", "lookalike", "change"].map((k) => [
      k,
      issues.filter((x) => x.type === k).length,
    ]),
  );
  const totals = {
    items: rows.length,
    maker: rows.filter((r) => r.name && !r.library).length,
    personal: sim.filter((s) => s?.personal).length,
    raw: rows.filter((r) => r.library).length,
    unresolved: rows.filter((r) => !r.name).length,
    spellings: forms.length,
    aliasDifferences: forms.filter((f) => f.key !== f.expected).length,
    senses: senses.length,
    images: render.images,
    scored: Object.keys(results).length,
    simulated: sim.filter(Boolean).length,
    pickups: sim.filter((s) => s?.pickup).length,
    checks: all.reduce((n, a) => n + (a?.checks.length ?? 0), 0),
    combinations: combo.cases.length,
    scoreCases: combo.scored,
    peerGaps: gaps.length,
    issues: counts,
  };
  const summary = {
    meta,
    totals,
    model,
    browser: render.browser,
    coverage,
    excludedCount: excluded.length,
  };
  const refs = new Map();
  issues.forEach((i, k) => {
    if (!refs.has(i.id)) refs.set(i.id, []);
    refs.get(i.id).push(k);
  });
  const data = rows.map((r) => {
    const { frames, ...row } = r;
    const views = {};
    for (const [state, f] of Object.entries(frames ?? {})) {
      if (!f.key) continue;
      const { mask, ...metrics } = f;
      views[state] = metrics;
    }
    const checks = all[r.id];
    return {
      ...row,
      views,
      simulation: sim[r.id],
      recognition: results[r.id],
      logic: checks,
      issues: refs.get(r.id) ?? [],
    };
  });
  const report = {
    ...summary,
    issues,
    gaps,
    senses,
    combinations: combo.cases,
    views: render.views,
    index,
    rows: data,
  };
  const serialized = JSON.stringify(report);
  writeFileSync(root + "/report.json", serialized);
  // Load local data without a web server or fetch permissions on file URLs.
  writeFileSync(root + "/data.js", "window.audit = JSON.parse(" + JSON.stringify(serialized) + ")");
  writeFileSync(root + "/index.html", readFileSync(new URL("./report.html", import.meta.url)));
  writeFileSync(root + "/summary.json", JSON.stringify(summary, null, 2));
  writeFileSync(root + "/issues.json", JSON.stringify(issues, null, 2));
  console.log(JSON.stringify(totals), meta.seconds + "s");
}
