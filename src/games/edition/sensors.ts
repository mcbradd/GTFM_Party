import type { Inherit } from "./lexicon";
import type { Prop } from "./river";

export const plateHeight = 22;

export function sensors(inherit: Inherit) {
  inherit(
    "block",
    "pressure plate|pressure pad|floor switch|pressure switch|weight sensor|pressure sensor|foot switch|foot pedal|push button|button|pushbutton|trigger plate|trigger|trip switch|floor button|scale|scales|weighing scale|weighing machine|bathroom scale|balance scale|balance|weighbridge|load cell|force sensor",
    {
      sensor: "plate",
      pinned: true,
      metal: true,
      w: 124,
      h: plateHeight,
      color: "#de6348",
    },
  );
  inherit(
    "pressure plate",
    "abacus|counting frame|counting board|counting machine|calculator|adding machine|tally counter|counter|register|number pad|keypad|mechanical calculator|slide rule|counting beads|double switch|double pressure plate",
    {
      sensor: "abacus",
      metal: false,
      material: "wood",
      flammable: true,
      w: 176,
      h: 43,
      color: "#b1703b",
    },
  );
  inherit(
    "pressure plate",
    "sundial|sun dial|sun clock|solar clock|solar sensor|light sensor|daylight sensor|sunlight sensor|photocell|photo cell|solar switch|light switch sensor|photoelectric switch|light meter|photometer|photodetector|photo sensor|sun tracker|solar tracker|heliostat",
    {
      sensor: "sundial",
      metal: false,
      material: "stone",
      w: 88,
      h: 52,
      color: "#d6ba81",
    },
  );
}

// Match the renderer's radial light falloff boundary, even on a long tilted object.
export function glowReaches(light: Prop, target: Prop) {
  if (!light.glow || light === target) return false;
  const p = light.body.translation();
  const nearest = target.body.collider(0).projectPoint(p, true)?.point;
  return !!nearest && Math.hypot(nearest.x - p.x, nearest.y - p.y) <= light.glow;
}
