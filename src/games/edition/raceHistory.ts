import { raceSeconds, roomSeedCount } from "./terrain";
// Only completed rounds belong to this browser history entry. Never put
// player assignments or results in a shared course URL.
export type RoundRecord = {
  url: string;
  finishes: (number | null)[];
  missed: string[];
};
type Checkpoint = {
  url: string;
  rematches: number;
  roomSeed?: number;
  controls: string[];
  rounds: RoundRecord[];
};

function six(list: unknown): list is unknown[] {
  return Array.isArray(list) && list.length === 6 && Object.keys(list).length === 6;
}
function validRound(round: RoundRecord) {
  return (
    typeof round?.url === "string" &&
    round.url.length < 9000 &&
    round.url.startsWith(location.origin + location.pathname + "#race=") &&
    six(round.finishes) &&
    round.finishes.every(
      (t) => t === null || (Number.isInteger(t) && t > 0 && t <= raceSeconds * 120),
    ) &&
    six(round.missed) &&
    round.missed.every((m) =>
      [
        "flag",
        "switch",
        "parcel",
        "switch + parcel",
        "snacks",
        "switch + snacks",
        "parcel + snacks",
        "switch + parcel + snacks",
      ].includes(m),
    )
  );
}

export function readMatch(): Checkpoint | undefined {
  try {
    const saved: Checkpoint = history.state?.sixSeatMatch;
    if (
      saved?.url !== location.href ||
      !Number.isSafeInteger(saved.rematches) ||
      saved.rematches < 0 ||
      (saved.roomSeed !== undefined &&
        (!Number.isInteger(saved.roomSeed) ||
          saved.roomSeed < 0 ||
          saved.roomSeed >= roomSeedCount)) ||
      !Array.isArray(saved.rounds) ||
      saved.rounds.length < 1 ||
      saved.rounds.length > 6 ||
      !Array.from(saved.rounds).every(validRound) ||
      !six(saved.controls)
    )
      return;
    const pads = new Set<string>();
    for (const [seat, control] of saved.controls.entries()) {
      if (
        (seat === 0 && control === "WASD") ||
        (seat === 1 && control === "Arrows") ||
        (seat > 0 && control === "CPU")
      )
        continue;
      if (
        typeof control !== "string" ||
        !/^Pad [1-9][0-9]{0,3}$/.test(control) ||
        pads.has(control)
      )
        return;
      pads.add(control);
    }
    return saved;
  } catch {
    return;
  }
}

export function checkpoint(
  rounds: RoundRecord[],
  controls: string[],
  rematches: number,
  roomSeed: number,
) {
  try {
    const state = { ...history.state };
    if (rounds.length)
      state.sixSeatMatch = { url: location.href, rounds, controls, rematches, roomSeed };
    else delete state.sixSeatMatch;
    history.replaceState(state, "");
  } catch {
    // Match play continues when the browser restricts history writes.
  }
}
