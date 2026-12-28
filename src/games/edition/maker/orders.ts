import { quickWindow } from "../online/admission.ts";
import type { QuickCommand, QuickFrame } from "../online/quickWire.ts";
import { isCourseProfile } from "../terrain.ts";
import { cpuMake, cpuRunner, earlyBoost, offshoreSpring } from "./cpu.ts";
import { ferryRoute, type pinFerry } from "./opening.ts";
import { type Boundary, type FrameCommand, quickRotation } from "./rotation.ts";
import { countTicks } from "./start.ts";
import { remainingTools, toolFor } from "./tools.ts";

const seats = [0, 1, 2, 3, 4, 5];
// Rows are turns and columns are seats. Each row, column and the maker
// diagonal uses each policy once. Adding seat and turn modulo six used
// to count the maker twice, leaving only three policies on the diagonal.
const rotationStyles = [
  [0, 1, 2, 3, 4, 5],
  [5, 2, 1, 4, 0, 3],
  [2, 3, 4, 1, 5, 0],
  [3, 4, 0, 5, 1, 2],
  [1, 0, 5, 2, 3, 4],
  [4, 5, 3, 0, 2, 1],
] as const;
export function cpuStyle(seed: number, match: number, contest: number, seat: number) {
  return (rotationStyles[contest][seat] + seed + match - 1) % 6;
}
const still = () => ({ axis: 0, jump: false });
const changes = (a: Boundary, b: Boundary) =>
  a.phase !== b.phase || a.match !== b.match || a.contest !== b.contest;

