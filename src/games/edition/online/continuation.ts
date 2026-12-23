import type { raceCheckpoint } from "./checkpoint.ts";
import { type EventFrame, eventReceiver, eventSender } from "./events.ts";
import { guestSeat, heartbeatMs } from "./guest.ts";
import { authorityLease, presenceReply } from "./lease.ts";

type Continuation = {
  journal: NonNullable<ReturnType<typeof raceCheckpoint>>;
  seat: number;
  authority: number;
  game: string;
  shareItems: boolean;
  now: () => number;
  eventFrame: () => EventFrame;
  sendTo: (id: number, packet: unknown[]) => void;
  receive: (from: number, packet: unknown[]) => unknown;
  onSettled: () => void;
  onController: (id: number, covered: boolean) => void;
  fail: (reason: string) => void;
};

const silenceMs = 5000;
const historyKinds = new Set(["start", "go", "buildCrossing", "step", "finish", "next"]);
function echo(frame: EventFrame, raw: unknown[]) {
  return (
    raw.length === 5 &&
    raw[0] === "echo" &&
    frame.phase === "ready" &&
    frame.round === raw[1] &&
    Number.isFinite(raw[2]) &&
    Number.isFinite(raw[3]) &&
    (raw[4] === null || Number.isFinite(raw[4]))
  );
}
function rejection(frame: EventFrame, seat: number, raw: unknown[]) {
  return (
    raw[0] === "rejectCrossing" &&
    raw[1] === frame.round &&
    raw[2] === seat &&
    (raw.length === 3 ||
      (raw.length === 4 && (raw[3] === "invalid" || raw[3] === "gap" || raw[3] === "stale")))
  );
}

