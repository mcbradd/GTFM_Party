import { isCourseProfile } from "./terrain.ts";

type Expected = { build: string; mode: "Race" | "Sandbox"; watching: boolean };
export type Invitation = Expected & {
  seats: number;
  shareItems: boolean;
  policy: "Locked" | "Draw" | "Next" | "Replay" | "Room";
  seed: number | null;
};

export function acceptsInvitation(raw: unknown, expected: Expected): raw is Invitation {
  if (!raw || typeof raw !== "object" || Object.keys(raw).length !== 7) return false;
  const { build, mode, watching, seats, shareItems, policy, seed } = raw as Invitation;
  if (
    build !== expected.build ||
    mode !== expected.mode ||
    watching !== expected.watching ||
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > 6 ||
    typeof shareItems !== "boolean"
  )
    return false;
  if (mode === "Sandbox") return policy === "Room" && !watching && shareItems && seed === null;
  if (policy === "Draw") return seed === null;
  if (policy === "Locked" && seed === null) return true;
  return (policy === "Locked" || policy === "Replay" || policy === "Next") && isCourseProfile(seed);
}

export function assignedRole(packet: unknown[], watching: boolean): number | "watch" | undefined {
  if (watching) return packet.length === 1 && packet[0] === "watch" ? "watch" : undefined;
  const seat = packet[1];
  if (
    packet.length === 2 &&
    packet[0] === "seat" &&
    typeof seat === "number" &&
    Number.isInteger(seat) &&
    seat >= 1 &&
    seat <= 5
  )
    return seat;
}

export function confirmsStart(
  facts: Invitation | undefined,
  settings: { shareItems: boolean; mapSeed?: number },
) {
  if (!facts || settings.shareItems !== facts.shareItems) return false;
  if (facts.mode === "Sandbox") return settings.mapSeed === undefined;
  return (
    isCourseProfile(settings.mapSeed) && (facts.seed === null || facts.seed === settings.mapSeed)
  );
}

// The caller first checks the current turn and results phase. A replay uses
// the same host source as live packets. Never accept a guest's "next".
export function acceptsNext(
  facts: Invitation | undefined,
  current: number,
  seed: unknown,
  sender: number,
  authority = 0,
): seed is number {
  return (
    Number.isInteger(authority) &&
    authority >= 0 &&
    authority < 6 &&
    sender === authority &&
    facts?.mode === "Race" &&
    isCourseProfile(seed) &&
    (facts.policy !== "Locked" || seed === current)
  );
}

export function invitationText(facts: Invitation) {
  const seed = facts.seed === null ? "" : ` ${facts.seed}`;
  return `${facts.mode} · ${facts.seats}/6 seats · Build ${facts.build.slice(0, 8)} · ${facts.shareItems ? "All players" : "Creator only"} · ${facts.policy}${seed}`;
}

// A suspended host may wake with a queued click before its first timer.
// Revalidate the term before taking the next draw and require the accepted
// journal write before advancing the local scene.
export function authorizeNext(
  room:
    | {
        readonly isAuthority: boolean;
        readonly live: boolean;
        readonly settled: boolean;
        readonly invitation?: Invitation;
        send(packet: unknown[]): unknown;
      }
    | undefined,
  round: number,
  take: () => number,
) {
  if (room && (!room.isAuthority || !room.live || !room.settled)) return;
  const seed = take();
  if (room?.invitation && room.send(["next", round, seed]) !== true) return;
  return seed;
}
