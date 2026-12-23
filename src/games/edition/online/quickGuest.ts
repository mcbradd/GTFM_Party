import type { pinFerry } from "../maker/opening.ts";
import type { QuickView } from "../maker/rotation.ts";
import type { TravelInput } from "../matter/travel.ts";
import type { QuickAdapter } from "./quickHost.ts";
import { quickInput } from "./quickInput.ts";
import { quickResult } from "./quickResult.ts";
import { quickReplica } from "./quickSync.ts";
import type { QuickFrame, QuickPacket } from "./quickWire.ts";

type Guest = QuickAdapter & { send: (raw: unknown) => void };
type Replica = ReturnType<typeof quickReplica>;
type Message = Record<string, unknown>;
const message = (raw: unknown): raw is Message =>
  !!raw && typeof raw === "object" && !Array.isArray(raw);
export function quickGuest(stage: Awaited<ReturnType<typeof pinFerry>>, io: Guest) {
  const room = io.room();
  if (room.host) throw Error("Host cannot join");
  const local = quickInput(room, (p) => io.send(p));
  let result: ReturnType<typeof quickResult> | undefined;
  let replica: Replica | undefined;
  let state: QuickView | undefined;
  let offered = 0;
  let match = 0;
  let ready = false;
  let closed = false;
  const queued: { raw: Message; arrival: number }[] = [];
  const replies: { offset: number; reason: string }[] = [];
  const start = io.now();
  function check() {
    if (closed || (!result ? io.now() - start >= 5000 : !result.tick(io.room(), io.now())))
      throw Error("Quick authority lost");
  }
  function begin(next: unknown) {
    if (typeof next !== "number" || !Number.isInteger(next) || next < 1)
      throw Error("Invalid Quick match");
    if (result) {
      if (next !== match + 1 || state?.phase !== "complete" || !result.rematch(next, io.now()))
        throw Error("Quick rematch out of order");
    } else result = quickResult(io.room(), io.now(), next);
    match = next;
    offered = 0;
    replies.length = 0;
    ready = false;
    replica?.dispose();
    replica = quickReplica(stage, { ...room, match });
    state = replica.read();
    local.clock(undefined, 0, io.now());
  }
  function pulse(raw: Message) {
    if (!result) throw Error("Missing Quick authority");
    const reply = result.receive(0, raw, io.now());
    if (reply) io.send(reply);
  }
  function receive(raw: unknown) {
    check();
    const arrival = io.now();
    if (!message(raw)) throw Error("Bad Quick packet");
    if (raw.kind === "quickBegin" && !result) return begin(raw.match);
    // Liveness is independent of the cost of replaying a late journal.
    // Confirmation still requires a local receipt for exactly that turn.
    if (raw.kind === "quickResult" && raw.match === match) return pulse(raw);
    if (queued.length >= 1400) throw Error("Quick replay fell behind");
    queued.push({ raw, arrival });
  }
  async function consume(raw: Message, arrival: number) {
    if (raw.kind === "quickBegin") return begin(raw.match);
    if (!replica || !result || !state || raw.match !== match) throw Error("Unexpected Quick match");
    switch (raw.kind) {
      case "quickResult":
        return pulse(raw);
      case "quickFrames": {
        state = await replica.consume(raw);
        check();
        for (const row of state.ledger.receipts.slice(offered)) {
          if (!result.offer(match, row, io.now())) throw Error("Divergent Quick scores");
          offered++;
        }
        break;
      }
      case "quickClock": {
        if (
          raw.offset !== replica.length ||
          raw.digest !== replica.digest ||
          typeof raw.now !== "number" ||
          !Number.isFinite(raw.now)
        )
          throw Error("Quick clock mismatch");
        const f = raw.frame as QuickFrame | null;
        if (
          f === null
            ? state.phase !== "result" && state.phase !== "complete"
            : !f ||
              f.phase !== state.phase ||
              f.through !== state.tick - 1 ||
              f.contest !== state.contest ||
              f.match !== match ||
              f.seed !== room.seed ||
              !Number.isFinite(f.startMs)
        )
          throw Error("Quick clock out of order");
        local.clock(f ?? undefined, raw.now, arrival);
        ready = true;
        break;
      }
      case "quickReply": {
        const { offset, reason } = raw;
        if (
          typeof offset !== "number" ||
          !Number.isInteger(offset) ||
          offset < 0 ||
          typeof reason !== "string" ||
          reason.length > 128 ||
          replies.length >= 32
        )
          throw Error("Bad Quick reply");
        replies.push({ offset, reason });
        break;
      }
      default:
        throw Error("Unknown Quick update");
    }
    while (replies[0] && replies[0].offset <= replica.length)
      io.reply(replies.shift()?.reason ?? "closed");
  }
  async function pump() {
    check();
    // Yield between large batches so seat replacement and menu buttons
    // stay responsive, even on a late connection into the sixth turn.
    const since = io.now();
    for (let i = 0; i < 32 && io.now() - since < 12; i++) {
      const item = queued.shift();
      if (!item) break;
      await consume(item.raw, item.arrival);
    }
    check();
  }
  return {
    receive,
    pump,
    read: () => (ready ? state : undefined),
    input(input: TravelInput, action?: QuickPacket["action"]) {
      if (closed || !ready || !result || !result.tick(io.room(), io.now()) || io.room().review)
        return false;
      return local.send(io.now(), input, action);
    },
    settled: () => !!state && !!result?.settled(match, state.contest),
    recap: () => result?.read().recap ?? { match, receipts: [] },
    dispose() {
      closed = true;
      result?.stop();
      replica?.dispose();
      queued.length = 0;
    },
  };
}
