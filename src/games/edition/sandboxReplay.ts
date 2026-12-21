// The race already advances deterministically from its seed and ordered host
// packets. Preserve that order, including joins, departures and builds between
// ticks. A physics snapshot alone would lose inventory, joints and item IDs.
type Packet = unknown[];
const batchSize = 16; // Below PeerJS's 16 KiB JSON limit even with escaped 128-character lists.

export function sandboxHistory() {
  const events: Packet[] = [];
  return {
    record(packet: Packet) {
      const last = events.at(-1);
      // Each entry in masks is replaced, never mutated. Coalesce frames of
      // unchanged controls, so an idle room doesn't store 60 packets/sec.
      if (
        packet[0] === "step" &&
        last?.[0] === "step" &&
        packet.every((v, i) => i < 3 || last[i] === v)
      ) {
        last[2] = Number(last[2]) + Number(packet[2]);
      } else events.push(packet);
    },
    sendTo(send: (packet: Packet) => void) {
      for (let i = 0; i < events.length; i += batchSize)
        send(["history", events.slice(i, i + batchSize)]);
    },
  };
}

// Only a joining guest catches up. Keep live traffic behind the history on
// the ordered channel and yield between batches so Exit stays responsive.
export function sandboxCatchUp() {
  const queue: Packet[] = [];
  let index = 0;
  let live = false;
  return {
    enqueue(packet: Packet) {
      if (packet[0] === "history") {
        const batch = packet[1];
        if (
          !live &&
          Array.isArray(batch) &&
          batch.length <= batchSize &&
          batch.every(Array.isArray)
        )
          queue.push(...batch);
      } else {
        live = true;
        queue.push(packet);
      }
    },
    advance(apply: (packet: Packet) => void) {
      const deadline = performance.now() + 12;
      while (index < queue.length) {
        const packet = queue[index];
        const count = packet[2];
        if (
          packet[0] === "step" &&
          typeof count === "number" &&
          Number.isSafeInteger(count) &&
          count > 16
        ) {
          apply(["step", packet[1], 16, ...packet.slice(3)]);
          packet[2] = count - 16;
        } else {
          apply(packet);
          index++;
        }
        if (performance.now() >= deadline) return false;
      }
      return live;
    },
  };
}
