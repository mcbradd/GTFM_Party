import type { TravelInput } from "../matter/travel.ts";
import { onlineTransitTicks } from "../online/admission.ts";
import { type MakeAction, makeTurn } from "./edit.ts";
import { quickLedger } from "./ledger.ts";
import { ferryForMatch, ferryPrint, type pinFerry } from "./opening.ts";
import { ferryProof } from "./proof.ts";
import { ferryRun } from "./run.ts";
import type { RunAction } from "./stampBank.ts";
import { spentReason, type ToolUses, toolFor } from "./tools.ts";

export type FrameCommand = {
  seat: number;
  seq: number;
  input: TravelInput;
  action?: MakeAction | RunAction;
};
export type Phase = "make" | "count" | "run" | "result" | "complete";
export type Boundary = { match: number; contest: number; phase: Phase; tick: number };
export type PersonalReply = {
  seat: number;
  seq: number;
  reason: string;
  winner?: { seat: number; seq: number };
};
export function sameBoundary(a: Boundary, b: Boundary) {
  return a.match === b.match && a.contest === b.contest && a.phase === b.phase && a.tick === b.tick;
}
const seats = [0, 1, 2, 3, 4, 5];
function ordered(commands: readonly FrameCommand[], at: Boundary) {
  const samples = seats.map<TravelInput>(() => ({ axis: 0, jump: false }));
  const seen = new Set<number>();
  for (const { seat, seq, input, action } of commands) {
    if (
      !seats.includes(seat) ||
      seen.has(seat) ||
      !Number.isInteger(seq) ||
      seq < 1 ||
      seq > 0xffffffff ||
      !Number.isFinite(input.axis) ||
      Math.abs(input.axis) > 1 ||
      typeof input.jump !== "boolean" ||
      (input.grip !== undefined && typeof input.grip !== "boolean") ||
      at.phase === "result"
    )
      throw Error("Invalid seat sample");
    if (
      action !== undefined &&
      !(
        at.phase === "make" &&
        seat === at.contest &&
        (typeof action === "string" || !("lift" in action))
      ) &&
      !(at.phase === "run" && typeof action === "object")
    )
      throw Error("Invalid action phase");
    seen.add(seat);
    samples[seat] = input;
  }
  return samples;
}

// One ordered, sealed boundary. Network custody, arrival time and replay
// checks precede this reducer. No browser wall clock drives the simulation.
export function quickRotation(base: Awaited<ReturnType<typeof pinFerry>>, firstMatch = 1) {
  const ledger = quickLedger(firstMatch);
  let match = firstMatch,
    contest = 0,
    tick = 0;
  let phase: Phase = "make";
  const cursor = (): Boundary => ({ match, contest, tick, phase });
  let stage = ferryForMatch(base, match);
  // Shared by all six turns. Proof, inspection and undo never claim an activation.
  let uses: ToolUses = {};
  const opening = (maker: number) => {
    const inspect = ferryPrint(stage);
    return makeTurn<import("../matter/solver.ts").Box>(
      maker,
      0,
      (stamp, edits) =>
        spentReason(stamp.phrase, uses) ??
        (edits.length
          ? toolFor(edits[0].stamp.phrase) === "spring"
            ? "Spring already placed"
            : "Tool already placed"
          : inspect(stamp, edits)),
      { proof: true },
    );
  };
  let turn = opening(0);
  let proof: Awaited<ReturnType<typeof ferryProof>> | undefined;
  let run: Awaited<ReturnType<typeof ferryRun>> | undefined;
  let busy = false,
    stopped = false;

  function stopProof() {
    proof?.dispose();
    proof = undefined;
  }
  function dispose() {
    stopped = true;
    stopProof();
    run?.dispose();
    run = undefined;
  }
  function begin(maker: number) {
    run?.dispose();
    run = undefined;
    contest = maker;
    tick = 0;
    phase = "make";
    turn = opening(maker);
  }
  async function make(commands: readonly FrameCommand[], replies: PersonalReply[]) {
    // Re-apply an already admitted decision in its original slot. The
    // marker closes at tick end + the same twelve transit ticks for all.
    const stamp = commands.find((c) => c.action !== undefined);
    const boundary = tick + onlineTransitTicks;
    const status = stamp
      ? turn.request(stamp.seat, tick, (boundary * 1000) / 60, stamp.action as MakeAction)
      : undefined;
    const decision = turn.advance(((boundary + 1) * 1000) / 60);
    if (stamp)
      replies.push({ seat: stamp.seat, seq: stamp.seq, reason: decision ?? status ?? "invalid" });
    const sheet = turn.read();
    if (!sheet.proof || sheet.closed) stopProof();
    if (sheet.closed) {
      run = await ferryRun(stage, sheet, contest, uses);
      tick = 0;
      phase = "count";
      return;
    }
    if (sheet.proof) {
      proof ??= await ferryProof(sheet, stage.decks, stage.suggestedX);
      proof.step();
    }
    tick++;
  }
  async function race(
    samples: TravelInput[],
    commands: readonly FrameCommand[],
    replies: PersonalReply[],
  ) {
    if (!run) throw Error("Run missing");
    for (const { seat, seq, action } of commands) {
      if (!action) continue;
      const status = run.request(seat, seq, action as RunAction);
      if (status !== "pending") replies.push({ seat, seq, reason: status });
    }
    const outcome = await run.step(samples);
    for (const { seat, seq } of outcome.accepted) replies.push({ seat, seq, reason: "accepted" });
    replies.push(...outcome.refused);
    const state = run.read();
    tick++;
    if (phase === "count" && !state.remaining) {
      phase = "run";
      tick = 0;
    }
    if (state.receipt) {
      if (!ledger.settle(match, state.receipt)) throw Error("Rejected result");
      tick = 0;
      phase = "result";
    }
  }
  function result() {
    if (!ledger.step()) throw Error("Result already settled");
    tick++;
    const { remaining, nextMaker } = ledger.read();
    if (remaining) return;
    if (nextMaker === null) {
      phase = "complete";
      tick = 0;
    } else begin(nextMaker);
  }
  return {
    cursor,
    suggestedX: () => stage.suggestedX,
    read: () => ({
      ...cursor(),
      springUser: uses.spring,
      uses: { ...uses },
      sheet: turn.read(),
      proof: proof?.read(),
      run: run?.read(),
      ledger: ledger.read(),
    }),
    async step(at: Boundary, commands: readonly FrameCommand[]) {
      if (stopped || busy || phase === "complete" || !sameBoundary(at, cursor()))
        throw Error("Stale boundary");
      const samples = ordered(commands, at);
      const replies: PersonalReply[] = [];
      busy = true;
      try {
        if (phase === "make") await make(commands, replies);
        else if (phase === "result") result();
        else await race(samples, commands, replies);
        if (stopped) throw Error("Disposed");
        return replies;
      } catch (error) {
        dispose();
        throw error;
      } finally {
        busy = false;
      }
    },
    rematch() {
      if (stopped || busy || phase !== "complete" || !ledger.rematch()) return false;
      uses = {};
      match++;
      stage = ferryForMatch(base, match);
      begin(0);
      return true;
    },
    dispose,
  };
}
export type Rotation = ReturnType<typeof quickRotation>;
export type QuickView = ReturnType<Rotation["read"]>;
