import { createHash } from "node:crypto";
import { isProxy } from "node:util/types";

// This checks a synthetic plan. Actual acceptance and reviewer identity belong to
// independent, signed dispatch records. A digest here is only an integrity check.
type Obligation = readonly [key: string, lines: string, actor: string];
type Scope = {
  order: string;
  source: string;
  requirements: string;
  contrasts: string;
  obligations: readonly Obligation[];
};

const a2 = "c06839a62facc1a1d70051dd65337678e99915da9ee4c339679aaa723557aebd";
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

// Accept ordinary JSON data only. Do not let a getter, non-enumerable attachment,
// extra array member or serializer hide evidence from the review digest.
function hasData(object: object, key: string): boolean {
  const d = Object.getOwnPropertyDescriptor(object, key);
  return !!d && d.enumerable === true && "value" in d;
}

function record(value: unknown, fields: string[]): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !isProxy(value) &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Reflect.ownKeys(value).length === fields.length &&
    fields.every((k) => hasData(value, k))
  );
}

function dense(value: unknown, size: number): value is unknown[] {
  if (
    isProxy(value) ||
    !Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Array.prototype ||
    value.length !== size ||
    Reflect.ownKeys(value).length !== size + 1
  )
    return false;
  for (let i = 0; i < size; i++) if (!hasData(value, String(i))) return false;
  return true;
}

function plainManifest(value: unknown, seen = new Set<object>()): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value) && !Object.is(value, -0);
  if (typeof value !== "object" || isProxy(value) || seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    return dense(value, value.length) && value.every((x) => plainManifest(x, seen));
  }
  const fields = Object.keys(value);
  return record(value, fields) && fields.every((k) => plainManifest(value[k], seen));
}

const receiptFields = [
  "span",
  "key",
  "actor",
  "expected",
  "planted",
  "observed",
  "denied",
  "restored",
];
const header = [
  "scope",
  "order",
  "source",
  "requirements",
  "author",
  "manifest",
  "manifestDigest",
  "receipts",
];
const reviewFields = ["expectedReviewer", "kind", "original", "fresh", "digest"];

function covered(rows: unknown, scope: Scope) {
  if (!dense(rows, scope.obligations.length)) return false;
  const byKey = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    if (!record(row, receiptFields) || typeof row.key !== "string" || byKey.has(row.key))
      return false;
    if (
      typeof row.expected !== "string" ||
      typeof row.planted !== "string" ||
      row.expected === row.planted ||
      row.observed !== row.expected ||
      row.denied !== row.planted ||
      row.restored !== row.expected
    )
      return false;
    byKey.set(row.key, row);
  }
  // Resolve in decision-table order. A new arrival order is legal with its own
  // review. Rehashing substitutions never changes the approved contrasts.
  const table = [];
  for (const [key, span, actor] of scope.obligations) {
    const row = byKey.get(key);
    if (!row || row.span !== span || row.actor !== actor) return false;
    table.push([span, key, actor, row.expected, row.planted]);
    byKey.delete(key);
  }
  return byKey.size === 0 && digest(table) === scope.contrasts;
}

function matches(value: unknown, scope: Scope) {
  if (!record(value, ["record", "review"])) return false;
  const plan = value.record,
    review = value.review;
  if (!record(plan, header) || !record(review, reviewFields)) return false;
  if (
    plan.scope !== "synthetic-coverage-v1" ||
    plan.order !== scope.order ||
    plan.source !== scope.source ||
    plan.requirements !== scope.requirements ||
    plan.author !== "/root/auditor" ||
    plan.manifestDigest !== a2
  )
    return false;
  if (
    review.kind !== "synthetic" ||
    review.expectedReviewer !== "/root/cross" ||
    review.original !== true ||
    review.fresh !== true
  )
    return false;
  return (
    covered(plan.receipts, scope) &&
    plainManifest(plan.manifest) &&
    digest(plan.manifest) === a2 &&
    review.digest === digest(plan)
  );
}

export function coverageCheck(scope: Scope) {
  return function examine(value: unknown): "accept" | "refuse" {
    try {
      return matches(value, scope) ? "accept" : "refuse";
    } catch {
      // An unreadable record cannot count toward a complete plan.
      return "refuse";
    }
  };
}
