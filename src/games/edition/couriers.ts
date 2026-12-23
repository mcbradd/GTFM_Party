import { drawCourier } from "../../chibinauts/art/crew";

// Preserve module initialization order.

import { brush, ivory } from "../../chibinauts/art/brush";
import type { Point } from "./river";

export { colors as pressColors, portrait } from "../../chibinauts/art/crew";
export const names = ["Pip", "Tack", "Pearl", "Quill", "Snip", "Mallow"];

// River bodies are centered 24 units above the contact point.
export function courier(
  c: CanvasRenderingContext2D,
  seat: number,
  p: Point,
  facing: number,
  seconds = 0,
  wet = 0,
  holding = false,
  moving = false,
  motion?: "jump" | "climb" | "chalk" | "grip",
) {
  drawCourier(
    c,
    p.x,
    p.y + 24,
    54,
    seat,
    seconds,
    motion === "jump" && holding
      ? "carry-jump"
      : (motion ?? (holding ? "grab" : moving ? "run" : "idle")),
    facing,
  );
  if (wet) {
    c.save();
    const { dot } = brush(c);
    for (const side of [-1, 1]) {
      dot(p.x + side * 14, p.y + 21, 8, "#8ae2df", ivory, 1, 2);
      dot(p.x + side * 18, p.y + 14, 2, ivory);
    }
    c.restore();
  }
}
