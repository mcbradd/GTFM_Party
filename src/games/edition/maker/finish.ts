import { raceScores } from "../../../core/raceScores.ts";
import { phaseTicks } from "../online/admission.ts";

export type QuickReceipt = Readonly<{
  kind: "receipt";
  mode: "quick";
  maker: number;
  ticks: readonly (number | null)[];
  points: readonly number[];
}>;

export function quickFinish(maker: number) {
  if (!Number.isInteger(maker) || maker < 0 || maker >= 6) throw new RangeError("Invalid maker");
  const ticks: (number | null)[] = Array(6).fill(null);
  let next = 0;
  let receipt: QuickReceipt | undefined;

  return {
    get ticks() {
      return ticks.slice();
    },
    get receipt() {
      return receipt;
    },
    // Accept only a complete authoritative post-step frame. Crossing is
    // nonexclusive. Close after recording all six flags, including tick 2399.
    capture(tick: number, exits: readonly boolean[]) {
      if (receipt || tick !== next || !Array.isArray(exits) || exits.length !== 6) return false;
      for (let i = 0; i < 6; i++) {
        if (!Object.hasOwn(exits, i) || typeof exits[i] !== "boolean") return false;
      }
      for (let i = 0; i < 6; i++) {
        if (exits[i] && ticks[i] === null) ticks[i] = tick;
      }
      next++;
      if (next < phaseTicks.run && ticks.includes(null)) return;
      receipt = Object.freeze({
        kind: "receipt",
        mode: "quick",
        maker,
        ticks: Object.freeze(ticks),
        points: Object.freeze(raceScores(maker, ticks)),
      });
      return receipt;
    },
  };
}
