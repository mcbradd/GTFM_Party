import type { Idea, Prop, Point } from "./river";

export function isEscalator(item: Idea) {
  return item.art === "escalator" || item.attachedSteps === "escalator";
}

export function modeFor(item: Idea) {
  if (item.pickupOnly || (item.climbPath === "cable" && item.broken)) return;
  // Board first, then operate a shared effect with the secondary action.
  // A closed entrance still needs to be opened before anyone can climb.
  if (item.doorway || item.trigger === "device")
    return item.climbPath && (!item.doorway || item.passage) ? "Climb" : undefined;
  if (!item.fixed && !item.sleeping && !item.unrideable) {
    if (item.mountAction === "Ride") return "Ride";
    if (
      item.roadRide ||
      ((item.flying || item.waterRide) && (item.wheels || item.mountAction === "Drive"))
    )
      return "Drive";
  }
  if (item.climbPath) return "Climb";
}

export function transport(piece: Idea) {
  const mode = modeFor(piece);
  return mode === "Drive" || mode === "Ride";
}

export type Mode = {
  kind: "Drive" | "Climb" | "Ride";
  item: Prop;
  progress: number;
  slideSpeed?: number;
  holdY?: number;
  loadSide?: number;
  side: number;
};

export function manualSprayer(item: Idea) {
  return (
    item.art === "extinguisher" &&
    !item.pickupOnly &&
    !!item.spray &&
    !item.trigger &&
    !modeFor(item)
  );
}

// Board first. Once aboard, the secondary control operates the motor.
// Riding, carrying, standing and climbing are movement. Passive scenery
// and checkpoints can serve all six seats without firing an action.
export function activationKind(item: Idea): "once" | "passive" | "toggle" {
  if (item.climbingChalk) return "passive";
  if (manualSprayer(item) || (item.pickupOnly && !item.keyType &&
      !item.lootKind && !item.lootContainer)) return "once";
  if (item.courseControl === "plate") return "passive";
  if (item.trigger || item.courseControl || item.liftRate) return "toggle";
  return "passive";
}

export function actionLabel(item: Idea, secondary = false) {
  const mode = !secondary && modeFor(item);
  if (mode === "Climb" && item.climbPath === "cable") return "Zip";
  if (mode === "Climb" && item.slideRate) return "Slide";
  if (mode && item.liftRate) return "Ride lift";
  if (mode) return mode;
  if (manualSprayer(item)) return "Spray";
  if (item.pickupOnly) {
    if (item.lootKind) return "Collect";
    if (item.lootContainer) return item.locked ? "Unlock" : "Open";
    if (item.keyType) return item.rewards ? "Take keys" : "Take key";
    if (item.drinkable) return "Drink";
    if (item.edible) return "Eat";
    if (item.thrust) return "Equip";
    if (item.balloonLift) return "Lift";
    return item.fallSpeed ? "Pack" : "Use";
  }
  if (item.art === "hearth") return item.switchedOff ? "Light" : "Put out";
  if (item.art === "drawbridge") return item.switchedOff ? "Raise" : "Lower";
  if (item.doorway && item.locked) return item.switchedOff ? "Unlock" : "Lock";
  if (item.doorway) return item.switchedOff ? "Open" : "Close";
  if (item.courseControl === "button") return "Press";
  if (item.courseControl === "lever") return "Flip";
  if (item.instrument) return item.switchedOff ? "Play" : "Stop";
  return item.switchedOff ? "Start" : "Stop";
}

// Leave ten units of footing at either end of the climb.
export function stepOffset(width: number, progress: number) {
  return (progress - 0.5) * (width - 20);
}

// Motor speed along the incline, projected onto the vertical climbing axis.
// Keep even a fast escalator slow enough to walk against it.
export function stairLift(item: Idea) {
  if (!isEscalator(item) || !item.friction || (item.doorway && !item.passage)) return 0;
  const vertical = (item.conveyor * item.h) / Math.hypot(item.w - 20, item.h);
  return Math.max(-125, Math.min(125, vertical));
}

// Project one turn onto the side view for both the treads and the climber.
export function spiralOffset(width: number, progress: number) {
  return -Math.sin(progress * 2 * Math.PI) * width * 0.32;
}

// The handholds and racer follow the same route from either edge to the roof.
export function faceOffset(width: number, progress: number) {
  const edge = width * 0.48;
  return Math.max(0, edge - Math.min(54, edge) * progress);
}

// Use the same path for placement, the climber and the parcel at the landing.
export function stairOffset(item: Idea, progress: number) {
  return item.art === "spiral" || item.attachedSteps === "spiral"
    ? spiralOffset(item.w, progress)
    : stepOffset(item.w, progress);
}

// Leave room for the end stops. Riders, handles and the finish parcel
// follow the same shallow sag under the cable.
export function cablePoint(item: Idea, progress: number) {
  return {
    x: (item.w - 40) * (progress - 0.5),
    y: 32 + 24 * progress * (1 - progress),
  };
}

// Keep the seat and climbing path relative to the moving body's center.
export function modePosition({ kind, item, progress, side, loadSide }: Mode): Point {
  const at = item.body.translation();
  if (kind !== "Climb") {
    if (item.art === "skateboard" || item.art === "skates" || (item.iceGrip && kind === "Ride"))
      return { x: at.x, y: at.y - item.h / 2 - 24 };
    if (item.balloon === "basket") return { x: at.x, y: at.y + item.h * 0.54 };
    if (item.ballStyle === "shell" && item.round) return { x: at.x, y: at.y };
    if (item.saddleHeight && !item.wheels)
      return { x: at.x, y: at.y + (0.5 - item.saddleHeight) * item.h - 16 };
    if (item.aquatic === "sub") return { x: at.x + side * item.w * 0.22, y: at.y + item.h * 0.1 };
    if (item.art === "speedboat") return { x: at.x - side * item.w * 0.1, y: at.y - item.h * 0.24 };
    if (item.art === "saucer") return { x: at.x, y: at.y - item.h * 0.12 };
    if (item.art === "helicopter" || item.art === "plane" || item.art === "shuttle")
      return { x: at.x + side * item.w * 0.25, y: at.y - item.h * 0.02 };
    // Match the saddle and cab in the 120 × 70 vehicle drawings.
    if (item.art === "bike")
      return {
        x: at.x - (side * item.w) / 6,
        y: at.y - item.h * (29 / 70) - Math.min(7, item.h / 8),
      };
    if (item.art === "tractor")
      return { x: at.x - side * item.w * (26 / 120), y: at.y - item.h * (10 / 70) };
    const offset = item.art === "vehicle" ? 0.31 : item.art === "car" ? 0.08 : 0;
    return {
      x: at.x + side * item.w * offset,
      y: at.y - (item.wheels ? item.h * 0.16 : item.h / 2 + 10),
    };
  }
  if (item.climbPath === "cable") {
    const offset = cablePoint(item, progress);
    return { x: at.x + offset.x, y: at.y + offset.y };
  }
  // Keep a freight rider beside the rail with the load clear of the shaft.
  const x = loadSide
    ? loadSide * (item.w / 2 - 14)
    : item.climbPath === "steps"
      ? stairOffset(item, progress)
      : item.climbPath === "face"
        ? side * faceOffset(item.w, progress)
        : 0;
  return { x: at.x + x, y: at.y + item.h * (0.5 - progress) - 24 };
}
