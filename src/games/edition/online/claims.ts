import { phaseTicks } from "./admission.ts";

type Request = Readonly<{ seat: number; seq: number }>;
export type FieldClaim = Request &
  Readonly<{
    reach: number;
    resources: readonly string[];
  }>;
type Refusal = Request & Readonly<{ reason: string; winner?: Request }>;
type Recheck = (claim: FieldClaim, accepted: readonly FieldClaim[]) => string | undefined;

// One sealed Quick tick. The authority derives reach and all exclusive
// resource keys (targets, sockets, occupied volumes, budget) from the
// same snapshot. Neither priority nor geometry comes from the sender.
// Keep phrases and balances with the caller. Commit only accepted entries.
export function resolveClaims(
  contest: number,
  tick: number,
  claims: readonly FieldClaim[],
  recheck: Recheck,
) {
  if (
    !Number.isSafeInteger(contest) ||
    contest < 0 ||
    !Number.isInteger(tick) ||
    tick < 0 ||
    tick >= phaseTicks.run
  )
    return;
  const lead = ((contest % 6) + tick) % 6;
  const rank = (id: number) => (id + 6 - lead) % 6;
  const entries = new Map<string, FieldClaim>();
  const duplicates = new Set<string>();
  for (const claim of claims) {
    const { seat, seq, reach, resources } = claim;
    // Only bound G02 request identities belong in the authority's batch.
    if (
      !Number.isInteger(seat) ||
      seat < 0 ||
      seat >= 6 ||
      !Number.isInteger(seq) ||
      seq <= 0 ||
      seq > 0xffff_ffff
    )
      return;
    const key = `${seat}:${seq}`;
    if (entries.has(key)) duplicates.add(key);
    else
      entries.set(
        key,
        Object.freeze({ seat, seq, reach, resources: Object.freeze([...resources]) }),
      );
  }
  // Validate each candidate before considering how other actions change
  // the world. A newly opened path cannot make a stale attempt eligible.
  const empty: readonly FieldClaim[] = Object.freeze([]);
  const batch = [...entries].map(([key, claim]) => {
    const valid =
      Number.isFinite(claim.reach) &&
      claim.reach >= 0 &&
      claim.resources.every((k) => typeof k === "string" && k.length > 0);
    const reason = duplicates.has(key) ? "duplicate" : !valid ? "invalid" : recheck(claim, empty);
    const distance = valid && !duplicates.has(key) ? claim.reach : Infinity;
    return { claim, reason, distance };
  });
  batch.sort(
    (a, b) =>
      a.distance - b.distance ||
      rank(a.claim.seat) - rank(b.claim.seat) ||
      a.claim.seq - b.claim.seq,
  );

  const accepted: FieldClaim[] = [];
  const refused: Refusal[] = [];
  for (const { claim, reason } of batch) {
    const { seat, seq } = claim;
    if (reason !== undefined) {
      refused.push({ seat, seq, reason });
      continue;
    }
    // One loss rejects the whole transaction. Report the earliest winner
    // even if a later winner's resource was listed first in this request.
    const winner = accepted.find((prior) =>
      prior.resources.some((k) => claim.resources.includes(k)),
    );
    if (winner) {
      refused.push({
        seat,
        seq,
        reason: "claimed",
        winner: { seat: winner.seat, seq: winner.seq },
      });
      continue;
    }
    const changed = accepted.length ? recheck(claim, Object.freeze([...accepted])) : undefined;
    if (changed !== undefined) refused.push({ seat, seq, reason: changed });
    else accepted.push(claim);
  }
  return { accepted, refused };
}
