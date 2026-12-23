import { checkDestination, previewTransfer, type Transfer } from "./transfer";

export type ImportChoice = "keep" | "replace" | "both";
export type Change = { key: string; before: string | null; after: string };
export type ImportPlan = {
  changes: Change[];
  conflicts: {
    key: string;
    target: string;
    before: string;
    after: string;
    options: ImportChoice[];
  }[];
  errors: string[];
};

type Reader = Pick<Storage, "getItem">;
type Snapshot = { source: string; originals: Map<string, string | null> };
const previews = new WeakMap<Transfer, Snapshot>();
const reviews = new WeakMap<ImportPlan, { file: Transfer; snapshot: Snapshot; reviewed: string }>();
const shared = "gtfm.course-studio.1.";
const original = "chibinauts.press.1.";
const pins = `${shared}pinned`;
const changed = "Saved data changed. Open a fresh preview before importing.";

function read(storage: Reader | undefined, key: string) {
  try {
    return (storage ?? localStorage).getItem(key);
  } catch {
    throw Error("Saved data is unavailable in this browser.");
  }
}
function unchanged(file: Transfer, snapshot: Snapshot, storage?: Reader) {
  if (JSON.stringify(file) !== snapshot.source) throw Error(changed);
  for (const [key, before] of snapshot.originals) {
    if (read(storage, key) !== before) throw Error(changed);
  }
}

// Commit only a reviewed, unmodified plan. Recheck the entire consulted set,
// including unchanged slots used for duplicate detection and capacity.
export function reviewedChanges(plan: ImportPlan, storage: Reader): Change[] {
  const proof = reviews.get(plan);
  if (!proof || proof.reviewed !== JSON.stringify(plan) || plan.errors.length)
    throw Error("Resolve all conflicts and review the changes before importing.");
  unchanged(proof.file, proof.snapshot, storage);
  return plan.changes.map((change) => ({ ...change }));
}

function canonical(raw: string) {
  return JSON.stringify(JSON.parse(raw), (_, value) =>
    !value || typeof value !== "object" || Array.isArray(value)
      ? value
      : Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))),
  );
}

function slots(legacy: boolean) {
  return Array.from({ length: 12 }, (_, i) => `${legacy ? original : shared}slot${i}`);
}

function empty(raw: string | null) {
  return raw === null || raw.trim() === "null";
}

/** Use the same parsed transfer while editing choices. Never rebase a decision
 * onto newer data. Opening a fresh transfer starts a fresh review. */
export function planImport(
  file: Transfer,
  choices: Record<string, ImportChoice> = {},
  storage?: Reader,
): ImportPlan {
  const existing = previews.get(file);
  if (existing) unchanged(file, existing, storage);
  const source = existing?.source ?? JSON.stringify(file);
  const { records } = previewTransfer(source);
  const originals = existing?.originals ?? new Map<string, string | null>();
  const plan: ImportPlan = { changes: [], conflicts: [], errors: [] };
  const staged = new Map<string, string>();
  const extras: { raw: string; group: string[] }[] = [];
  function current(key: string) {
    if (!originals.has(key)) {
      const value = read(storage, key);
      checkDestination(key, value);
      originals.set(key, value);
    }
    return staged.get(key) ?? originals.get(key) ?? null;
  }
  function includesScene(group: string[], raw: string) {
    const stamp = canonical(raw);
    // Snapshot every slot even if a duplicate is found early. Later choices
    // can free or consume any of the remaining slots.
    return group.map(current).some((other) => other !== null && canonical(other) === stamp);
  }
  function choice(key: string, target: string, before: string, after: string, both: boolean) {
    const options: ImportChoice[] = both ? ["keep", "replace", "both"] : ["keep", "replace"];
    plan.conflicts.push({ key, target, before, after, options });
    const decision = choices[key];
    if (options.includes(decision)) return decision;
    plan.errors.push(`Choose how to handle ${key}.`);
    return "keep";
  }
  // Allocate slots requested by number before assigning overflow from "both".
  for (const { key, kind, raw } of records) {
    const scene = kind === "scene" || kind === "legacyScene";
    const pinList = kind === "pins" || kind === "legacyPins";
    const target = pinList ? pins : key.replace(/^chibinauts\.studio\.2\./, shared);
    const before = current(target);
    const group = scene ? slots(kind === "legacyScene") : [];
    if (scene && includesScene(group, raw)) {
      // A later replacement might remove the only matching copy elsewhere.
      if (before === null || canonical(before) !== canonical(raw)) extras.push({ raw, group });
      continue;
    }
    if (before === null || empty(before) || (pinList && !JSON.parse(before).length)) {
      staged.set(target, raw);
      continue;
    }
    if (canonical(before) === canonical(raw)) continue;
    if (kind === "proof" || pinList) {
      const prior = JSON.parse(before);
      const merged = [...new Set([...prior, ...JSON.parse(raw)])];
      if (merged.length === prior.length) continue;
      if (kind === "proof") {
        staged.set(target, JSON.stringify(merged.sort((a, b) => a - b)));
        continue;
      }
      const decision = choice(key, target, before, raw, true);
      if (decision === "both" && merged.length > 24)
        plan.errors.push("Only 24 pinned phrases fit. Choose which list to keep.");
      else if (decision !== "keep")
        staged.set(target, decision === "both" ? JSON.stringify(merged) : raw);
      continue;
    }
    const decision = choice(key, target, before, raw, scene);
    if (decision === "replace") staged.set(target, raw);
    if (decision === "both") extras.push({ raw, group });
  }
  for (const { raw, group } of extras) {
    if (includesScene(group, raw)) continue;
    const free = group.find((key) => empty(current(key)));
    if (free) staged.set(free, raw);
    else plan.errors.push("All 12 scene slots are full. Choose which scene to keep.");
  }
  for (const [key, after] of staged) {
    const before = originals.get(key) ?? null;
    checkDestination(key, after);
    if (before === null || canonical(before) !== canonical(after))
      plan.changes.push({ key, before, after });
  }
  const snapshot = { source, originals };
  previews.set(file, snapshot);
  reviews.set(plan, { file, snapshot, reviewed: JSON.stringify(plan) });
  return plan;
}
