import type { Motif } from "./motifs";
export const tool: Record<string, [Motif, Motif]> = {
  drill: ["tool", "pinTool"],
  knife: ["knifeblade", "spark"],
  staff: ["wand", "bar"],
  lock: ["lock", "keyhole"],
  grill: ["grill", "firepit"],
  mop: ["brush", "pool"],
  duster: ["feather", "brush"],
  vacuum: ["plug", "cloud"],
  cutlery: ["fork", "knifeblade"],
  eyedropper: ["drop", "eye"],
  pipette: ["drop", "test"],
  printer: ["screen", "pages"],
  wok: ["bowl", "flame"],
  tool: ["tool", "hammer"],
};
