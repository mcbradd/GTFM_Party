import { type Cursor, cursorMatches } from "./checkpoint.ts";
import { type ElectionRecord, type ElectionVoter, raceElection } from "./election.ts";

// After the old host's last possible 6.5 s lease. Never restart the
// recovery clock when a late challenge or a second connection arrives.
export const voteAfterMs = 7000;

// Construct once per fenced term from the actual direct standby bindings.
// Never infer membership from an incoming proposal. A strict majority is
// necessary, and all participants in this continuation must see each other.
export function directBallot(
  record: ElectionRecord,
  local: ElectionVoter,
  peers: readonly ElectionVoter[],
  lostAt: number,
  now: number,
) {
  const election = raceElection(record, local, lostAt);
  if (!election || now - lostAt < voteAfterMs) return;
  const members = [...record.members];
  const eligible = (wire: ElectionVoter) =>
    wire.mode === "Race" &&
    wire.game === record.game &&
    wire.shareItems === record.shareItems &&
    wire.epoch === record.epoch &&
    Number.isInteger(wire.seat) &&
    wire.seat >= 0 &&
    wire.seat < 6 &&
    wire.seat !== record.authority &&
    !!members[wire.seat] &&
    members[wire.seat] === wire.membership &&
    wire.controller === wire.membership;
  const cohort = [local, ...peers];
  const seats = Object.freeze(cohort.map((w) => w.seat).sort((a, b) => a - b));
  if (
    !cohort.every(eligible) ||
    new Set(seats).size !== seats.length ||
    seats.length * 2 <= members.filter(Boolean).length
  )
    return;
  const candidate = seats[0];
  const elected = cohort.find((w) => w.seat === candidate);
  if (!elected) return;
  const successor = { ...elected };
  const choice = election.cast(candidate, now);
  if (!choice) return;
  const mask = seats.reduce((m, id) => m | (1 << id), 0);
  const vote = Object.freeze(["vote", mask, choice] as const);
  const ballots = new Set([local.seat]);
  const confirmations = new Set<number>();
  const approved = (time: number) =>
    election.status(time).kind === "quorum" && ballots.size === seats.length;
  return {
    vote,
    receive(wire: ElectionVoter, raw: unknown, time: number) {
      const phase = election.status(time).kind;
      if (
        (phase !== "pending" && phase !== "quorum") ||
        !eligible(wire) ||
        wire.seat === local.seat ||
        !seats.includes(wire.seat) ||
        !Array.isArray(raw) ||
        raw[1] !== mask
      )
        return false;
      if (
        raw[0] === "vote" &&
        raw.length === 3 &&
        Array.isArray(raw[2]) &&
        raw[2][9] === candidate &&
        election.receive(wire, raw[2], time)
      ) {
        ballots.add(wire.seat);
        return true;
      }
      // Ordered channels guarantee each sender's own ballot arrives first.
      // Its confirmation can precede unrelated votes on slower channels.
      if (
        raw[0] !== "ready" ||
        raw.length !== 7 ||
        !ballots.has(wire.seat) ||
        confirmations.has(wire.seat) ||
        raw[2] !== choice[2] ||
        raw[3] !== choice[3] ||
        raw[4] !== wire.seat ||
        raw[5] !== candidate ||
        !cursorMatches(choice[7], raw[6])
      )
        return false;
      confirmations.add(wire.seat);
      return true;
    },
    ready(time: number) {
      if (!approved(time) || confirmations.has(local.seat)) return;
      confirmations.add(local.seat);
      return ["ready", mask, choice[2], choice[3], local.seat, candidate, choice[7]] as const;
    },
    install(restored: Cursor, time: number) {
      if (
        approved(time) &&
        confirmations.size === seats.length &&
        election.install(successor, restored, time)
      )
        return { authority: candidate, epoch: choice[3], seats };
    },
  };
}
