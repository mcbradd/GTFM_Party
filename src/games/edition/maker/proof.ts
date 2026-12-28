import { startTravel, type TravelInput } from "../matter/travel.ts";
import {
  type FerryPrint,
  ferry,
  ferryEffects,
  ferryExit,
  ferryRoute,
  ferryWorld,
} from "./opening.ts";

export type FerrySheet = { maker: number; revision: number; edits: readonly FerryPrint[] };

// Disposable public preview, isolated from the authority clock and Run.
// The maker can steer their own attempt. The five road demonstrations
// never sample an inspecting player's private cursor or draft.
export async function ferryProof(
  { maker, revision, edits }: FerrySheet,
  decks = ferry.decks,
  suggestedX = 49,
) {
  if (
    !Number.isInteger(maker) ||
    maker < 0 ||
    maker > 5 ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  )
    throw new Error("Invalid Proof");
  const field = await ferryWorld(structuredClone(edits), decks);
  const effects = ferryEffects({}, maker);
  const commands = Array.from({ length: 6 }, (_, seat) => ({ seat, dx: 0, dy: 0 }));
  const riders = commands.map(() => startTravel(ferry.from));
  const read = () => ({
    revision,
    tick: field.tick,
    riders: structuredClone(riders),
    consumed: !!effects.activation,
  });
  let closed = false;
  return {
    read,
    step(input?: TravelInput) {
      if (closed) throw new Error("Proof closed");
      if (field.tick < 2400) {
        field.step(commands, ({ seat }, _, surfaces) => {
          const current = riders[seat];
          if (ferryExit(current)) return current;
          const controls =
            seat === maker && input
              ? input
              : ferryRoute(current, seat === maker, edits[0]?.body.x ?? suggestedX);
          const next = effects.step(seat, current, controls, surfaces);
          riders[seat] = next;
          return next;
        });
        if (effects.contact) effects.resolve(riders, edits);
      }
      return read();
    },
    dispose() {
      closed = true;
      field.dispose();
    },
  };
}
