import { raceScores } from "../../../core/raceScores.ts";
import { phaseTicks } from "../online/admission.ts";
import type { QuickReceipt } from "./finish.ts";

const seats = [0, 1, 2, 3, 4, 5];
export const resultTicks = 5 * 60;

// A remote C01 receipt is a claim. Copy the six ticks and recompute credit
// before retaining anything. Generated Race places never enter this ledger.
function verify(input: unknown, maker: number): QuickReceipt | undefined {
  if (
    !input ||
    typeof input !== "object" ||
    Object.getPrototypeOf(input) !== Object.prototype ||
    Object.keys(input).length !== 5 ||
    !["kind", "mode", "maker", "ticks", "points"].every((key) => Object.hasOwn(input, key))
  )
    return;
  const row = input as Record<string, unknown>;
  if (row.kind !== "receipt" || row.mode !== "quick" || row.maker !== maker) return;
  const { ticks, points } = row;
  if (!Array.isArray(ticks) || ticks.length !== 6 || !Array.isArray(points) || points.length !== 6)
    return;
  if (!seats.every((i) => Object.hasOwn(ticks, i) && Object.hasOwn(points, i))) return;
  const crossed = seats.map((i) => ticks[i]);
  if (!crossed.every((t) => t === null || (Number.isInteger(t) && t >= 0 && t < phaseTicks.run)))
    return;
  const credit = raceScores(maker, crossed);
  if (!credit.every((value, i) => points[i] === value)) return;
  return Object.freeze({
    kind: "receipt",
    mode: "quick",
    maker,
    ticks: Object.freeze(crossed),
    points: Object.freeze(credit),
  });
}

function arithmetic({ maker, ticks, points }: QuickReceipt, prior: readonly number[]) {
  return Object.freeze(
    seats.map((i) => {
      const before = prior[i];
      const makerDelta = i !== maker ? 0 : ticks[i] === null ? -5 : 1;
      return Object.freeze({
        before,
        beat: points[i] - makerDelta,
        makerDelta,
        points: points[i],
        after: before + points[i],
      });
    }),
  );
}

export function quickLedger(firstMatch = 1) {
  if (!Number.isSafeInteger(firstMatch) || firstMatch < 1 || firstMatch > 0xffffffff)
    throw Error("Invalid match");
  let match = firstMatch;
  let remaining = 0;
  const receipts: QuickReceipt[] = [];
  const rows: ReturnType<typeof arithmetic>[] = [];
  const totals = () => seats.map((i) => rows.at(-1)?.[i].after ?? 0);

  return {
    // Match is supplied by the enclosing authenticated contest, not the receipt.
    settle(current: number, input: unknown) {
      if (current !== match || remaining || receipts.length === seats.length) return false;
      const receipt = verify(input, receipts.length);
      if (!receipt) return false;
      rows.push(arithmetic(receipt, totals()));
      receipts.push(receipt);
      remaining = resultTicks;
      return true;
    },
    step() {
      if (!remaining) return false;
      remaining--;
      return true;
    },
    read() {
      const scores = totals();
      const ranks = scores.map((total) => 1 + scores.filter((other) => other > total).length);
      const complete = receipts.length === seats.length;
      return Object.freeze({
        match,
        remaining,
        nextMaker: complete ? null : receipts.length,
        receipts: Object.freeze(receipts.slice()),
        rows: Object.freeze(rows.slice()),
        totals: Object.freeze(scores),
        ranks: Object.freeze(ranks),
        winners: Object.freeze(complete ? seats.filter((i) => ranks[i] === 1) : []),
      });
    },
    rematch() {
      if (remaining || receipts.length !== seats.length) return false;
      match++;
      receipts.length = rows.length = 0;
      return true;
    },
  };
}
