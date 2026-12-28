import type { TravelInput } from "../matter/travel.ts";
import { quickFinish } from "./finish.ts";
import { ferryEffects, ferryExit, ferryWorld, type pinFerry } from "./opening.ts";
import { ferryPlacement, type RunResult } from "./placement.ts";
import type { RunAction } from "./stampBank.ts";
import { countTicks, ferryStart } from "./start.ts";
import { spentReason, type ToolUses } from "./tools.ts";

// The authority feeds one complete, sealed six-seat input sample per step.
// Count never steps the world. Disconnected, idle or finished seats keep
// their own coordinates and cannot donate a jump or a stamp to a rival.
export async function ferryRun(
  stage: Awaited<ReturnType<typeof pinFerry>>,
  sheet: Parameters<typeof ferryStart>[0],
  contest: number,
  uses: ToolUses = {},
) {
  if (
    sheet.edits.length > 1 ||
    (sheet.edits.length && spentReason(sheet.edits[0].stamp.phrase, uses))
  )
    throw new RangeError("Unavailable opening tool");
  const start = ferryStart(sheet);
  const bank = ferryPlacement(stage, sheet, contest, true);
  let field = await ferryWorld(bank.read().edits, stage.decks);
  let remaining = countTicks;
  let tick = 0;
  let busy = false,
    stopped = false;
  const riders = start.read().riders;
  const effects = ferryEffects(uses, contest);
  const finished = riders.map(() => false);
  const motions = riders.map((_, seat) => ({ seat, dx: 0, dy: 0 }));
  const finish = quickFinish(sheet.maker);
  const closed = () => stopped || !!finish.receipt;
  function dispose() {
    if (!stopped) field.dispose();
    stopped = true;
  }

  return {
    read() {
      const layout = bank.read();
      return {
        remaining,
        tick,
        closed: closed(),
        receipt: finish.receipt,
        ticks: finish.ticks,
        riders: structuredClone(riders),
        finished: [...finished],
        ...layout,
        // A receipt stays inspectable without returning the tool to play.
        ...(effects.activation
          ? { edits: [], spentPrint: layout.edits[0], activation: { ...effects.activation } }
          : {}),
      };
    },
    request(seat: number, seq: number, action: RunAction) {
      if (remaining || closed() || busy || finished[seat]) return "closed";
      if (action && typeof action === "object" && "phrase" in action) {
        const reason = spentReason(action.phrase, uses);
        if (reason) return reason;
      }
      if (effects.activation) return "Tool already used this turn";
      return bank.request(seat, seq, tick, action);
    },
    async step(raw: readonly TravelInput[]): Promise<RunResult> {
      if (closed() || busy) throw Error("Inactive or overlapping Run step");
      if (remaining) {
        remaining = start.step(raw).remaining;
        return { accepted: [], refused: [] };
      }
      const controls = start.controls(raw);
      busy = true;
      try {
        // Keep a single in-flight boundary even when no asynchronous
        // collider rebuild is needed. Consume only the captured controls.
        await Promise.resolve();
        if (stopped) throw Error("Run disposed");
        const outcome = bank.advance(tick, riders, finished);
        if (outcome.accepted.length) {
          // This opening has fixed decks and tools only. Replace exactly
          // those colliders, keeping unquantized rider motion and support IDs.
          const replaced = await ferryWorld(bank.read().edits, stage.decks);
          if (stopped) {
            replaced.dispose();
            throw Error("Run disposed");
          }
          field.dispose();
          field = replaced;
        }

        field.step(motions, ({ seat }, _, surfaces) => {
          const rider = riders[seat];
          if (finished[seat]) return rider;
          const next = effects.step(seat, rider, controls[seat], surfaces);
          riders[seat] = next;
          return next;
        });
        if (effects.contact && effects.resolve(riders, bank.read().edits)) {
          const empty = await ferryWorld([], stage.decks);
          if (stopped) {
            empty.dispose();
            throw Error("Run disposed");
          }
          field.dispose();
          field = empty;
        }
        for (const { seat } of motions) finished[seat] ||= ferryExit(riders[seat]);
        if (finish.capture(tick, finished) === false) throw Error("Nonconsecutive exit frame");
        tick++;
        return outcome;
      } catch (error) {
        dispose();
        throw error;
      } finally {
        busy = false;
      }
    },
    dispose,
  };
}
