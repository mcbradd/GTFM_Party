const expectedCases = ["q01-root-sentinel", "q01-nested-sentinel"] as const;

const requiredProperties = [
  ["shard", "unit/discovery", "wrong-shard"],
  ["nodeMajor", 24, "wrong-node"],
  ["solver", "@dimforge/rapier2d-deterministic-compat@0.21.0", "wrong-solver"],
  ["offlineExporter", "sharp@0.35.6", "wrong-exporter"],
  ["decodedExportMatches", true, "different-native-export"],
  ["workerHasDom", false, "dom-in-worker"],
  ["workerIncludesOfflineExporter", false, "exporter-in-worker"],
  ["noticePresent", true, "missing-notice"],
] as const;

type DiscoveryRefusal =
  "invalid-case-ids" | "zero-cases" | "duplicate-case" | "missing-case" | "unexpected-case";

export type Q01Refusal =
  | DiscoveryRefusal
  | (typeof requiredProperties)[number][2]
  | "invalid-observation"
  | "wrong-test-revision"
  | "wrong-artifact-revision";

function inspectCases(caseIds: unknown): DiscoveryRefusal | undefined {
  if (!Array.isArray(caseIds) || caseIds.some((id) => typeof id !== "string")) {
    return "invalid-case-ids";
  }
  if (caseIds.length === 0) return "zero-cases";

  const found = new Set(caseIds);
  if (found.size !== caseIds.length) return "duplicate-case";
  if (expectedCases.some((id) => !found.has(id))) return "missing-case";
  if (found.size !== expectedCases.length) return "unexpected-case";
}

function field(observation: object, name: string): unknown {
  if (Object.hasOwn(observation, name)) return (observation as Record<string, unknown>)[name];
  return undefined;
}

export function inspectQ01Observation(
  observation: unknown,
  expectedRevision: string,
): Q01Refusal[] {
  if (observation === null || typeof observation !== "object" || Array.isArray(observation)) {
    return ["invalid-observation"];
  }

  const refusals: Q01Refusal[] = [];
  const discovery = inspectCases(field(observation, "caseIds"));
  if (discovery) refusals.push(discovery);

  const hasExpectedRevision = expectedRevision.trim().length > 0;
  if (!hasExpectedRevision || field(observation, "testRevision") !== expectedRevision) {
    refusals.push("wrong-test-revision");
  }
  if (!hasExpectedRevision || field(observation, "artifactRevision") !== expectedRevision) {
    refusals.push("wrong-artifact-revision");
  }
  for (const [name, expected, refusal] of requiredProperties) {
    if (field(observation, name) !== expected) refusals.push(refusal);
  }

  return refusals;
}
