import type { Idea, Prop, Point } from "./river";

export function modeFor(item: Idea) {
  // An explicit switch must remain usable for each player's objective.
  if (item.trigger === "device" || item.pickupOnly) return;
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

export type Mode = {
  kind: "Drive" | "Climb" | "Ride";
  item: Prop;
  progress: number;
  side: number;
};

export function actionLabel(item: Idea) {
  const mode = modeFor(item);
  if (mode) return mode;
  if (item.pickupOnly) {
    if (item.drinkable) return "Drink";
    if (item.edible) return "Eat";
    if (item.thrust) return "Equip";
    if (item.balloonLift) return "Lift";
    return item.fallSpeed ? "Pack" : "Use";
  }
  if (item.instrument) return item.switchedOff ? "Play" : "Stop";
  return item.switchedOff ? "Start" : "Stop";
}

// Project one turn onto the side view for both the treads and the climber.
export function spiralOffset(width: number, progress: number) {
  return -Math.sin(progress * 2 * Math.PI) * width * 0.32;
}

// Keep the seat and climbing path relative to the moving body's center.
export function modePosition({ kind, item, progress, side }: Mode): Point {
  const at = item.body.translation();
  if (kind !== "Climb") {
    if (item.ballStyle === "shell" && item.round) return { x: at.x, y: at.y };
    if (item.saddleHeight && !item.wheels)
      return { x: at.x, y: at.y + (0.5 - item.saddleHeight) * item.h - 16 };
    const offset = item.art === "vehicle" ? 0.31 : item.art === "car" ? 0.08 : 0;
    return {
      x: at.x + side * item.w * offset,
      y: at.y - (item.wheels ? item.h * 0.16 : item.h / 2 + 10),
    };
  }
  const x =
    item.art === "spiral"
      ? spiralOffset(item.w, progress)
      : item.climbPath === "steps"
        ? (progress - 0.5) * (item.w - 20)
        : item.climbPath === "face"
          ? side * Math.max(0, item.w * 0.48 - Math.min(54, item.w * 0.48) * progress)
          : 0;
  return { x: at.x + x, y: at.y + item.h * (0.5 - progress) - 24 };
}