// Only after journal.transfer. The direct transport checks the epoch envelope
// and supplies the bound seat, never a sender claimed inside the payload.
export function raceContinuation(options: Continuation) {
  const { journal, seat, authority, game, shareItems, now, eventFrame, sendTo, receive } = options;
  const { epoch, members, controllers } = journal;
  const host = seat === authority;
  const start = now();
  const renewed = authorityLease(epoch, members, start, authority, controllers);
  if (
    !renewed ||
    !authority ||
    !Number.isInteger(seat) ||
    !controllers[seat] ||
    controllers.filter(Boolean).length < renewed.majority ||
    !journal.matches(journal.cursor)
  )
    return;

  const lease = renewed;
  const binding = (id: number) => ({
    game,
    mode: "Race" as const,
    shareItems,
    epoch,
    membership: controllers[id],
    seat: id,
  });
  const encode = eventSender(binding(seat));
  const guests = new Map<
    number,
    {
      control: NonNullable<ReturnType<typeof guestSeat>>;
      accept: ReturnType<typeof eventReceiver<unknown>>;
    }
  >();
  if (host)
    for (const [id, member] of controllers.entries()) {
      if (!member || id === authority) continue;
      const control = guestSeat(id, member, undefined);
      if (!control) return;
      control.sample(eventFrame(), start);
      guests.set(id, { control, accept: eventReceiver<unknown>(binding(id)) });
    }
  let stopped = false,
    applying = false;
  let clock = start,
    lastContact = start,
    lastPulse = 0,
    nextPulse = start;
  let initialAck = !host && journal.provisional;
  const pending = new Set(journal.provisional ? guests.keys() : []);
  let awaiting = start;

  function stop() {
    stopped = true;
    guests.clear();
    pending.clear();
  }
  function fail(reason: string) {
    if (!stopped) {
      stop();
      options.fail(reason);
    }
    return false;
  }
  function live(time: number) {
    if (stopped) return false;
    if (!Number.isFinite(time) || time < clock) return fail("Race timing interrupted.");
    clock = time;
    if (host) return lease.live(time) || fail("Lost contact with a majority. The race stopped.");
    return (
      time - lastContact < silenceMs || fail("Lost contact with the new host. The race stopped.")
    );
  }
  function broadcast(raw: unknown[]) {
    for (const id of guests.keys()) sendTo(id, raw);
  }
  function probe(time: number) {
    const seal = journal.provisional && !pending.size ? journal.cursor : undefined;
    const pulse = lease.pulse(time, seal);
    if (!pulse) return fail("Race authority expired. The race stopped.");
    nextPulse = time + heartbeatMs;
    broadcast(pulse);
    return true;
  }
  function publish(packet: unknown[]) {
    const diff = journal.append(packet);
    if (!diff) return fail("Race commands disagree. The race stopped.");
    if (journal.provisional) {
      // Both a new finish and a change of controller invalidate prior votes.
      pending.clear();
      for (const id of guests.keys()) pending.add(id);
      awaiting = clock;
    }
    broadcast(diff);
    return !stopped;
  }
  function lost(id: number) {
    if (stopped) return;
    if (!host) {
      if (id === authority) fail("The new host disconnected. The race stopped.");
      return;
    }
    if (!guests.has(id) || !live(now())) return;
    guests.delete(id);
    lease.retire(id, controllers[id]);
    if (guests.size + 1 < lease.majority) {
      fail("Lost contact with a majority. The race stopped.");
      return;
    }
    options.onController(id, true);
    publish(["controller", journal.cursor.round, id, 0]);
  }
  function acknowledge() {
    initialAck = false;
    if (journal.provisional) sendTo(authority, ["finishAck", journal.cursor]);
  }

  function fromGuest(id: number, raw: unknown[]) {
    const guest = guests.get(id);
    if (!guest) return false;
    const member = controllers[id];
    if (raw[0] === "present") {
      if (raw.length !== 4 || raw[1] !== epoch || raw[3] !== member) return false;
      const seal = lease.confirm(id, member, raw, clock);
      if (seal && journal.provisional && !pending.size && journal.matches(seal)) {
        const receipt = journal.acknowledge(authority, controllers[authority], seal);
        if (!receipt) return fail("Could not confirm the race result.");
        broadcast(receipt);
        options.onSettled();
      }
      return true;
    }
    if (raw[0] === "finishAck") {
      if (
        raw.length !== 2 ||
        !journal.provisional ||
        !journal.matches(raw[1]) ||
        !pending.delete(id)
      )
        return false;
      journal.acknowledge(id, member, raw[1]);
      // No pulse sent before the last acknowledgement can close this finish.
      return pending.size > 0 || probe(clock);
    }
    const frame = eventFrame();
    if (echo(frame, raw)) {
      receive(id, raw);
      return true;
    }
    if (guest.control.sample(frame, clock)) {
      lost(id);
      return false;
    }
    const accepted = guest.accept(frame, raw, receive, (reason, round) => {
      if (round === frame.round) sendTo(id, ["rejectCrossing", round, id, reason]);
    });
    if (accepted && !accepted.duplicate) guest.control.sample(frame, clock, member);
    return !!accepted;
  }
  function fromAuthority(raw: unknown[]) {
    if (raw[0] === "presence") {
      const receipt = presenceReply(raw, epoch, controllers[seat], lastPulse);
      if (!receipt) return false;
      lastPulse = receipt[2];
      lastContact = clock;
      sendTo(authority, [...receipt]);
      return true;
    }
    if (raw[0] !== "diff") {
      const frame = eventFrame();
      if (
        !rejection(frame, seat, raw) &&
        !(
          raw[0] === "sync" &&
          raw.length === 3 &&
          frame.phase === "ready" &&
          raw[1] === frame.round &&
          Number.isFinite(raw[2])
        )
      )
        return false;
      receive(authority, raw);
      return true;
    }
    // Replaying next/start can synchronously trigger local input handlers.
    // Only the authority may originate simulation records.
    const wasSettled = journal.settled;
    applying = true;
    try {
      if (!journal.apply(raw, (p) => p[0] === "settled" || receive(authority, p) === true))
        return fail("Could not confirm the shared race. The race stopped.");
    } finally {
      applying = false;
    }
    if (stopped) return false;
    lastContact = clock;
    if (!wasSettled && journal.settled) options.onSettled();
    acknowledge();
    return true;
  }
  return {
    stop,
    lost,
    tick(time: number) {
      if (!live(time)) return false;
      if (!host) {
        if (initialAck) acknowledge();
        return !stopped;
      }
      const frame = eventFrame();
      for (const [id, guest] of guests) {
        if (guest.control.sample(frame, time) || (pending.has(id) && time - awaiting >= silenceMs))
          lost(id);
      }
      return !stopped && (clock < nextPulse || probe(clock));
    },
    send(packet: unknown[]) {
      if (applying || !live(now())) return false;
      const frame = eventFrame();
      if (!host) {
        const raw = echo(frame, packet) ? packet : encode(frame, packet);
        if (!raw) return false;
        sendTo(authority, raw);
        return true;
      }
      if (typeof packet[0] === "string" && historyKinds.has(packet[0])) return publish(packet);
      if (
        packet[0] !== "sync" ||
        packet.length !== 3 ||
        frame.phase !== "ready" ||
        packet[1] !== frame.round ||
        !Number.isFinite(packet[2])
      )
        return false;
      broadcast(packet);
      return true;
    },
    sendTo(id: number, packet: unknown[]) {
      if (!host || !guests.has(id) || !live(now()) || !rejection(eventFrame(), id, packet))
        return false;
      sendTo(id, packet);
      return true;
    },
    receive(from: number, raw: unknown) {
      if (!live(now()) || !Array.isArray(raw)) return false;
      return host ? fromGuest(from, raw) : from === authority && fromAuthority(raw);
    },
  };
}
