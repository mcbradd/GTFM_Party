import { directBallot, voteAfterMs } from "./ballot.ts";
import { type ElectionRecord, type ElectionVoter, recoveryMs } from "./election.ts";

export type SuccessionDecision = Readonly<{
  authority: number;
  epoch: number;
  seats: readonly number[];
}>;
type Hooks = {
  send(seat: number, raw: unknown): boolean;
  install(decision: SuccessionDecision): boolean;
  stop(): void;
  data(seat: number, raw: unknown): void;
};
type Attempt = {
  record: ElectionRecord;
  local: ElectionVoter;
  lastContact: number;
  clock: number;
  ballot?: ReturnType<typeof directBallot>;
  installed?: SuccessionDecision;
};

// One attempt on exactly the direct wires frozen when the host was fenced.
// No remote timestamp grants permission to vote or extends our local deadline.
export function succession(hooks: Hooks) {
  let closed = false;
  let attempt: Attempt | undefined;
  const peers = new Map<number, ElectionVoter>();
  const confirmed = new Set<number>();
  const queue: [number, string][] = [];
  let queuedBytes = 0;

  function close() {
    closed = true;
    attempt = undefined;
    peers.clear();
    confirmed.clear();
    queue.length = 0;
  }

  function stop() {
    if (closed) return;
    close();
    hooks.stop();
  }

  function broadcast(frame: unknown) {
    for (const seat of peers.keys()) {
      if (!hooks.send(seat, frame)) return stop();
    }
  }

  function advance(now: number) {
    const a = attempt;
    if (!a || !Number.isFinite(now) || now < a.clock) return;
    a.clock = now;
    if (a.installed) return a;
    const elapsed = now - a.lastContact;
    // The 13 s budget ends when the recap is visible. Leave time for
    // the next timer task, room teardown, layout and a browser paint.
    if (elapsed >= recoveryMs - 1000) return stop();
    if (elapsed < voteAfterMs) return;
    if (!a.ballot) {
      a.ballot = directBallot(a.record, a.local, [...peers.values()], a.lastContact, now);
      if (!a.ballot) return stop();
      broadcast(a.ballot.vote);
    }
    return attempt;
  }

  function linked(local: number, remote: number, authority: number) {
    return local === authority || remote === authority;
  }

  // An already installed peer can send on its ordered channel while another
  // wire's final ready frame is still in transit. Never replay a partial queue.
  function hold(seat: number, raw: unknown) {
    if (queue.length >= 512) return stop();
    let json: string;
    try {
      json = JSON.stringify(raw);
    } catch {
      return stop();
    }
    if (!json || json.length > 512 * 1024) return stop();
    queuedBytes += new TextEncoder().encode(json).byteLength;
    if (queuedBytes > 512 * 1024) return stop();
    queue.push([seat, json]);
  }

  return {
    begin(
      record: ElectionRecord,
      local: ElectionVoter,
      bindings: readonly ElectionVoter[],
      lastContact: number,
    ) {
      if (
        closed ||
        attempt ||
        bindings.length > 5 ||
        !Number.isFinite(lastContact) ||
        lastContact < 0
      )
        return false;
      for (const peer of bindings) peers.set(peer.seat, peer);
      if (peers.size !== bindings.length) {
        peers.clear();
        return false;
      }
      attempt = {
        record: { ...record, members: [...record.members], checkpoint: { ...record.checkpoint } },
        local: { ...local },
        lastContact,
        clock: lastContact,
      };
      return true;
    },
    tick(now: number) {
      advance(now);
    },
    receive(peer: ElectionVoter, raw: unknown, now: number) {
      if (peers.get(peer.seat) !== peer || !Array.isArray(raw)) return;
      const a = advance(now);
      if (!a?.ballot) return;
      const seat = peer.seat;
      const self = a.local.seat;
      if (raw[0] === "continuation") {
        if (raw.length !== 3 || raw[1] !== a.record.epoch + 1 || !Array.isArray(raw[2])) return;
        if (a.installed) {
          if (linked(self, seat, a.installed.authority)) hooks.data(seat, raw[2]);
        } else if (
          confirmed.has(self) &&
          confirmed.has(seat) &&
          linked(self, seat, a.ballot.vote[2][9])
        ) {
          hold(seat, raw[2]);
        }
        return;
      }
      if (a.installed || !a.ballot.receive(peer, raw, now)) return;
      // A peer whose clock lagged behind ours discarded the first vote.
      // Reply once on first seeing its own vote, before sending any ready.
      if (raw[0] === "vote") {
        if (!hooks.send(seat, a.ballot.vote)) return stop();
      } else confirmed.add(seat);
      const ready = a.ballot.ready(now);
      if (ready) {
        confirmed.add(self);
        broadcast(ready);
      }
      if (closed) return;
      const decision = a.ballot.install(a.record.checkpoint, now);
      if (!decision) return;
      a.installed = Object.freeze(decision);
      if (!hooks.install(a.installed)) return stop();
      for (const [id, json] of queue) if (peers.has(id)) hooks.data(id, JSON.parse(json));
      queue.length = 0;
    },
    send(seat: number, raw: unknown): boolean {
      const a = attempt;
      return (
        !!a?.installed &&
        peers.has(seat) &&
        linked(a.local.seat, seat, a.installed.authority) &&
        hooks.send(seat, ["continuation", a.installed.epoch, raw])
      );
    },
    lost(peer: ElectionVoter) {
      if (peers.get(peer.seat) !== peer) return;
      if (!attempt?.installed) return stop();
      peers.delete(peer.seat);
    },
    close,
  };
}
