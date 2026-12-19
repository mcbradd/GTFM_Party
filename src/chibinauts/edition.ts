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
export type Placement = { phrase: string; x: number; y: number; facing: number; author: number };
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
  record: (course: Composition, won: boolean, phrases: string[]) => void;
  save: (course: Composition) => string;
};
// Implement as export const library:FeatureLibrary in ./library.ts.
// open renders into app, including its own Back via page.home. Studio opens incident course if supplied.
// launch starts an interactive trial, with rewind/save buttons provided by main. Revisit via open.
// record called once at end of Fieldbook attempt, with all accepted phrases, including race prints.
// save called from Studio trial. Save to next slot or prompt for slot, return status text.
// variant 0..5 per tasks. Phrase inspection returns English preview or repair. All indices zero-based.
