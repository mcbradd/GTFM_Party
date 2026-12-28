export const ferryTools = ["spring", "fan", "glider", "drill", "boots", "anchor"] as const;
export type FerryTool = (typeof ferryTools)[number];
export type ToolUses = Partial<Record<FerryTool, number>>;
export type Activation = { seat: number; tool: FerryTool };
const aliases: Record<FerryTool, string[]> = {
  spring: ["springboard", "trampoline", "bounce pad"],
  fan: ["blower", "wind machine"],
  glider: ["parachute", "hang glider"],
  drill: ["auger", "borer"],
  boots: ["cleats", "running shoes"],
  anchor: ["ballast", "weight"],
};
export const effectHint: Record<FerryTool, string> = {
  spring: "Land on top for a high bounce",
  fan: "Ride a gust to the right",
  glider: "Glide across the gap until landing",
  drill: "Drop through the middle deck",
  boots: "Sprint for seven seconds on the road",
  anchor: "Fall fast on the next two drops",
};
export function toolFor(phrase: unknown) {
  if (typeof phrase !== "string") return;
  const name = phrase.trim().toLowerCase().replace(/\s+/g, " ");
  return ferryTools.find((t) => t === name || aliases[t].includes(name));
}
export function toolLabel(t: FerryTool) {
  return t[0].toUpperCase() + t.slice(1);
}
export function spentReason(phrase: unknown, uses: ToolUses) {
  const tool = toolFor(phrase);
  if (tool && uses[tool] !== undefined) return toolLabel(tool) + " already used this match";
}
export function remainingTools(uses: ToolUses) {
  return ferryTools.filter((t) => uses[t] === undefined);
}
