import type { EventFrame } from "./events.ts";

type Phase = Pick<EventFrame, "phase" | "round">;
export const heartbeatMs = 500;
export const seatHoldMs = 15000;
const silenceMs = 2000;
const generation = (value: number) => Number.isInteger(value) && value > 0 && value <= 0xffff_ffff;
export const seatToken = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{32}$/.test(value);

// One private authority per admitted human guest in Race. Zero means CPU
// control of the same racer. Neither handoff resets the racer, clock, claims
// or scores. Only changes of controller request a neutral input boundary.
export function guestSeat(seat: number, membership: number, token: string | undefined) {
  if (!Number.isInteger(seat) || seat < 1 || seat > 5 || !generation(membership)) return;
  let controller = membership;
  let latest = membership;
  let returning = false;
  let synchronized = false;
  let until = 0;
  let turn = -1;
  let heard = 0;
  let clock = 0;

  // All times and the current phase come from the host, never a packet.
  function advance(now: number) {
    if (!Number.isFinite(now) || now < clock) return false;
    clock = now;
    return true;
  }

  function handoff(owner: number) {
    controller = owner;
    returning = synchronized = false;
    turn = -1;
    return { seat, membership: owner, clearInputs: true };
  }

  function cover(now: number, departed: boolean) {
    if (departed) token = undefined;
    until = now + seatHoldMs;
    return handoff(0);
  }

  return {
    get controller() {
      return controller;
    },
    // Poll on the shared simulation boundary. Only fresh, validated traffic
    // on the current wire can renew a seat. Timeout wins at exact equality.
    sample(frame: Phase, now: number, sender?: number) {
      if (!controller || !advance(now)) return;
      if (frame.phase !== "race") {
        turn = -1;
        return;
      }
      if (turn !== frame.round) {
        turn = frame.round;
        heard = now;
      }
      if (now - heard >= silenceMs) return cover(now, false);
      if (sender === controller) heard = now;
    },
    disconnect(sender: number, now: number, departed = false) {
      if (sender !== latest || !advance(now)) return;
      if (controller) return cover(now, departed);
      // A failed replay cannot extend the original reservation.
      if (returning) {
        if (departed) token = undefined;
        returning = synchronized = false;
      }
    },
    // Admission reserves a single new wire, not input permission. Check
    // expiry at entry so a long valid replay can still finish afterwards.
    claim(key: unknown, member: number, now: number) {
      if (
        controller ||
        returning ||
        !advance(now) ||
        now >= until ||
        !seatToken(key) ||
        key !== token ||
        !generation(member) ||
        member <= latest
      )
        return false;
      latest = member;
      returning = true;
      return true;
    },
    caughtUp(member: number) {
      if (!returning || member !== latest || synchronized) return false;
      synchronized = true;
      return true;
    },
    // Resume confirms the round and phase actually shown to this player.
    // A result handback affects only future input, never a settled finish.
    resume(member: number, shown: Phase, current: Phase, replacement: string, now: number) {
      if (
        !synchronized ||
        member !== latest ||
        !seatToken(replacement) ||
        replacement === token ||
        shown.round !== current.round ||
        shown.phase !== current.phase ||
        current.phase === "build" ||
        !advance(now)
      )
        return;
      token = replacement;
      const change = handoff(member);
      if (current.phase === "race") {
        turn = current.round;
        heard = now;
      }
      return change;
    },
  };
}
