import type { ElectionVoter } from "./election.ts";
import type { EventBinding } from "./events.ts";
import { seatToken } from "./guest.ts";

type Guest = Readonly<{ seat: number; membership: number; peer: string }>;
type Entry = readonly [number, number, string];
type Roster = readonly ["standby", 1, number, number, readonly Entry[]];

type Hooks = {
  data(peer: ElectionVoter, raw: unknown): void;
  lost?(peer: ElectionVoter): void;
};
type Wire = {
  readonly peer: string;
  readonly metadata: unknown;
  readonly open: boolean;
  on(event: "close" | "open" | "error", listener: () => void): unknown;
  on(event: "data", listener: (raw: unknown) => void): unknown;
  off(event: "close" | "open" | "error", listener: () => void): unknown;
  off(event: "data", listener: (raw: unknown) => void): unknown;
  send(raw: unknown): void | Promise<void>;
  close(): void;
};

const positive = (n: unknown, max = 0xffff_ffff): n is number =>
  typeof n === "number" && Number.isInteger(n) && n > 0 && n <= max;
function valid({ seat, membership, peer }: Guest) {
  return (
    positive(seat, 5) &&
    positive(membership) &&
    typeof peer === "string" &&
    peer.length <= 128 &&
    /^[a-zA-Z0-9]+(?:[-_][a-zA-Z0-9]+)*$/.test(peer) &&
    !peer.startsWith("gtfm-river-") &&
    !seatToken(peer)
  );
}

// Build from the host's open human guest wires only. Never copy connection
// metadata (which can contain a reclaim token) or include spectators.
export function standbyRoster(
  epoch: number,
  revision: number,
  guests: readonly Guest[],
): Roster | undefined {
  if (!positive(epoch) || !positive(revision) || guests.length > 5) return;
  const entries: Entry[] = [];
  for (const guest of guests) {
    if (
      !guest ||
      !valid(guest) ||
      entries.some(([seat, , peer]) => seat === guest.seat || peer === guest.peer)
    )
      return;
    entries.push(Object.freeze([guest.seat, guest.membership, guest.peer] as const));
  }
  return Object.freeze(["standby", 1, epoch, revision, Object.freeze(entries)] as const);
}

function readRoster(raw: unknown, epoch: number, revision: number) {
  if (
    !Array.isArray(raw) ||
    raw.length !== 5 ||
    raw[0] !== "standby" ||
    raw[1] !== 1 ||
    raw[2] !== epoch ||
    !positive(raw[3]) ||
    raw[3] <= revision ||
    !Array.isArray(raw[4]) ||
    raw[4].length > 5
  )
    return;
  const entries: Guest[] = [];
  for (const entry of raw[4]) {
    if (!Array.isArray(entry) || entry.length !== 3) return;
    const [seat, membership, peer] = entry;
    entries.push({ seat, membership, peer });
  }
  if (standbyRoster(epoch, raw[3], entries)) return { revision: raw[3], entries };
}

