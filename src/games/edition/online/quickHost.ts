import type { pinFerry } from "../maker/opening.ts";
import { quickOrders } from "../maker/orders.ts";
import type { TravelInput } from "../matter/travel.ts";
import { quickInput } from "./quickInput.ts";
import type { QuickPeersView } from "./quickPeers.ts";
import { quickResult } from "./quickResult.ts";
import { quickLog } from "./quickSync.ts";
import { type QuickPacket, quickReceiver } from "./quickWire.ts";

type Link = {
  seat: number | null;
  match: number;
  offset: number;
  admitted: boolean;
  sent: number;
  receive: ReturnType<typeof quickReceiver<string>>;
};
export type QuickAdapter = {
  now: () => number;
  room: () => QuickPeersView;
  reply: (reason: string) => void;
};
type Host = QuickAdapter & {
  send: (membership: number, data: unknown) => boolean;
  admit: (membership: number) => boolean;
};
export function quickHost(stage: Awaited<ReturnType<typeof pinFerry>>, io: Host) {
  const room = io.room();
  if (!room.host || room.seat !== 0) throw Error("Quick host missing");
  const start = io.now();
  const result = quickResult(room, start);
  const orders = quickOrders(
    stage,
    room.seed,
    room.members.flatMap((m, i) => (m ? [i] : [])),
    start,
  );
  const links = new Map<number, Link>();
  const local = quickInput(room, (p) => receive(0, 1, p));
  let log = quickLog({ ...room, match: 1 });
  let latest = orders.frame();
  let held = false;
  let closed = false;
  let pulseAt = start;
  const check = () => {
    const current = io.room();
    if (closed || !result.tick(current, io.now())) throw Error("Quick lost agreement");
    current.controllers.forEach((m, i) => {
      orders.cover(i, !m);
    });
    return current;
  };
  function connect(seat: number | null, membership: number) {
    links.set(membership, {
      seat,
      match: 0,
      offset: 0,
      admitted: false,
      sent: -Infinity,
      receive: quickReceiver<string>({ ...room, seat, membership }),
    });
  }
  connect(0, 1);
  function send(m: number, body: unknown) {
    if (!io.send(m, body)) throw Error("Quick channel unavailable");
  }
  function reply(m: number, reason: string) {
    if (m === 1) io.reply(reason);
    else send(m, { kind: "quickReply", reason, offset: log.length, match: orders.cursor().match });
  }
  function receive(seat: number, m: number, raw: unknown) {
    const link = links.get(m);
    if (closed || !link || link.seat !== seat || check().controllers[seat] !== m) return;
    const now = io.now();
    if (raw && typeof raw === "object" && "kind" in raw && raw.kind === "quickResult") {
      result.receive(seat, raw, now);
      return;
    }
    const grant = orders.frame() ?? (latest && { ...latest, through: 2399 });
    if (!grant) return;
    const answer = link.receive(grant, raw, now, (c) => orders.submit(grant, c, now));
    if (
      answer &&
      !answer.duplicate &&
      answer.decision !== "pending" &&
      raw &&
      typeof raw === "object" &&
      "action" in raw
    )
      reply(m, answer.decision ?? answer.status);
  }
  function publish(force = false) {
    const view = check();
    const now = io.now();
    const at = orders.cursor();
    const frame = orders.frame();
    local.clock(frame, now, now);
    const pulse = now >= pulseAt ? result.pulse(now) : undefined;
    if (pulse) pulseAt = now + 250;
    for (const [m, link] of links) {
      if (m === 1) continue;
      if (link.match !== at.match) {
        send(m, { kind: "quickBegin", match: at.match });
        link.offset = 0;
        link.match = at.match;
        force = true;
      }
      // A late arrival streams a bounded number of pages per pump. Other
      // players continue to receive the same sealed prefix without waiting.
      // The host sees every sealed turn immediately. Do not make active
      // rivals wait for two more ticks before they can react to it.
      const racing =
        at.phase === "run" &&
        link.seat !== null &&
        view.controllers[link.seat] === m &&
        link.offset < log.length;
      if (racing || force || now - link.sent >= 45 || log.length - link.offset >= 3) {
        for (let i = 0; i < 3; i++) {
          const page = log.page(link.offset);
          if (!page || !io.send(m, page)) break;
          link.offset += page.rows.length;
        }
        if (link.offset === log.length) {
          send(m, {
            kind: "quickClock",
            match: at.match,
            offset: link.offset,
            digest: log.digest,
            frame: frame ?? null,
            now,
          });
          link.sent = now;
          if (link.seat !== null && !view.controllers[link.seat] && !link.admitted)
            link.admitted = io.admit(m);
        }
      }
      if (pulse) send(m, pulse);
    }
  }
  async function pump() {
    check();
    let force = false;
    for (let n = 0; n < 30; n++) {
      const at = orders.cursor();
      if (held) {
        if (!result.settled(at.match, at.contest)) break;
        if (!orders.reveal(io.now())) throw Error("Unexpected Quick result");
        held = false;
        pulseAt = 0;
        force = true;
      }
      if (io.now() < orders.due()) break;
      const controllers = check().controllers;
      latest = orders.frame() ?? latest;
      const step = await orders.advance(io.now());
      if (!step) break;
      log.record(step);
      const next = orders.cursor();
      const current = check();
      for (const receipt of step.replies) {
        const m = controllers[receipt.seat];
        if (!m || current.controllers[receipt.seat] !== m) continue;
        // Only the public seat crosses the private channel, never the winner's sequence.
        const reason =
          receipt.reason === "claimed" && receipt.winner
            ? `claimed:P${receipt.winner.seat + 1}`
            : receipt.reason;
        reply(m, reason);
      }
      if (next.phase !== at.phase) {
        force = true;
        if (next.phase === "result") {
          const receipt = orders.read().ledger.receipts[at.contest];
          if (!result.offer(at.match, receipt, io.now())) throw Error("Missing Quick result");
          held = true;
          pulseAt = 0;
        }
        break;
      }
    }
    publish(force);
  }
  return {
    connect,
    disconnect: (m: number) => links.delete(m),
    read: orders.read,
    receive,
    pump,
    input(input: TravelInput, action?: QuickPacket["action"]) {
      const now = io.now();
      if (closed || !result.tick(io.room(), now)) return false;
      local.clock(orders.frame(), now, now);
      return local.send(now, input, action);
    },
    settled: () => result.settled(orders.cursor().match, orders.cursor().contest),
    recap: () => result.read().recap,
    rematch() {
      check();
      if (orders.cursor().phase !== "complete") return false;
      const now = io.now();
      const match = orders.cursor().match + 1;
      if (!result.rematch(match, now) || !orders.rematch(now)) throw Error("Invalid Quick rematch");
      log = quickLog({ ...room, match });
      pulseAt = now;
      publish(true);
      return true;
    },
    dispose() {
      closed = true;
      result.stop();
      orders.dispose();
      links.clear();
    },
  };
}
