import type { TravelInput } from "../matter/travel.ts";
import {
  type QuickBinding,
  type QuickFrame,
  type QuickPacket,
  quickSample,
  quickSender,
} from "./quickWire.ts";

// The latest host stamp is a lower bound at receipt. Never add a client
// clock offset, credit RTT to one seat or extrapolate across a lost link.
export function quickInput(view: QuickBinding, emit: (p: QuickPacket) => void) {
  const sender = quickSender(view);
  let grant: QuickFrame | undefined;
  let from = 0;
  let arrived = 0;
  let previous: QuickPacket | undefined;
  return {
    clock(frame: QuickFrame | undefined, sent: number, received: number) {
      if (!Number.isFinite(sent) || !Number.isFinite(received)) return;
      if (
        grant?.phase !== frame?.phase ||
        grant?.contest !== frame?.contest ||
        grant?.match !== frame?.match
      )
        previous = undefined;
      grant = frame;
      arrived = received;
      from = sent;
    },
    send(time: number, input: TravelInput, action?: QuickPacket["action"]) {
      if (!grant || time < arrived || time - arrived > 250 || view.seat === null) return false;
      const sample = quickSample(grant, from + (time - arrived));
      if (sample === undefined) return false;
      const tick = Math.max(previous?.tick ?? 0, sample);
      if (grant.phase === "make") {
        if (!action) return false;
        input = { axis: 0, jump: false };
      }
      if (
        !action &&
        previous &&
        tick - previous.tick < 7 &&
        previous.input.axis === input.axis &&
        previous.input.jump === input.jump &&
        !!previous.input.grip === !!input.grip
      )
        return false;
      const packet = sender(grant, tick, input, action);
      if (!packet) return false;
      previous = packet;
      emit(packet);
      return true;
    },
  };
}
