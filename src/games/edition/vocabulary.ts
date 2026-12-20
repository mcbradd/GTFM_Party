import { type Definition, objectSpec } from "./objects.ts";

// Reviewed vocabulary only. These dependencies are shared by the scheduler and
// parser. A child inherits its parent's reactions and its adjective defaults.
export type Brief = {
  goal: string;
  parent?: string;
  adjective?: string;
  checks: string[];
};
export const briefs = new Map<string, Brief>();
function noun(name: string, goal: string, check: string, children: string[], adjective?: string) {
  briefs.set("object-" + name, { goal, checks: [check], adjective });
  for (const child of children)
    briefs.set("object-" + child, {
      parent: name,
      goal: "Inherit " + name + " behavior. Draw distinctive idle and active silhouettes.",
      checks: ["inherit"],
    });
}
briefs.set("adjective-rubberized", {
  goal: "Add grip and rebound to an existing creation.",
  checks: ["grip", "rebound"],
});
briefs.set("adjective-greased", {
  goal: "Reduce traction and apply an oily coating.",
  checks: ["slide", "oil"],
});
noun(
  "shirt",
  "Cloth slows nearby falls and creates wind. Catch wind to lift racers. Scorching heat collapses the canopy and drops them.",
  "updraft",
  ["jersey", "blouse", "tank-top", "sweatshirt"],
);
noun(
  "building",
  "Slow approaching runners at the doors. The shaft lifts on charge or rising heat and lowers on sound. The doors and hot shaft vent wind.",
  "elevator",
  ["house", "garage", "store"],
);
noun("sign", "Slow approaching racers with a warning.", "warning", [
  "street-sign",
  "billboard",
  "plaque",
]);
briefs.set("object-stop-sign", {
  parent: "street-sign",
  goal: "Inherit the street sign warning.",
  checks: ["inherit"],
});
noun("hat", "Catch wind and slow a fall.", "canopy", ["cap", "beanie", "visor"]);
briefs.set("object-baseball-cap", {
  parent: "cap",
  goal: "Inherit the cap canopy.",
  checks: ["inherit"],
});
noun(
  "shoe",
  "Use rubberized grip and rebound to lift approaching runners.",
  "spring",
  ["boot", "sneaker", "sandal", "tennis-shoe"],
  "rubberized",
);
briefs.set("object-cleat", {
  parent: "shoe",
  goal: "Inherit shoe traction and bounce.",
  checks: ["inherit"],
});
for (const name of ["mat", "glove", "wristband", "headband"])
  noun(
    name,
    "Use rubberized grip and rebound to lift approaching runners.",
    "spring",
    [],
    "rubberized",
  );
for (const name of ["pedal", "gearbox"])
  noun(name, "A greased mechanism slides runners to the right.", "drive", [], "greased");
export function prerequisites(b: Brief) {
  return [
    ...(b.parent ? ["object-" + b.parent] : []),
    ...(b.adjective ? ["adjective-" + b.adjective] : []),
  ];
}
export function orderOf(plan: ReadonlyMap<string, Brief>) {
  const done = new Set<string>(),
    active = new Set<string>();
  function visit(key: string) {
    if (done.has(key)) return;
    const b = plan.get(key);
    if (active.has(key) || !b || !b.goal.trim() || !b.checks.length)
      throw Error("Cyclic or incomplete word brief: " + key);
    active.add(key);
    for (const dependency of prerequisites(b)) visit(dependency);
    active.delete(key);
    done.add(key);
  }
  for (const key of plan.keys()) visit(key);
  return [...done];
}

export function adjectiveSpec(data: unknown) {
  if (
    !Array.isArray(data) ||
    data.length !== 3 ||
    !["sticky", "slippery"].includes(data[0]) ||
    !["bouncy", "oily"].includes(data[1]) ||
    !["striped", "spotted", "checked"].includes(data[2])
  )
    throw Error("Expected grip, behavior and pattern");
  return data as string[];
}
export function definition(data: unknown, parent?: Definition) {
  if (!parent) return objectSpec(data);
  if (!Array.isArray(data) || data.length !== 5)
    throw Error("Expected child width, height, color and two frames");
  return objectSpec([parent.material, ...data, parent.rules, parent.tests]);
}
