import { readFileSync, writeFileSync } from "node:fs";
import frequency from "../english-frequency.json" with { type: "json" };

// Run against the unmodified pre-art report. Keep the cohort fixed across edits.
const baseline = JSON.parse(readFileSync(process.argv[2], "utf8"));
const count = Math.ceil(baseline.rows.length / 10);
const usage = (r) => frequency[r.kind === "adjective" ? "ADJ" : "NOUN"][r.word] ?? 0;
function weakness(r) {
  const v = r.visual,
    a = r.recognition.idle;
  // Penalize a misleading match, low retrieval rank, reliance on text and reuse.
  return (
    (r.status.includes("recognition") ? 1 : 0) +
    Number(v.labelDependent) * 0.2 +
    Math.log1p(v.identicalOtherNouns) / 30 +
    a.rank / baseline.rows.length -
    3 * a.margin
  );
}
function select(score) {
  return [...baseline.rows]
    .sort((a, b) => score(b) - score(a) || a.input.localeCompare(b.input, "en"))
    .slice(0, count)
    .map((r) => r.input);
}
const frequent = select(usage),
  weak = select(weakness);
const targets = new Set([...frequent, ...weak]);
console.log(count, targets.size, frequent.slice(0, 40), weak.slice(0, 30));
if (targets.size !== baseline.rows.filter((r) => targets.has(r.input)).length)
  throw Error("ambiguous input");
writeFileSync(
  "report/cohorts.json",
  JSON.stringify({ revision: baseline.meta.revision, frequent, weak }, null, 2),
);
