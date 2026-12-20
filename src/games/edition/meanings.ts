import type { Inherit } from "./lexicon";

// The first reading keeps the original phrase (including its number).
// Alternatives are ordinary playable phrases so old challenge links stay valid.
export const readings = new Map<string, [string, string, string]>([
  ["filibuster", ["political delay", "pirate", "sea robber"]],
  ["bat", ["flying animal", "baseball bat", "launches a load"]],
  ["bass", ["fish", "bass guitar", "plays music"]],
  ["crane", ["vehicle", "crane bird", "bird"]],
  ["mouse", ["rodent", "computer mouse", "press to power"]],
  ["keyboard", ["plays music", "computer keyboard", "press to power"]],
  ["kiwi", ["fruit", "kiwi bird", "flightless bird"]],
  ["glass", ["material", "drinking glass", "cup"]],
  ["trunk", ["chest", "tree trunk", "long log"]],
  ["hot dog", ["food", "flaming dog", "dog on fire"]],
  ["giant panda", ["species", "huge panda", "extra large"]],
  ["wood block", ["percussion instrument", "wooden block", "building block"]],
  ["rubber duck", ["bath toy", "bouncy duck", "springy bird"]],
  ["flying fish", ["species", "airborne fish", "flies"]],
  ["fire truck", ["sprays water", "burning truck", "truck on fire"]],
  ["fire station", ["station with a pole", "burning station", "station on fire"]],
  ["fire tower", ["lookout with a ladder", "burning tower", "tower on fire"]],
  ["flying fox", ["fruit bat", "airborne fox", "fox with flight"]],
]);

export function homonyms(inherit: Inherit) {
  inherit(
    "pressure plate",
    "computer mouse|pc mouse|optical mouse|gaming mouse|wireless mouse|wired mouse|trackball|track ball|mouse button|clicker button",
    { art: "pointer", w: 58, h: 36, color: "#b6cdd8" },
  );
  inherit(
    "pressure plate",
    "computer keyboard|pc keyboard|typing keyboard|mechanical keyboard|wireless keyboard|gaming keyboard|typewriter keyboard|space bar|spacebar|enter key|return key|shift key|escape key|control key|keyboard key|keycap|key cap",
    { art: "keys", w: 122, h: 36, color: "#a4bbcc" },
  );
  inherit(
    "bird",
    "kiwi bird|brown kiwi|little spotted kiwi|great spotted kiwi|north island brown kiwi",
    { art: "kiwi", flying: false, lift: 0, speed: 64, w: 59, h: 39, color: "#a37048" },
  );
  inherit("kiwi", "kiwifruit|kiwi fruit|golden kiwi|chinese gooseberry");
  inherit(
    "baseball bat",
    "cricket bat|softball bat|rounders bat|sports bat|batting club|batting paddle",
  );
}
