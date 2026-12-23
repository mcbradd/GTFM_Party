import { isDeepStrictEqual as equal } from "node:util";

// Conformance oracle for the published examples only. Never admit network packets here.
type Example = Record<string, unknown>;
const uint = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const seat = (value: unknown) => uint(value) && value < 6;

function receipt(row: Example) {
  const { mode, ticks } = row;
  if (!Array.isArray(ticks) || ticks.length !== 6 || !ticks.every((t) => t === null || uint(t))) {
    return "tick";
  }
  const arrivals = ticks.filter((t) => t !== null);
  if (mode === "race") {
    if ("maker" in row || "points" in row) return "wrong-mode";
    const first = Math.min(...arrivals);
    if (!arrivals.length || Math.max(...arrivals) > 2 * first) return "tick";
    const end = arrivals.length === 6 ? Math.max(...arrivals) : 2 * first;
    if (row.deadline !== end) return "deadline";
    const places = ticks.map((t) => (t === null ? null : 1 + arrivals.filter((x) => x < t).length));
    return equal(places, row.places) ? "accept" : "credit";
  }
  if (mode !== "quick" || !seat(row.maker) || "places" in row || "deadline" in row) {
    return "wrong-mode";
  }
  if (arrivals.some((t) => t >= 2400)) return "tick";
  const points = ticks.map((t, i) => {
    if (t === null) return row.maker === i ? -5 : 0;
    return 6 - arrivals.filter((x) => x <= t).length + Number(row.maker === i);
  });
  return equal(points, row.points) ? "accept" : "credit";
}

export function validateExample(row: Example) {
  switch (row.kind) {
    case "route": {
      const pattern = row.mode === "sandbox" ? /^\d{4}$/ : /^[A-Z]{6}$/;
      if (row.mode !== "sandbox" && row.mode !== "race") return "wrong-mode";
      return typeof row.code === "string" && pattern.test(row.code) ? "accept" : "code";
    }
    case "settings":
      if (row.phase !== "lobby" || row.seat !== 0) return "forbidden";
      return typeof row.shareItems === "boolean" && uint(row.mapSeed) && row.mapSeed < 393216
        ? "accept"
        : "settings";
    case "session":
      if (row.protocol !== 1) return "version";
      if (row.mode !== "quick" || !uint(row.epoch) || row.round !== 1 || !uint(row.seed))
        return "session";
      return equal(row.seats, [0, 1, 2, 3, 4, 5]) ? "accept" : "roster";
    case "event":
      if (!seat(row.seat)) return "seat";
      if (row.mode !== "quick" || row.action !== "claim" || !row.target) return "action";
      if (!uint(row.epoch) || row.epoch !== row.currentEpoch) return "stale";
      if (!uint(row.tick) || row.tick >= 2400) return "tick";
      if (!uint(row.seq) || !uint(row.last)) return "sequence";
      if (row.seq <= row.last) return "duplicate";
      return row.seq === row.last + 1 ? "accept" : "gap";
    case "receipt":
      return receipt(row);
    case "content":
      return row.source === "original" &&
        row.sense === "drum" &&
        equal(row.traits, ["floating", "noisy"]) &&
        equal(row.onContact, ["support", "wake"]) &&
        equal(row.withoutNoise, ["support"])
        ? "accept"
        : "no-contrast";
    default:
      return "unknown";
  }
}
