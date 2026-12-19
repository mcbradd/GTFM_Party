export const crew = ["Pip", "Tack", "Pearl", "Quill", "Snip", "Mallow"];
export const lands = [
  "Millwater",
  "Updraft Orchard",
  "Bell Cavern",
  "Brine Market",
  "Cinder Works",
  "Lantern Fen",
  "Lodestone Yard",
  "Snowglass Pass",
];
export const routes = ["The Long Estuary", "The Hanging Line", "The Night Exchange"];
export const tasks = [
  "Deliver the paper",
  "Collect the parcel first",
  "Ring the switch first",
  "Eat one snack first",
  "Collect the high parcel first",
  "Find two snacks first",
];
export type Placement = {
  phrase: string;
  x: number;
  y: number;
  facing: number;
  author: number;
  editor?: number;
};
export type Composition = {
  land: number;
  variant: number;
  seed: number;
  version: string;
  wooden: boolean;
  pieces: Placement[];
};
export type Feature = "Fieldbook" | "Studio" | "Index" | "Community";
export type Page = {
  app: HTMLElement;
  version: string;
  home: () => void;
  launch: (course: Composition, mode: "Studio" | "Fieldbook") => void;
  inspect: (phrase: string) => string;
  pin: (phrase: string) => void;
  pinned: string[];
};
export type FeatureLibrary = {
  open: (feature: Feature, page: Page, course?: Composition, phrase?: string) => void;
  record: (course: Composition, won: boolean, phrases: string[], result: Evidence) => void;
  save: (course: Composition) => string;
};
// Implement as export const library:FeatureLibrary in ./library.ts.
// open renders into app, including its own Back via page.home. Studio opens incident course if supplied.
// launch starts an interactive trial, with rewind/save buttons provided by main. Revisit via open.
// record called once at end of Fieldbook attempt, with all accepted phrases, including race prints.
// save called from Studio trial. Save to next slot or prompt for slot, return status text.
// variant 0..5 per tasks. Phrase inspection returns English preview or repair. All indices zero-based.

export type Evidence = { facts: string[]; subjects: string[]; applied?: string[] };
// The shared route objective is also enforced by the exit. Each assignment asks
// for an additional observable interaction with the settlement during that run.
const commissions: [string, ...string[]][][] = [
  [
    ["Keep the original ferry pin in place", "intact"],
    ["Make the mill lose its pin", "altered"],
    ["Board the ferry and keep its pin", "intact", "shortcut"],
    ["Handle cargo without stalling the ferry", "held", "intact"],
    ["Board the ferry and dislodge its pin", "shortcut", "altered"],
    ["Dislodge the pin and revise a print", "altered", "edited"],
  ],
  [
    ["Ground the picker’s lift", "altered"],
    ["Ride the lift with a light load", "shortcut", "intact"],
    ["Carry cargo without grounding the lift", "held", "intact"],
    ["Ground the lift and climb aboard", "altered", "shortcut"],
    ["Get the picker moving after an overload", "unloaded"],
    ["Edit a print and ground the lift", "edited", "altered"],
  ],
  [
    ["Muffle the bell with padding", "altered"],
    ["Wake the roost without padding", "roost", "intact"],
    ["Ride the platform and wake the roost", "shortcut", "roost"],
    ["Add padding and wake the roost", "altered", "roost"],
    ["Carry cargo and muffle the bell", "held", "altered"],
    ["Edit a print and wake the roost", "edited", "roost"],
  ],
  [
    ["Ride the fruit counter", "shortcut"],
    ["Sink the counter with ballast", "altered"],
    ["Carry cargo and keep the counter light", "intact", "held"],
    ["Ride the counter and weigh it down", "shortcut", "altered"],
    ["Edit a print and ride the counter", "edited", "shortcut"],
    ["Grab cargo and ballast the counter", "held", "altered"],
  ],
  [
    ["Redirect the jet with a tray", "diverted"],
    ["Board the lift with the jet straight", "intact", "shortcut"],
    ["Carry cargo and divert the steam", "held", "diverted"],
    ["Revise a print and keep the jet straight", "edited", "intact"],
    ["Board the lift and redirect the jet", "shortcut", "diverted"],
    ["Revise a print and divert the steam", "edited", "diverted"],
  ],
  [
    ["Move the swarm with shade or a held lamp", "altered"],
    ["Ride the swarm without steering it", "shortcut", "intact"],
    ["Hold cargo and steer the swarm", "held", "altered"],
    ["Edit a print and keep the lamp unobstructed", "edited", "intact", "lit"],
    ["Ride the swarm and redirect it", "shortcut", "altered"],
    ["Revise a print and steer the swarm", "edited", "altered"],
  ],
  [
    ["Let the crane lift a print", "altered"],
    ["Ride the deck without losing a print", "shortcut", "intact"],
    ["Hold cargo and feed the crane a print", "held", "altered"],
    ["Edit a print and keep it clear of the crane", "edited", "intact"],
    ["Board the deck and let the crane lift a print", "shortcut", "altered"],
    ["Revise a print and supply the crane", "edited", "altered"],
  ],
  [
    ["Cross without cracking the ice", "intact"],
    ["Split the ice with a heavy load", "altered"],
    ["Carry cargo and keep the ice intact", "held", "intact"],
    ["Ride the ice before it breaks", "shortcut", "altered"],
    ["Revise a print and ride unbroken ice", "edited", "shortcut", "intact"],
    ["Handle cargo and break the ice", "held", "altered"],
  ],
];
export function commission(land: number, variant: number) {
  const [brief, ...requires] = commissions[land][variant];
  return { brief, requires };
}
export function proofReady(land: number, variant: number, result: Evidence) {
  return commission(land, variant).requires.every((fact) => result.facts.includes(fact));
}
