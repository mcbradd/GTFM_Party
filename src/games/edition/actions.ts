import type { Idea, Prop, Point } from "./river";

export function modeFor(item: Idea) {
  // An explicit switch must remain usable for each player's objective.
  if (item.trigger === "device" || item.pickupOnly) return;
  if (!item.fixed && !item.sleeping) {
    if (item.mountAction === "Ride") return "Ride";
    if (
      item.roadRide ||
      ((item.flying || item.waterRide) && (item.wheels || item.mountAction === "Drive"))
    )
      return "Drive";
  }
  if (
    item.art === "ladder" ||
    item.art === "stairs" ||
    item.art === "tree" ||
    item.art === "fruit" ||
    item.art === "pine" ||
    (item.art === "stone" && item.w >= 46 && item.h >= 40)
  )
    return "Climb";
}

export type Mode = {
  kind: "Drive" | "Climb" | "Ride";
  item: Prop;
  progress: number;
  side: number;
};

export function actionLabel(item: Idea) {
  return (
    modeFor(item) ??
    (item.pickupOnly
      ? item.drinkable
        ? "Drink"
        : item.edible
          ? "Eat"
          : "Use"
      : item.instrument
        ? item.switchedOff
          ? "Play"
          : "Stop"
        : item.switchedOff
          ? "Start"
          : "Stop")
  );
}

// Keep the seat and climbing path relative to the moving body's center.
export function modePosition({ kind, item, progress, side }: Mode): Point {
  const at = item.body.translation();
  if (kind !== "Climb") {
    const offset = item.art === "vehicle" ? 0.31 : item.art === "car" ? 0.08 : 0;
    return {
      x: at.x + side * item.w * offset,
      y: at.y - (item.wheels ? item.h * 0.16 : item.h / 2 + 10),
    };
  }
  const x =
    item.art === "stairs"
      ? (progress - 0.5) * (item.w - 20)
      : item.art === "stone"
        ? side * item.w * 0.48 * (1 - progress)
        : 0;
  return { x: at.x + x, y: at.y + item.h * (0.5 - progress) - 24 };
}
