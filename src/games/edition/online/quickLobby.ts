import { seatHoldMs, seatToken } from "./guest.ts";
export type QuickRoster = {
  members: number[];
  controllers: number[];
  ready: boolean[];
  started: boolean;
  watchers: number;
};
export type QuickGrant = { seat: number | null; membership: number; review: boolean };
export const member = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 0xffff_ffff;

function vector(v: unknown): v is number[] {
  return (
    Array.isArray(v) &&
    v.length === 6 &&
    v[0] === 1 &&
    Array.from(v).every((n) => (!n ? n === 0 : member(n))) &&
    v.filter(Boolean).length === new Set(v.filter(Boolean)).size
  );
}
export function quickRoster(raw: unknown): raw is QuickRoster {
  if (!raw || typeof raw !== "object" || Object.keys(raw).length !== 5) return false;
  const { members, controllers, ready, started, watchers } = raw as QuickRoster;
  return (
    typeof started === "boolean" &&
    Number.isInteger(watchers) &&
    watchers >= 0 &&
    watchers <= 6 &&
    vector(members) &&
    vector(controllers) &&
    Array.isArray(ready) &&
    ready.length === 6 &&
    controllers.every(
      (m, i) =>
        typeof ready[i] === "boolean" &&
        (!ready[i] || m > 0) &&
        (started
          ? ready[i] === !!m &&
            (!m || (members[i] > 0 && (m === members[i] || m > Math.max(...members))))
          : members[i] === m),
    )
  );
}

// PeerJS 1.5.5 JSON rejects encoded packets at 16,300 bytes. Stay below
// that hard limit and stop well before the library's internal send buffer.
const encoder = new TextEncoder();
export function quickPacket(packet: unknown[], buffered: number) {
  try {
    const bytes = encoder.encode(JSON.stringify(packet)).length;
    return bytes <= 16000 && buffered + bytes <= 256 * 1024;
  } catch {
    return false;
  }
}

// Only the host holds these keys. A membership identifies one live wire,
// including a read-only watcher or a still synchronizing replacement.
export function quickLobby(code: string, build: string, epoch: number) {
  const state: QuickRoster = {
    members: [1, 0, 0, 0, 0, 0],
    controllers: [1, 0, 0, 0, 0, 0],
    ready: Array(6).fill(false),
    started: false,
    watchers: 0,
  };
  const guests = new Map<
    number,
    { membership: number; key: string; until: number; admitted: boolean }
  >();
  const viewers = new Set<number>();
  let latest = 1;
  const find = (membership: number) =>
    Array.from(guests).find(([, g]) => g.membership === membership && membership > 1);
  const taken = (token: string) => Array.from(guests.values()).some((g) => g.key === token);
  return {
    read: () => structuredClone(state),
    controller(membership: number) {
      const seat = state.controllers.indexOf(membership);
      return membership > 0 && seat !== -1 ? seat : undefined;
    },
    join(packet: unknown, now: number): QuickGrant | string {
      if (
        !Array.isArray(packet) ||
        packet.length !== 8 ||
        packet[0] !== "hello" ||
        packet[1] !== 1 ||
        packet[2] !== "quick" ||
        packet[3] !== code ||
        packet[4] !== build ||
        packet[5] !== epoch ||
        !member(latest + 1)
      )
        return "Quick room or build mismatch.";
      const [, , , , , , mode, key] = packet;
      if (mode === "watch" && key === null) {
        if (viewers.size >= 6) return "Watch is full.";
        viewers.add(++latest);
        state.watchers = viewers.size;
        return { seat: null, membership: latest, review: false };
      }
      if (mode !== "join" || !seatToken(key)) return "Invalid Quick invitation.";
      if (state.started) {
        for (const [seat, g] of guests) {
          if (g.key !== key || g.membership || now >= g.until) continue;
          g.membership = ++latest;
          return { seat, membership: latest, review: true };
        }
        return "Already playing. Watch or rejoin from the original tab.";
      }
      if (taken(key)) return "Already connected.";
      const seat = state.members.indexOf(0);
      if (seat === -1) return "All six seats are taken. Try Watch.";
      guests.set(seat, { membership: ++latest, key, until: 0, admitted: false });
      state.members[seat] = state.controllers[seat] = latest;
      return { seat, membership: latest, review: false };
    },
    drop(membership: number, now: number, departed = false) {
      if (viewers.delete(membership)) {
        state.watchers = viewers.size;
        return true;
      }
      const found = find(membership);
      if (!found) return false;
      const [seat, g] = found;
      if (!state.started) state.members[seat] = 0;
      if (!state.started || departed) guests.delete(seat);
      else {
        if (state.controllers[seat]) g.until = now + seatHoldMs;
        g.membership = 0;
        g.admitted = false;
      }
      state.controllers[seat] = 0;
      state.ready[seat] = false;
      return true;
    },
    admit(membership: number) {
      const pair = find(membership);
      if (!pair || !state.started || state.controllers[pair[0]] || pair[1].admitted) return false;
      pair[1].admitted = true;
      return true;
    },
    ready(membership: number, replacement?: unknown) {
      if (!state.started) {
        const i = state.controllers.indexOf(membership);
        if (!membership || i < 0 || state.ready[i] || replacement !== undefined) return false;
        state.ready[i] = true;
        return true;
      }
      const pair = find(membership);
      if (!pair?.[1].admitted || !seatToken(replacement) || taken(replacement)) return false;
      const [seat, g] = pair;
      g.key = replacement;
      g.admitted = false;
      state.controllers[seat] = membership;
      state.ready[seat] = true;
      return true;
    },
    start() {
      if (state.started || state.members.some((m, i) => m && !state.ready[i])) return false;
      state.started = true;
      return true;
    },
  };
}
