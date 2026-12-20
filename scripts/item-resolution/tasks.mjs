import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
export const read = (file) => JSON.parse(readFileSync(file, "utf8"));
export const key = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 24);
export function save(file, data) {
  writeFileSync(`${file}.partial`, JSON.stringify(data));
  renameSync(`${file}.partial`, file);
}
export function validate(d) {
  if (
    !d.meta?.revision ||
    !Array.isArray(d.issues) ||
    !d.rows?.length ||
    d.rows.length !== d.totals?.items
  )
    throw Error("Invalid or incomplete QA report");
  const counts = {};
  for (const [id, r] of d.rows.entries()) {
    if (r.id !== id || !r.input) throw Error(`Missing case ${id}`);
  }
  for (const i of d.issues) {
    if (
      typeof i.type !== "string" ||
      i.detail === undefined ||
      (i.id !== undefined && !d.rows[i.id])
    )
      throw Error("Malformed issue");
    counts[i.type] = (counts[i.type] ?? 0) + 1;
  }
  for (const type of new Set([...Object.keys(counts), ...Object.keys(d.totals.issues)])) {
    if ((counts[type] ?? 0) !== d.totals.issues[type]) throw Error(`Inconsistent count: ${type}`);
  }
}
function topic(i) {
  switch (i.type) {
    case "candidate":
      return String(i.detail).split(/ compared with| on |\. | emits /)[0];
    case "failure":
      return i.detail.test ?? String(i.detail);
    default:
      return i.type;
  }
}
export function tickets(d) {
  validate(d);
  const ids = new Map();
  return d.issues.map((issue, index) => {
    const r = d.rows[issue.id],
      group = topic(issue);
    const identity = [
      issue.type,
      r?.kind,
      r?.word ?? issue.word,
      r?.kind === "adjective" ? undefined : r?.input,
      group,
      issue.detail?.removed,
      issue.detail?.input,
    ];
    const id = key(identity),
      n = ids.get(id) ?? 0;
    ids.set(id, n + 1);
    return {
      id: id + (n ? `-${n}` : ""),
      index,
      kind: ["failure", "alias"].includes(issue.type) ? "bug" : "task",
      group,
      owner: "item-resolution",
      subject: r?.input ?? issue.word,
      caseKey: r ? [r.kind, r.word] : issue.detail?.removed?.slice(0, 2),
      issue,
    };
  });
}
// A missing finding is not proof when its test was deleted or the row is unmeasured.
export function reconcile(d, prior = {}, judge = () => null) {
  const list = tickets(d);
  const history = new Map(Object.entries(prior));
  const stamp = d.meta.revision;
  const rows = new Map(d.rows.map((r) => [JSON.stringify([r.kind, r.word]), r]));
  const live = new Set();
  for (const t of list) {
    live.add(t.id);
    const r = d.rows[t.issue.id],
      old = history.get(t.id);
    const evidence = judge(t, r, d);
    const status = evidence ? "verified" : "open";
    const record = {
      ...t,
      first: old?.first ?? stamp,
      original: old?.original ?? t.issue,
      revision: stamp,
      status,
      evidence,
    };
    history.set(t.id, record);
  }
  for (const [id, t] of history) {
    if (live.has(id)) continue;
    const identity = t.caseKey ?? t.issue.detail?.removed?.slice(0, 2);
    const r =
      identity?.[0] === "sense"
        ? d.rows.find(
            (row) =>
              row.kind === "sense" &&
              row.word === identity[1] &&
              row.input === (t.subject ?? t.issue.detail?.removed?.[2]),
          )
        : rows.get(JSON.stringify(identity));
    const complete =
      r?.simulation?.tick >= 12 && r.recognition?.idle && r.logic?.checks && r.views?.idle?.area;
    const type = t.issue.type;
    const combo =
      t.issue.detail?.input &&
      d.combinations?.find(
        (x) =>
          x.test === t.issue.detail.test &&
          x.word === t.issue.detail.word &&
          key(x.input) === key(t.issue.detail.input),
      );
    const gone =
      t.issue.detail?.input && t.issue.detail?.test
        ? combo?.ok
        : complete && !r.simulation.failures.length && r.logic.checks.every((c) => c.ok);
    const visual = ["lookalike", "recognition"].includes(type);
    const decision = visual && gone ? judge(t, r, d) : null;
    if (gone && (!visual || decision)) {
      history.set(id, {
        ...t,
        status: "verified",
        revision: stamp,
        evidence: decision || {
          reason: "No longer reproduced in full retest",
          input: r?.input ?? combo?.input,
          tick: r?.simulation.tick,
          caseId: r?.id,
        },
      });
    } else history.set(id, { ...t, status: "open", revision: stamp, evidence: null });
  }
  return Object.fromEntries(history);
}
export function writeQueue(root, d, prior, judge) {
  mkdirSync(root, { recursive: true });
  const records = reconcile(d, prior, judge);
  const all = Object.values(records),
    open = all.filter((t) => t.status === "open");
  const groups = new Map();
  for (const t of open) {
    if (!groups.has(t.group)) groups.set(t.group, []);
    groups.get(t.group).push(t.id);
  }
  const summary = {
    revision: d.meta.revision,
    digest: d.meta.digest,
    raw: d.issues.length,
    total: all.length,
    verified: all.length - open.length,
    open: open.length,
    groups: Object.fromEntries([...groups].map(([k, v]) => [k, v.length])),
  };
  save(`${root}/tickets.json`, records);
  save(`${root}/queue.json`, { summary, groups: Object.fromEntries(groups), open });
  save(`${root}/status.json`, summary);
  return summary;
}
