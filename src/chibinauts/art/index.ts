import { courier } from "../../games/edition/couriers";
import { brass, brush, ink, ivory } from "./brush";
import { colors, drawCourier } from "./crew";

// The same crew in full expedition suits, framed like enamel mission patches.
// Keep the portraits square so they fit the six existing press-pass slots.
export function expeditionPass(seat: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 180;
  const c = canvas.getContext("2d");
  if (c) {
    const { dot, star, grad } = brush(c);
    dot(90, 90, 81, grad(10, 160, ink, colors[seat]), brass, 5);
    dot(90, 90, 74, "", ivory, 2);
    star(40, 71, 12, brass);
    star(137, 45, 7);
    star(151, 87, 10);
    drawCourier(c, 90, 153, 124, seat, 2.5, "win");
  }
  return canvas.toDataURL();
}

// A brass crescent and glints behind the helmet, below the player's name.
// Leave soles, grip, facing and every animated contact with the shared artist.
export const drawExpedition: typeof courier = (...args) => {
  const [c, , point, facing] = args;
  c.save();
  c.translate(point.x, point.y - 12);
  c.scale(facing < 0 ? -1 : 1, 1);
  const { path, star } = brush(c);
  path("M-5 -19 A20 20 0 0 0 -5 19 Q-26 0 -5 -19Z", brass, ink, 1.5);
  star(-23, -9, 5);
  star(-24, 4, 3, brass);
  c.restore();
  courier(...args);
};