export function standbyLinks<W extends Wire>(
  local: EventBinding,
  id: string,
  dial: (peer: string, metadata: string) => W | undefined,
  hooks?: Hooks,
) {
  const { game, mode, shareItems, seat, membership, epoch } = local;
  const self = { seat, membership, peer: id };
  if (
    mode !== "Race" ||
    !valid(self) ||
    !positive(epoch) ||
    typeof game !== "string" ||
    !/^[A-Z]{6}$/.test(game) ||
    typeof shareItems !== "boolean"
  )
    return;
  let revision = 0;
  let closed = false;
  const latest = Array<number>(6).fill(0);
  type Slot = {
    guest: Guest;
    wire?: W;
    binding?: ElectionVoter;
    lost?: () => void;
    timer?: ReturnType<typeof setTimeout>;
    attempts: number;
    detach?: () => void;
  };
  const slots = new Map<number, Slot>();
  const metadata = (from: Guest, to: Guest) =>
    JSON.stringify(["standby-link", 1, epoch, from.seat, from.membership, to.seat, to.membership]);

  function release(slot: Slot) {
    clearTimeout(slot.timer);
    slot.detach?.();
    slot.detach = undefined;
    const wire = slot.wire;
    const binding = slot.binding;
    slot.binding = undefined;
    slot.lost = undefined;
    slot.wire = undefined;
    wire?.close();
    if (binding && !closed) hooks?.lost?.(binding);
  }

  function current(slot: Slot) {
    if (!closed && slot.wire?.open && slot.wire.peer === slot.guest.peer) return slot.binding;
  }

  function retry(slot: Slot) {
    // The lower-numbered guest always dials. The host may have delivered its
    // roster before the destination's, so allow a few fresh offers.
    if (
      !closed &&
      slots.get(slot.guest.seat) === slot &&
      seat < slot.guest.seat &&
      slot.attempts < 4
    )
      slot.timer = setTimeout(() => connect(slot), 500);
  }

  function attach(slot: Slot, wire: W) {
    slot.wire = wire;
    const lost = () => {
      if (slot.wire !== wire) return;
      release(slot);
      retry(slot);
    };
    const ready = () => {
      if (slot.wire !== wire || !wire.open || slot.binding) return;
      clearTimeout(slot.timer);
      const { seat, membership } = slot.guest;
      slot.binding = Object.freeze({
        game,
        mode,
        shareItems,
        epoch,
        seat,
        membership,
        controller: membership,
      });
    };
    const data = (raw: unknown) => {
      const binding = current(slot);
      if (binding && slot.wire === wire) hooks?.data(binding, raw);
    };
    slot.lost = lost;
    slot.detach = () => {
      wire.off("open", ready);
      wire.off("close", lost);
      wire.off("error", lost);
      if (hooks) wire.off("data", data);
    };
    wire.on("open", ready);
    wire.on("close", lost);
    wire.on("error", lost);
    if (hooks) wire.on("data", data);
    if (!wire.open) slot.timer = setTimeout(lost, 5000);
    else ready();
  }

  function connect(slot: Slot) {
    if (closed || slot.wire || slots.get(slot.guest.seat) !== slot) return;
    slot.attempts++;
    let wire: W | undefined;
    try {
      wire = dial(slot.guest.peer, metadata(self, slot.guest));
    } catch {
      return retry(slot);
    }
    if (!wire || wire.peer !== slot.guest.peer) {
      wire?.close();
      return retry(slot);
    }
    attach(slot, wire);
  }

  return {
    // Only call on the established host stream, after the approved seat's
    // checkpoint and any explicit handback. Approval never changes game state.
    approve(raw: unknown) {
      if (closed) return false;
      const next = readRoster(raw, epoch, revision);
      if (
        !next?.entries.some((g) => g.seat === seat && g.membership === membership && g.peer === id)
      )
        return false;
      const others = new Map<number, Guest>();
      for (const g of next.entries) {
        if (g.seat === seat) continue;
        const prior = slots.get(g.seat)?.guest;
        if (
          g.membership < latest[g.seat] ||
          (g.membership === latest[g.seat] && prior?.peer !== g.peer)
        )
          return false;
        others.set(g.seat, g);
      }
      revision = next.revision;
      for (const [key, slot] of slots) {
        if (others.get(key)?.membership === slot.guest.membership) continue;
        slots.delete(key);
        release(slot);
      }
      for (const [key, guest] of others) {
        if (slots.has(key)) continue;
        latest[key] = guest.membership;
        const slot = { guest, attempts: 0 };
        slots.set(key, slot);
        if (seat < key) connect(slot);
      }
      return true;
    },
    accept(wire: W) {
      const slot = [...slots.values()].find((s) => s.guest.peer === wire.peer);
      if (
        !closed &&
        slot &&
        slot.guest.seat < seat &&
        !slot.wire &&
        metadata(slot.guest, self) === wire.metadata
      ) {
        attach(slot, wire);
        return true;
      }
      if (slot?.wire !== wire) wire.close();
      return false;
    },
    binding(wire: W): ElectionVoter | undefined {
      for (const slot of slots.values()) if (slot.wire === wire) return current(slot);
    },
    peers(): ElectionVoter[] {
      return [...slots.values()].map(current).filter((binding) => binding !== undefined);
    },
    send(target: number, raw: unknown) {
      const slot = slots.get(target);
      if (!slot?.wire || !slot.lost || !current(slot)) return false;
      const lost = slot.lost;
      try {
        slot.wire.send(raw)?.catch(lost);
        return !!current(slot);
      } catch {
        lost();
        return false;
      }
    },
    get connected() {
      return [...slots.values()].filter(current).length;
    },
    close() {
      closed = true;
      for (const slot of slots.values()) release(slot);
      slots.clear();
    },
  };
}
