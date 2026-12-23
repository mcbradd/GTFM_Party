import { roomCode } from "../../../ui/join.ts";
import { confirmsStart, type Invitation } from "../admission.ts";
import type { PartyRoute } from "../product.ts";
import { legacyRoomMap, roomSeedCount } from "../terrain.ts";

export const watchCountLimit = 6;

function integer(n: unknown, min: number, max: number): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;
}

export function lobbyCount(packet: unknown[], facts: Invitation) {
  const [kind, seats, audience] = packet;
  if (
    facts.mode === "Race" &&
    kind === "count" &&
    packet.length === 3 &&
    integer(seats, facts.watching ? 1 : 2, 6) &&
    integer(audience, facts.watching ? 1 : 0, watchCountLimit)
  )
    return seats;
}

type Binding = {
  code: string;
  facts: Invitation; // H06 offer acknowledged on this connection
  role: number | "watch";
  routes: readonly PartyRoute[];
  count?: number; // latest confirmed lobby membership, not the earlier invitation snapshot
  returning: boolean;
};

export function roomSeed(code: string) {
  return parseInt(code, 36) % roomSeedCount;
}

// A guest must not mutate its seed, Atlas choice or replay state until the
// complete start packet agrees with the already accepted invitation and role.
export function admitStart(raw: unknown, { facts, role, code, routes, count, returning }: Binding) {
  if (!Array.isArray(raw) || raw[0] !== "begin") return;
  if (roomCode(code, facts.watching) !== code || (code.length === 4) !== (facts.mode === "Sandbox"))
    return;
  if (facts.watching ? role !== "watch" : !integer(role, 1, 5)) return;

  const [, humans, settings, seed, route] = raw;
  if (!Array.isArray(humans) || humans[0] !== 0 || humans.length > 6) return;
  if (
    !settings ||
    Object.getPrototypeOf(settings) !== Object.prototype ||
    !Object.hasOwn(settings, "shareItems") ||
    !confirmsStart(facts, settings)
  )
    return;

  // Sandbox always starts its ordered membership replay from P1 alone.
  if (facts.mode === "Sandbox") {
    if (raw.length !== 3 || humans.length !== 1 || Object.keys(settings).length !== 1) return;
    return { humans: [0], settings: { shareItems: true }, route: -1, recovering: false };
  }

  if (Object.keys(settings).length !== 2 || !Object.hasOwn(settings, "mapSeed")) return;
  if (new Set(humans).size !== humans.length || !Array.from(humans).every((n) => integer(n, 0, 5)))
    return;
  if (role !== "watch" && !humans.includes(role)) return;
  // Normal joins get a reliable count before P1 starts. Active rejoin
  // and late Watch receive the frozen roster directly, without a count.
  const recovering = raw.length === 6 && raw[5] === "recover";
  if (recovering) {
    if (role === "watch" || !returning || count !== undefined) return;
  } else if (raw.length !== 5 || (count === undefined && role !== "watch")) return;
  if (count !== undefined && count !== humans.length) return;

  if (!integer(route, -1, routes.length - 1)) return;
  const preset = routes[route];
  if (seed !== (preset?.seed ?? roomSeed(code))) return;
  if (preset && facts.seed === null && settings.mapSeed !== legacyRoomMap(seed)) return;
  return {
    humans: humans.slice() as number[],
    settings: { shareItems: facts.shareItems, mapSeed: settings.mapSeed as number },
    route,
    recovering,
  };
}
