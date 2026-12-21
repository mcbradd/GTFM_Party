import { hooks, toolNames, type Tool } from "./raceTools.ts";
import type { CoursePiece } from "./words.ts";

// Siblings with different timing but the same traversal mechanic spend
// one parent. Slots describe what fits together, not what is equivalent.
type Action = Tool | "tether" | "sprint" | "flight" | "conveyor" | "span";
const parent: Partial<Record<Action, Action>> = { climb: "tether", bounce: "spring" };

export function cycleChassis(piece: CoursePiece, noun: string) {
  return piece.nounFamily === "bike" || /(?:^|[ -])(?:bike|bicycle|motorcycle|ebike|motorbike|cycle|trike|tricycle|unicycle|bmx)$/.test(noun);
}

// Hybrids reserve every applicable parent, with the primary action first.
export function traversalFamilies(piece: CoursePiece, noun: string) {
  const families = new Set<Action>();
  const effect = (action: Action) => families.add(parent[action] ?? action);
  if (cycleChassis(piece, noun)) effect("pedal");
  if (hooks.includes(piece.name) || piece.art === "rope" || piece.climbPath === "cable" ||
      /(?:^| )(?:rope|tether|grapnel|harpoon)(?: |$)/.test(noun)) effect("tether");
  const tool = piece.fieldTool ?? toolNames.get(noun);
  if (tool) effect(tool);
  if (piece.thrust || piece.rocketMotor || piece.fieldTool === "thrust") effect("thrust");
  if ((piece.edible || piece.drinkable) && piece.pickupOnly) effect("sprint");
  if (piece.climbPath === "vertical" || piece.climbPath === "steps") effect("step");
  if (piece.noun === "boat" || (piece.waterRide && !piece.roadRide) ||
      /(?:boat|(?:^| )raft|canoe|kayak)$/.test(noun)) effect("ferry");
  if (!families.has("pedal") && piece.roadRide && !piece.waterRide && !piece.flying) effect("race");
  if (piece.flying && !piece.pickupOnly && piece.mountAction) effect("flight");
  if (piece.balloonLift) effect("lift");
  if (piece.fallSpeed && piece.pickupOnly) effect("glide");
  if (piece.hasWind || piece.art === "fan" || piece.nounFamily === "helicopter" ||
      piece.nounFamily === "drone" || /(?:^|[ -])(?:fan|rotor|propeller|turbine|airboat|hovercraft)(?:[ -]|$)/.test(noun))
    effect("fan");
  if (piece.launchSpeed || piece.bouncy) effect("spring");
  if (piece.hasBelt) effect("conveyor");
  if (piece.oneWay && !piece.climbPath && !piece.waterRide && !piece.roadRide &&
      !piece.hasBelt && !piece.bouncy && piece.w >= 320) effect("span");
  return families;
}
