import { startTravel, type TravelInput } from "../matter/travel.ts";
import { ferry } from "./opening.ts";
import type { FerrySheet } from "./proof.ts";

export const countTicks = 90;
const neutral = () => Array.from({ length: 6 }, () => ({ axis: 0, jump: false, grip: false }));

function sample(inputs: readonly TravelInput[]) {
  if (inputs.length !== 6) throw new RangeError("Expected six input samples");
  return Array.from(inputs, ({ axis, jump, grip = false }) => {
    if (
      !Number.isFinite(axis) ||
      Math.abs(axis) > 1 ||
      typeof jump !== "boolean" ||
      typeof grip !== "boolean"
    )
      throw new RangeError("Invalid opening input");
    return { axis, jump, grip };
  });
}

// Count owns no advancing physics. Freeze only committed edits, never
// velocities, pressure switches, queued impulses or positions from Proof.
export function ferryStart(sheet: FerrySheet & { closed: boolean; pending: boolean }) {
  if (!sheet.closed || sheet.pending) throw new Error("Make has not settled");
  const revision = sheet.revision;
  const edits = structuredClone([...sheet.edits]);
  let remaining = countTicks;
  let held = neutral();
  let inputs = neutral();

  function read() {
    return {
      revision,
      remaining,
      tick: 0,
      edits: structuredClone(edits),
      riders: inputs.map(() => startTravel(ferry.from)),
      inputs: structuredClone(inputs),
    };
  }

  // During Run keep each inherited control suppressed until that control
  // is released. A fresh jump may coexist with a still-held direction.
  function controls(raw: readonly TravelInput[]) {
    if (remaining) throw new Error("Count is still active");
    const next = sample(raw);
    inputs = next.map(({ axis, jump, grip }, i) => {
      if (!axis) held[i].axis = 0;
      if (!jump) held[i].jump = false;
      if (!grip) held[i].grip = false;
      return {
        axis: held[i].axis ? 0 : axis,
        jump: jump && !held[i].jump,
        grip: grip && !held[i].grip,
      };
    });
    return structuredClone(inputs);
  }

  return {
    read,
    controls,
    step(raw: readonly TravelInput[] = neutral()) {
      if (remaining) {
        held = sample(raw);
        remaining--;
      } else controls(raw);
      return read();
    },
  };
}
