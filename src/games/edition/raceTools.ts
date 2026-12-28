import { type SuitName, suitNames, suits } from "./raceSuits.ts";

// A family is a gameplay action, not the sprite, material or parser template.
// All aliases of a tool reserve its action as well as its underlying noun.
const launchers = new Set([
  "rope gun",
  "grappling gun",
  "grapple gun",
  "harpoon gun",
  "speargun",
  "spear gun",
]);

export const hooks = [
  ...launchers,
  "climbing harness",
  "ascender",
  "climbing claws",
  "ice axe",
  "pitons",
  "climbing spikes",
  "belay device",
  "crampons",
  "ice ax",
  "ice pick",
  "piton",
];

export function firesLine(name: string) {
  return launchers.has(name);
}

// Equip is an explicit wearable/handheld form. Plain nouns still build their
// ordinary full-size objects, e.g. a fan can stay on the ground as a machine.
export const tools = {
  roll: ["wheel", "tire", "roller", "tyre"],
  stride: ["shoe", "shoes", "boots", "sneakers"],
  sail: ["sail", "sheet", "flag", "blanket"],
  pedal: ["bike", "bicycle", "cycle"],
  brake: ["brake", "anchor"],
  race: ["car", "truck", "bus", "train"],
  glide: ["kite", "parachute", "umbrella", "wings"],
  skate: ["skates", "skis", "ski", "snowboard"],
  paddle: ["paddle", "oar", "spoon"],
  float: ["tube", "ring", "tank", "barrel"],
  swim: ["fins", "flippers", "suit", "swimsuit"],
  surf: ["board", "surfboard", "plank"],
  dive: ["mask", "goggles", "snorkel"],
  waterjet: ["pump", "hose", "water gun"],
  ferry: ["boat", "canoe", "ship", "raft", "kayak"],
  bounce: ["ball", "basketball", "football", "soccer ball"],
  spring: ["spring", "trampoline", "pogo stick"],
  rotor: ["helicopter"],
  drone: ["drone"],
  fan: ["fan", "propeller", "windmill"],
  vault: ["pole", "stick", "bat", "broom"],
  climb: ["gloves", "glove", "claws"],
  lift: ["balloon", "balloons"],
  thrust: ["rocket", "jet", "jetpack"],
  flap: ["wing", "feather"],
  step: ["ladder", "stairs", "steps"],
};
export type Tool = keyof typeof tools | SuitName;
export const toolNames = new Map<string, Tool>();
for (const role of Object.keys(tools) as (keyof typeof tools)[])
  for (const word of tools[role]) toolNames.set(word, role);
export const highTools = new Set<Tool>([
  "bounce",
  "spring",
  "fan",
  "rotor",
  "drone",
  "vault",
  "climb",
  "lift",
  "thrust",
  "flap",
  "step",
]);
// Earlier courses keep their gear identities. No contact arms a wall jump.
// Rebound and vault gear still need a real launch surface.
export const gripTools = new Set<Tool>(["step", "climb"]);
export const flightTools = new Set<Tool>(["fan", "flap", "lift", "thrust", "rotor", "drone"]);
for (const list of Object.values(suitNames)) for (const name of list) toolNames.set(name, name);
for (const name of suitNames.cliff) {
  flightTools.add(name);
  highTools.add(name);
}
export const hints: Record<keyof typeof tools, string> = {
  roll: "Build momentum on land",
  stride: "Take longer strides on the ground",
  sail: "Catch a tailwind on the way down",
  pedal: "Pedal faster in pulses",
  brake: "Brake your fall and sprint on landing",
  race: "Accelerate along the ground",
  glide: "Glide on descent",
  skate: "Slide over flat ground",
  paddle: "Paddle through the water",
  float: "Bob back to the surface",
  swim: "Kick faster underwater",
  surf: "Skim the surface",
  dive: "Dive to the bed and push off",
  waterjet: "Burst forward in water",
  ferry: "Sail across water",
  bounce: "Use for one rebound",
  spring: "Use to compress and spring up",
  rotor: "Hold Use for helicopter lift",
  drone: "Hold Use for drone lift",
  fan: "Hold Use for an updraft",
  vault: "Use to pole vault",
  climb: "Gloves do not allow wall jumps",
  lift: "Hold Use to float up",
  thrust: "Hold Use for rocket thrust",
  flap: "Hold Use to flap upward",
  step: "Choose a flight kit to clear cliffs",
};

export function slot(role: Tool) {
  if (highTools.has(role)) return "ascent";
  const suit = suits.get(role);
  if (suit) return suit.kind === "lake" ? "water" : "stride";
  if (["surf", "ferry", "paddle", "swim", "dive", "waterjet", "float"].includes(role))
    return "water";
  if (role === "brake" || role === "glide") return "descent";
  return role;
}

// The press belongs to its original action even after a bell is credited
// or a nearby target moves out of reach. Only held propulsion continues.
export function flightInput(use: boolean, prior: { use: boolean; fly: boolean }, free: boolean) {
  return use && free && (!prior.use || prior.fly);
}
