import { manualSprayer, modeFor } from "./actions.ts";
import { firesLine, hooks, type Tool } from "./raceTools.ts";
import type { CoursePiece } from "./words.ts";

// Siblings with different timing but the same traversal mechanic spend
// one parent. Slots describe what fits together, not what is equivalent.
type Action =
  | Tool
  | "tether"
  | "grip"
  | "sprint"
  | "flight"
  | "conveyor"
  | "span"
  | "magnet"
  | "mount"
  | "face";
const parent: Partial<Record<Action, Action>> = { climb: "tether", bounce: "spring" };

export function cycleChassis(piece: CoursePiece, noun: string) {
  return (
    piece.nounFamily === "bike" ||
    /(?:^|[ -])(?:bike|bicycle|motorcycle|ebike|motorbike|cycle|trike|tricycle|unicycle|bmx)$/.test(
      noun,
    )
  );
}

// Hybrids reserve every applicable parent, with the primary action first.
export function traversalFamilies(piece: CoursePiece, noun: string, tool: Tool | undefined) {
  const families = new Set<Action>();
  const effect = (action: Action) => families.add(parent[action] ?? action);
  const mode = modeFor(piece);
  if (cycleChassis(piece, noun)) effect("pedal");
  // Wall kits spend the same grip as chalk. A loose line needs a separate
  // means of ascent to tie the far end and never provides grip on its own.
  const rig = hooks.includes(piece.name);
  if (piece.climbingChalk || tool === "climb" || (rig && !firesLine(piece.name))) effect("grip");
  if (
    rig ||
    piece.attachmentPoint === "Multiple" ||
    piece.art === "rope" ||
    piece.climbPath === "cable" ||
    /(?:^| )(?:rope|tether|grapnel|harpoon)(?: |$)/.test(noun)
  )
    effect("tether");
  if (tool) effect(tool);
  // Classify the resolved actions independently of the name. A build can
  // keep its original ability while gaining another from a modifier.
  if (piece.thrust || piece.rocketMotor) effect("thrust");
  if (manualSprayer(piece)) effect("waterjet");
  if (piece.hasMagnet) effect("magnet");
  if (piece.ballStyle === "tire") effect("roll");
  if ((piece.edible || piece.drinkable) && !piece.lootKind && !piece.lootContainer)
    effect("sprint");
  if (piece.climbPath === "vertical" || piece.climbPath === "steps") effect("step");
  if (piece.climbPath === "face" && mode === "Climb") effect("face");
  if (piece.noun === "boat" || piece.waterRide || /(?:boat|(?:^| )raft|canoe|kayak)$/.test(noun))
    effect("ferry");
  if (!families.has("pedal") && piece.roadRide) effect("race");
  if (piece.flying && (mode === "Ride" || mode === "Drive")) effect("flight");
  if (mode === "Ride" && !piece.flying && !piece.waterRide && !piece.roadRide) effect("mount");
  if (piece.balloonLift) effect("lift");
  if (piece.fallSpeed && piece.pickupOnly) effect("glide");
  if (
    piece.hasWind ||
    piece.art === "fan" ||
    piece.nounFamily === "helicopter" ||
    piece.nounFamily === "drone" ||
    /(?:^|[ -])(?:fan|rotor|propeller|turbine|airboat|hovercraft)(?:[ -]|$)/.test(noun)
  )
    effect("fan");
  if (piece.launchSpeed || piece.bouncy) effect("spring");
  if (piece.hasBelt) effect("conveyor");
  if (piece.oneWay && !piece.climbPath && !piece.waterRide && !piece.roadRide && piece.w >= 320)
    effect("span");
  return families;
}