// Commands have already passed the connection-specific G27c envelope.
// Buffer only actual inputs. Keep a single outstanding stamp per player.
// Arrival and phase deadlines are always on the authority's monotonic clock.
export function quickOrders(
  stage: Awaited<ReturnType<typeof pinFerry>>,
  seed: number,
  humans: readonly number[],
  startMs: number,
) {
  if (
    !isCourseProfile(seed) ||
    !humans.every((s) => seats.includes(s)) ||
    new Set(humans).size !== humans.length ||
    !quickWindow("make", startMs)
  )
    throw Error("Invalid Quick opening");
  const rotation = quickRotation(stage);
  const covered = seats.map((seat) => !humans.includes(seat));
  // Learn from accepted public placements and settled finishes only.
  const offshore = new Set<number>();
  let learned = false;
  let previous: ReturnType<typeof earlyBoost>;
  const boosts: (ReturnType<typeof earlyBoost> | null)[] = seats.map(() => undefined);
  const runners = seats.map(cpuRunner);
  const held = seats.map(still);
  const last = seats.map(() => -1);
  const queue = seats.map(() => new Map<number, QuickCommand>());
  const pending = new Set<number>();
  let sealing = -1;
  let busy = false;
  let at = rotation.cursor();
  let origin = startMs;

  function clear(seat: number) {
    runners[seat] = cpuRunner();
    queue[seat].clear();
    pending.delete(seat);
    held[seat] = still();
    last[seat] = -1;
  }
  function frame(): QuickFrame | undefined {
    const { phase, match, contest, tick } = at;
    if (phase === "result" || phase === "complete") return;
    return { phase, match, contest, seed, startMs: origin, through: Math.max(tick - 1, sealing) };
  }
  function windowFor(f: QuickFrame) {
    return quickWindow(f.phase === "count" ? "run" : f.phase, f.startMs);
  }
  function due() {
    const f = frame();
    if (!f) return at.phase === "complete" ? Infinity : origin + ((at.tick + 1) * 1000) / 60;
    return windowFor(f)?.cutoff(at.tick) ?? Infinity;
  }
  function submit(grant: QuickFrame | undefined, command: QuickCommand, receivedMs: number) {
    const f = frame();
    const { seat, tick, action } = command;
    if (
      !grant ||
      !f ||
      grant.seed !== seed ||
      grant.match !== f.match ||
      grant.contest !== f.contest ||
      grant.phase !== f.phase ||
      grant.startMs !== origin ||
      !seats.includes(seat) ||
      covered[seat] ||
      tick < at.tick ||
      tick <= sealing ||
      (f.phase === "count" && tick >= countTicks)
    )
      return "closed";
    const status = windowFor(f)?.admit(seat, tick, receivedMs);
    if (status !== "admit") return status ?? "invalid";
    if (action !== undefined) {
      if (f.phase === "make" && seat !== at.contest) return "maker";
      if (f.phase === "count") return "invalid";
      if (pending.has(seat)) return "busy";
    }
    const batch = queue[seat];
    const earlier = batch.get(tick);
    if (!earlier && batch.size >= 32) return "busy";
    if (action !== undefined) pending.add(seat);
    // A newer directional sample in the same tick cannot erase a press.
    if (earlier?.input.jump) command = { ...command, input: { ...command.input, jump: true } };
    if (earlier?.action !== undefined) earlier.input = { ...command.input };
    else batch.set(tick, structuredClone(command));
    return "pending";
  }
  function commands(now: Boundary) {
    const samples: FrameCommand[] = [];
    const sourceSeq = new Map<number, number>();
    if (now.phase === "result") return { samples, sourceSeq };
    const state = covered.some(Boolean) ? rotation.read() : undefined;
    if (now.phase === "run" && state?.run) {
      // Keep a retreat and second run-up distinct from the opening jump.
      for (const i of seats) {
        if (boosts[i] !== undefined) continue;
        const rider = state.run.riders[i];
        boosts[i] = rider.vx < 0 ? null : earlyBoost(state.run, rider);
      }
    }
    for (const seat of seats) {
      const tick = now.tick;
      // Canonical event identity belongs to the sealed simulation tick.
      // Private channel sequences may change during CPU substitution.
      const seq = tick + 1;
      if (covered[seat] && state) {
        const style = cpuStyle(seed, now.match, now.contest, seat);
        if (now.phase === "make" && seat === now.contest) {
          // Retain every maker's decision even when earlier turns spent
          // the spring. CPU choices only see the shared public inventory.
          const options = remainingTools(state.uses);
          const pick = options[style % options.length];
          const action = state.sheet.edits.length
            ? tick >= 144
              ? "go"
              : undefined
            : state.springUser !== undefined
              ? !pick || tick >= 144
                ? ("go" as const)
                : tick === 72
                  ? { phrase: pick, x: rotation.suggestedX() * 1024, y: 25.5 * 1024, turn: 0 }
                  : undefined
              : cpuMake(seat, tick, state.sheet, state.proof, style, rotation.suggestedX());
          if (action) samples.push({ seat, seq, input: still(), action });
        } else if (now.phase === "run" && state.run) {
          const printed = state.run.edits[0];
          const tool = toolFor(printed?.stamp.phrase);
          if (
            state.run.activation ||
            (tool && tool !== "spring") ||
            (!printed && state.springUser !== undefined)
          ) {
            const rider = state.run.riders[seat];
            const approach = !!printed && style !== 3;
            samples.push({ seat, seq, input: ferryRoute(rider, approach, printed?.body.x) });
            continue;
          }
          const move = {
            seat,
            seq,
            ...runners[seat](
              seat,
              state.run,
              style,
              now.contest,
              learned,
              previous,
              rotation.suggestedX(),
            ),
          };
          if (state.run.edits.length) delete move.action;
          samples.push(move);
        }
        continue;
      }
      const row = queue[seat].get(tick);
      if (row) {
        queue[seat].delete(tick);
        held[seat] = row.input;
        last[seat] = tick;
        if (row.action !== undefined) {
          sourceSeq.set(seat, row.seq);
          pending.delete(seat);
        }
      }
      if (now.phase === "make" && row?.action === undefined) continue;
      if (tick - last[seat] > 15) held[seat] = still();
      samples.push({
        seat,
        seq,
        input: held[seat],
        ...(row?.action === undefined ? {} : { action: row.action }),
      });
    }
    return { samples, sourceSeq };
  }
  return {
    read: rotation.read,
    cursor: rotation.cursor,
    reveal(ms: number) {
      if (busy || at.phase !== "result" || at.tick || !Number.isFinite(ms)) return false;
      origin = Math.max(origin, ms);
      return true;
    },
    frame,
    due,
    submit,
    cover(seat: number, value: boolean) {
      if (!humans.includes(seat)) return false;
      if (covered[seat] !== value) {
        clear(seat);
        covered[seat] = value;
      }
      return true;
    },
    async advance(now: number) {
      const next = due();
      if (busy || !Number.isFinite(now) || now < next) return;
      busy = true;
      const before = at;
      sealing = before.tick;
      try {
        const { samples, sourceSeq } = commands(before);
        const decisions = await rotation.step(before, samples);
        const replies = decisions.flatMap((reply) => {
          const seq = sourceSeq.get(reply.seat);
          return seq === undefined ? [] : [{ ...reply, seq }];
        });
        at = rotation.cursor();
        if (changes(before, at)) {
          origin = next;
          for (const seat of seats) {
            for (const command of queue[seat].values())
              if (command.action !== undefined)
                replies.push({ seat, seq: command.seq, reason: "closed" });
            // Preserve held controls from Count until the player's next
            // release. The run start also rejects pre-fired actions.
            const carry = held[seat];
            clear(seat);
            if (before.phase === "count" && at.phase === "run") held[seat] = carry;
          }
        }
        // Only accepted public actions may reach another browser.
        // A private refusal does not change movement or spend a stamp.
        const applied = samples.map(({ seat, seq, input, action }) => {
          const reason = decisions.find((r) => r.seat === seat)?.reason;
          const expected =
            typeof action === "string" ? (action === "undo" ? "undone" : action) : "accepted";
          return action !== undefined && reason === expected
            ? { seat, seq, input, action }
            : { seat, seq, input };
        });
        if (before.phase === "run") {
          for (const sample of applied) {
            if ("action" in sample) {
              const a = sample.action;
              if (typeof a === "object" && "phrase" in a && offshoreSpring(a))
                offshore.add(sample.seat);
            }
          }
          if (at.phase === "result") {
            const ticks = rotation.read().run?.receipt?.ticks;
            if (ticks) {
              const first = Math.min(...ticks.map((t) => t ?? Infinity));
              // In a tie, choose the first takeoff along the route, independent of seat order.
              let earliest: typeof previous;
              for (const i of seats) {
                const pad = boosts[i];
                if (
                  pad &&
                  ticks[i] === first &&
                  (!earliest || pad.x < earliest.x || (pad.x === earliest.x && pad.y < earliest.y))
                )
                  earliest = pad;
              }
              if (earliest) previous = earliest;
              learned ||= [...offshore].some((i) => ticks[i] === first);
            }
            boosts.fill(undefined);
            offshore.clear();
          }
        }
        return { at: before, commands: applied, replies };
      } finally {
        sealing = -1;
        busy = false;
      }
    },
    rematch(ms: number) {
      if (!Number.isFinite(ms) || ms < origin || busy || !rotation.rematch()) return false;
      at = rotation.cursor();
      origin = ms;
      learned = false;
      previous = undefined;
      boosts.fill(undefined);
      offshore.clear();
      seats.forEach(clear);
      return true;
    },
    dispose: rotation.dispose,
  };
}
export type QuickOrders = ReturnType<typeof quickOrders>;
