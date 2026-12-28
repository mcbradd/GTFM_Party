import { attachmentPoint } from "./attachmentRules.ts";
import { traversalFamilies } from "./raceFamilies.ts";
import { type Tool, toolNames } from "./raceTools.ts";

// Initialize traversal and equipment registries before word actions.

import { isEscalator, transport } from "./actions.ts";
import {
  addEnglish,
  addQualities,
  cardSubjects,
  markings,
  type Subject,
  subject,
} from "./english.ts";
import { type Diet, diets, type Flavor, flavors, mealNames } from "./food.ts";
import { addPortions } from "./kitchen.ts";
import { extendLibrary } from "./lexicon.ts";
import { readings } from "./meanings.ts";
import { nursery } from "./nursery.ts";
import type { Definition } from "./objects.ts";
import { equipmentFor, trailingTraits } from "./phrasing.ts";
import { offline } from "./power.ts";
import type { Costume, Interest } from "./roles";
import { invalidDraft, nounForms, searchKey } from "./spellings.ts";
import { addDestinations, type Coating } from "./surfaces.ts";
import { adjectiveSpec, briefs, definition, orderOf } from "./vocabulary.ts";

type Kind = "plank" | "crate" | "spring" | "ball" | "boat" | "cloud" | "rocket" | "fish" | "bird";
type Lure = "toy" | "fish" | "produce" | "meat" | "cheese";
export type Rigidity = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type Material = "wood" | "metal" | "stone" | "fabric" | "glass" | "ice";
export type Mood = "loyal" | "shy" | "angry" | "curious" | "hungry" | "thirsty" | "playful";
export type Instrument =
  "bell" | "gong" | "drum" | "keys" | "strings" | "horn" | "flute" | "speaker" | "alarm";
export type Traits = {
  concept?: Subject;
  icon?: string;
  objectSpec?: Definition;
  sensor?: "plate" | "abacus" | "sundial" | "wind";
  optic?: "scope" | "camera" | "giant" | "eye";
  beam?: number;
  aquatic?: "rod" | "sub" | "scope" | "mermaid" | "squid";
  swimming?: boolean;
  diving?: boolean;
  rotor?: "arm" | "toy" | "boomerang" | "racket";
  spin?: number;
  winged?: boolean;
  thrust?: number;
  rocketMotor?: boolean;
  jumpSpeed?: number;
  riderJumpSpeed?: number;
  waitForDriver?: boolean;
  driverSpeed?: number;
  launchSpeed?: number;
  pinned?: boolean;
  liftRate?: number;
  slideRate?: number;
  cableRate?: number;
  freight?: boolean;
  returns?: boolean;
  role?: Costume;
  interest?: Interest;
  treasure?: boolean;
  reading?: boolean;
  pollinator?: boolean;
  brave?: boolean;
  surface?: "soap" | "sponge" | "sand" | "spill";
  cleaner?: boolean;
  waterproof?: boolean;
  paint?: "pen" | "can" | "drop" | "brush";
  mist?: boolean;
  applies?: Coating;
  initialCoating?: Coating;
  gripFactor?: number;
  electrical?:
    | "battery"
    | "gear"
    | "cable"
    | "generator"
    | "switch"
    | "signal"
    | "windmill"
    | "panel";
  powerSource?: boolean;
  needsPower?: boolean;
  balloon?: "gas" | "basket";
  fieldTool?: Tool;
  nounFamily?: string;
  canopy?: "chute" | "wing" | "umbrella" | "jumper";
  dish?: "plate" | "bowl" | "soup";
  vessel?: "kettle" | "mug" | "bottle" | "glass";
  caffeinated?: boolean;
  kitchen?: "chef" | "oven" | "jar" | "loaf" | "layers" | "cookie" | "puffs";
  maturesTo?: string;
  hatchesTo?: string;
  broodRange?: number;
  nursery?: "nest" | "heater";
  cooksTo?: string;
  cookRange?: number;
  instrument?: Instrument;
  noise?: number;
  mood?: Mood;
  scary?: boolean;
  material?: Material;
  rigidity?: Rigidity;
  cuts?: Material[];
  conveyor?: number;
  wheels?: boolean;
  iceGrip?: number;
  climbPath?: "vertical" | "steps" | "face" | "cable";
  landform?: "rock" | "hill" | "dune" | "ice" | "volcano";
  defaultClimb?: "fire pole" | "fire ladder" | "stairs";
  mountAction?: "Drive" | "Ride";
  saddleHeight?: number;
  tool?: "saw" | "axe" | "hammer" | "pick" | "drill" | "shears" | "blade" | "shovel";
  pattern?: "striped" | "spotted" | "checked" | "rainbow";
  glow?: number;
  respondsToFire?: boolean;
  spray?: number;
  grows?: string;
  rain?: boolean;
  waterDrop?: boolean;
  drinkable?: boolean;
  courseSurface?: boolean;
  courseControl?: "lever" | "button" | "plate";
  courseCargo?: boolean;
  ballStyle?: "hoops" | "football" | "tennis" | "panels" | "bowling" | "pool" | "tire" | "shell";
  repairs?: boolean;
  repairTool?: "kit" | "driver" | "wrench";
  hasLock?: boolean;
  doorway?: boolean;
  entrance?: "optional" | "gate";
  lootKind?: "coin" | "gem" | "card";
  lootContainer?: "chest" | "safe";
  defaultLoot?: "gold coin" | "gem";
  pack?: "lunch" | "basket" | "box" | "purse";
  keyRing?: boolean;
  keyType?: "regular" | "master" | "card";
  airflow?: number;
  outlet?: "up" | "down" | "left" | "right";
  fragile?: boolean;
  lure?: Lure;
  flavor?: Flavor;
  seeks?: Lure;
  colorChanging?: boolean;
  animal?:
    | "chameleon"
    | "elephant"
    | "serpent"
    | "spider"
    | "shell"
    | "lizard"
    | "beetle"
    | "ape"
    | "hound"
    | "cat"
    | "rabbit"
    | "horse"
    | "bear"
    | "mouse"
    | "cow"
    | "pig";
  noun: Kind;
  w: number;
  h: number;
  speed: number;
  floating: boolean;
  flying: boolean;
  bouncy: boolean;
  heavy: boolean;
  metal: boolean;
  magnetic: boolean;
  lift: number;
  flammable: boolean;
  flame: boolean;
  cold: boolean;
  color?: string;
  art?:
    | "biscuit"
    | "canvas"
    | "bat"
    | "slugger"
    | "keys"
    | "pointer"
    | "kiwi"
    | "bike"
    | "cart"
    | "tractor"
    | "robot"
    | "eagle"
    | "pterosaur"
    | "giraffe"
    | "okapi"
    | "camel"
    | "dromedary"
    | "guanaco"
    | "sled"
    | "ski"
    | "snowboard"
    | "iceSkates"
    | "snowmobile"
    | "skateboard"
    | "skates"
    | "surfboard"
    | "raft"
    | "speedboat"
    | "shark"
    | "hammerhead"
    | "whale"
    | "orca"
    | "narwhal"
    | "ray"
    | "dolphin"
    | "broom"
    | "pogo"
    | "pegasus"
    | "dragon"
    | "ghost"
    | "mask"
    | "firefighter"
    | "hearth"
    | "extinguisher"
    | "lamp"
    | "tree"
    | "leaf"
    | "pine"
    | "flower"
    | "fruit"
    | "cactus"
    | "mushroom"
    | "fan"
    | "gust"
    | "carpet"
    | "table"
    | "chair"
    | "shelf"
    | "cabinet"
    | "bed"
    | "sofa"
    | "cushion"
    | "jetpack"
    | "jetBoots"
    | "car"
    | "vehicle"
    | "apple"
    | "pizza"
    | "bucket"
    | "magnet"
    | "airship"
    | "saucer"
    | "helicopter"
    | "plane"
    | "shuttle"
    | "stone"
    | "ramp"
    | "spiral"
    | "escalator"
    | "stairs"
    | "drawbridge"
    | "ladder"
    | "rope"
    | "vine"
    | "fence"
    | "mesh"
    | "treehouse"
    | "net"
    | "scaffold"
    | "pole"
    | "masonry"
    | "keep"
    | "clockTower"
    | "highrise"
    | "fireStation"
    | "holds";
};
const defaults = {
  speed: 0,
  floating: false,
  flying: false,
  bouncy: false,
  heavy: false,
  metal: false,
  magnetic: false,
  lift: 0,
  flammable: false,
  flame: false,
  cold: false,
};
const types = {
  plank: { w: 396, h: 16, flammable: true },
  crate: { w: 70, h: 70 },
  spring: { launchSpeed: 570, w: 70, h: 32, bouncy: true, metal: true },
  ball: { w: 56, h: 56 },
  boat: { w: 152, h: 36, floating: true, flammable: true },
  cloud: { w: 122, h: 32, flying: true },
  rocket: { thrust: 240, w: 106, h: 36, speed: 185, metal: true },
  fish: { w: 108, h: 46, floating: true, speed: 95 },
  bird: { w: 84, h: 42, flying: true, speed: 95, lift: 0.8 },
};
const nouns = new Map<string, Traits>();
function family(noun: Kind, words: string) {
  const base: Traits = { ...defaults, ...types[noun], noun };
  if (noun === "plank" || noun === "boat") base.material = "wood";
  for (const word of [noun, ...words.split("|")]) nouns.set(word, base);
}
function refine(names: string, traits: Partial<Traits>) {
  for (const name of names.split("|")) {
    const parent = nouns.get(name);
    if (!parent) throw Error(`Missing object: ${name}`);
    nouns.set(name, { ...parent, ...traits });
  }
}
family(
  "plank",
  "board|wood|beam|bridge|walkway|log|tree trunk|door|ladder|stairs|stick|platform|drawbridge|footbridge|diving board|skateboard|ramp",
);
family(
  "crate",
  "box|cube|block|brick|chest|suitcase|barrel|ice cube|boulder|rock|stone|wall|tower|pillar|anvil|piano|safe|table|couch|sofa|car|truck|bus|train|bed|mattress|book|fridge|magnet|electromagnet|lodestone|horseshoe magnet|steel block|fire|campfire|flame|bonfire|torch|lava|ice|ice block|snow",
);
family(
  "spring",
  "trampoline|launch pad|bounce pad|jump pad|pogo stick|springboard|catapult|bouncy castle",
);
family(
  "ball",
  "basketball|football|soccer ball|beach ball|tennis ball|bowling ball|cannonball|orb|sphere|marble|wheel|tire|tyre|apple|orange|melon|pumpkin|egg|moon|planet|snowball|bubble|balloon|hot air balloon|fireball|meteor|ice ball",
);
family(
  "boat",
  "raft|ship|canoe|kayak|yacht|ferry|rowboat|sailboat|speedboat|motorboat|pirate ship|dinghy|float|pool float|tub|bathtub|iceberg|lily pad",
);
family(
  "cloud",
  "magic carpet|flying carpet|hoverboard|ufo|flying saucer|airship|blimp|helicopter|plane|airplane|jet|drone",
);
family("rocket", "missile|jetpack|jet pack");
family(
  "fish",
  "shark|whale|dolphin|salmon|tuna|goldfish|octopus|sea monster|crocodile|alligator|turtle|frog",
);
family(
  "bird",
  "eagle|duck|goose|parrot|chicken|owl|seagull|dragon|bat|butterfly|bee|pegasus|pterodactyl",
);
refine("crate|box|chest|barrel|bed|book|table|sofa|couch|mattress", { flammable: true });
refine("fire|flame|campfire|bonfire|torch|lava|fireball|meteor", { flame: true, color: "#c7472d" });
refine("fire|flame|campfire|bonfire|lava", { w: 74, h: 26 });
refine("fire|flame|campfire|bonfire|torch", { art: "hearth" });
refine("torch", { w: 20, h: 72 });
refine("ice|ice block|ice cube|snow|snowball|ice ball", {
  cold: true,
  color: "#a9ebff",
  floating: true,
});
refine("eagle|dragon|pegasus|pterodactyl", { lift: 1.6 });
refine("eagle", { art: "eagle", color: "#905633" });
refine("dragon", { art: "dragon", color: "#43bd82" });
refine("bee|butterfly", { lift: 0.2 });
refine("stick|board|log|door|ladder|diving board", { w: 170 });
refine("log|beach ball|bubble|ice cube", { floating: true });
refine("tower|wall|pillar", { h: 152 });
refine("whale|dragon|ship|pirate ship|bus|train|car|truck|bed|couch|sofa|mattress", { w: 190 });
refine("marble|tennis ball|apple|egg|goldfish|bee", { w: 32, h: 32 });
refine("anvil|safe|rock|boulder|stone|bowling ball|cannonball|steel block", { heavy: true });
refine("anvil|safe|cannonball|steel block|car|truck|bus|train|fridge|plane|jet|helicopter|drone", {
  metal: true,
});
refine("balloon", { balloon: "gas", flying: true, color: "#ef5036" });
refine("hot air balloon", { balloon: "basket", flying: true, color: "#fc8624", w: 80, h: 80 });
refine("speedboat|motorboat|plane|airplane|jet", { speed: 95 });
refine("ball|basketball|tennis ball|beach ball|mattress|diving board", { bouncy: true });
refine("magnet|electromagnet|lodestone|horseshoe magnet", {
  metal: true,
  magnetic: true,
  courseSurface: true,
  w: 54,
  h: 46,
  color: "#ef5036",
});
refine("apple", { color: "#e94d32" });
refine("pumpkin|orange|basketball|goldfish", { color: "#fa923b" });
refine("ice cube|bubble|snowball", { color: "#a9ebff" });
refine("magic carpet|flying carpet|hoverboard", { art: "carpet", h: 14, w: 142, color: "#b45388" });
// Actions belong to the noun family. Locomotion can change independently.
refine(
  "boat|raft|ship|canoe|kayak|yacht|ferry|rowboat|sailboat|speedboat|motorboat|pirate ship|dinghy",
  { mountAction: "Drive", waitForDriver: true },
);
refine(
  "magic carpet|flying carpet|hoverboard|ufo|flying saucer|airship|blimp|plane|airplane|jet|drone|helicopter",
  { mountAction: "Drive", waitForDriver: true },
);
refine("airship|blimp", { art: "airship", color: "#fac755" });
refine("ufo|flying saucer", { art: "saucer", color: "#ad95eb" });
refine("dragon|eagle|pterodactyl", { mountAction: "Ride" });
refine("pterodactyl", { art: "pterosaur", w: 128, h: 52, color: "#c36e42" });
refine("pegasus", { art: "pegasus", mountAction: "Ride", color: "#ffedfa" });
refine("skateboard", {
  art: "skateboard",
  w: 68,
  h: 16,
  mountAction: "Ride",
  wheels: true,
  speed: 120,
  riderJumpSpeed: 380,
  color: "#e85f40",
});
refine("car|truck|bus|train", { wheels: true, art: "vehicle", speed: 110, color: "#f8ae40" });
refine("helicopter", { art: "helicopter", h: 56, color: "#ffb732" });
refine("plane|airplane|jet|drone", { art: "plane", color: "#a9ebff" });
refine("boulder|stone|rock", { art: "stone", color: "#8d9698" });
refine("magnet|lodestone|electromagnet|horseshoe magnet", { art: "magnet" });
refine("ladder", { art: "ladder", climbPath: "vertical", w: 42, h: 164, courseSurface: true });
refine("ramp", {
  art: "ramp",
  climbPath: "steps",
  w: 198,
  h: 88,
  courseSurface: true,
  color: "#ca884c",
});
refine("stairs", { art: "stairs", climbPath: "steps", w: 154, h: 105, courseSurface: true });
for (const alias of ["staircase", "stairway", "steps", "flight of stairs", "stair steps"])
  nouns.set(alias, nouns.get("stairs")!);
for (const alias of [
  "stepladder",
  "step ladder",
  "rope ladder",
  "extension ladder",
  "climbing ladder",
])
  nouns.set(alias, nouns.get("ladder")!);
refine("ball|tennis ball|football|soccer ball|beach ball|basketball|bowling ball|stick", {
  lure: "toy",
});
refine("fish|goldfish|tuna|salmon", { lure: "fish" });
refine("apple|orange|melon|pumpkin", { lure: "produce", flavor: "fruit" });
refine("egg|bubble", { fragile: true });
refine("box|crate|table|barrel|chest|bed|piano", { material: "wood" });
refine("book|sofa|couch|mattress|magic carpet|flying carpet", { material: "fabric" });
refine("brick|boulder|rock|stone|wall|tower|pillar", { material: "stone" });
refine("ice|ice cube|ice block|iceberg|ice ball", { material: "ice" });
refine("iceberg", { cold: true, flammable: false });
refine("pool float|float|tub|bathtub|lily pad", { material: undefined, flammable: false });
refine("piano", {
  instrument: "keys",
  noise: 198,
  w: 115,
  h: 75,
  color: "#65516c",
  flammable: true,
});
refine("bat", { art: "bat", color: "#72587c" });
// A ball that outgrows the grab limit is still loose cargo. Keep surface
// rules too, so material changes and anchored landings work as before.
refine("ball|basketball|football|soccer ball|tennis ball|beach ball|bowling ball|marble", {
  courseSurface: true,
  courseCargo: true,
});
refine("basketball", { ballStyle: "hoops" });
refine("football|soccer ball", {
  ballStyle: "football",
  color: "#fffbee",
  bouncy: true,
  w: 48,
  h: 48,
});
refine("tennis ball", { ballStyle: "tennis", color: "#c5eb39" });
refine("beach ball", { ballStyle: "panels", color: "#38bce3", w: 66, h: 66 });
refine("bowling ball", { ballStyle: "bowling", color: "#8961ce" });
refine("table", { art: "table", courseSurface: true, w: 152, h: 66, color: "#d18b49" });
refine("bed", { art: "bed", courseSurface: true, bouncy: true, h: 62, color: "#498bd3" });
refine("sofa|couch", {
  art: "sofa",
  courseSurface: true,
  bouncy: true,
  h: 72,
  material: "fabric",
  color: "#e77956",
});
refine("mattress", {
  art: "cushion",
  courseSurface: true,
  material: "fabric",
  h: 37,
  color: "#76cacf",
});
refine("jetpack|jet pack", { art: "jetpack", w: 64, h: 58, color: "#ea644d" });
refine("car", { art: "car" });
refine("car|bus|truck", { waitForDriver: true });
refine("raft", { art: "raft", color: "#ba8245" });
refine("speedboat|motorboat", { art: "speedboat", color: "#e95243" });
refine("dolphin|shark|whale", { mountAction: "Ride" });
refine("dolphin", { art: "dolphin", color: "#55adce" });
refine("shark", { art: "shark", color: "#728da2" });
refine("whale", { art: "whale", color: "#43779e" });
// Inherit concepts only where the parent represents a vehicle family.
// Generic physics parents such as "crate" and "plank" cover unrelated nouns.
for (const nounFamily of [
  "car",
  "truck",
  "train",
  "bus",
  "plane",
  "helicopter",
  "drone",
  "speedboat",
  "skateboard",
  "raft",
  "airship",
  "ufo",
]) {
  refine(nounFamily, { nounFamily });
}
extendLibrary(nouns);
refine("motorized scooter|quad bike", { nounFamily: "bike" });
// Only cargo variants inherit the lift's ability to keep a held load.
refine(
  "truck|pickup|pickup truck|pick up truck|lorry|delivery truck|moving van|delivery van|moving truck|cargo truck|freight truck|cargo van|freight van|flatbed|flatbed truck|mail truck|postal truck|tractor trailer|semi|semi truck|big rig|moving lorry|box truck|forklift|forklift truck|cargo bike|cargo bicycle|freight bicycle|delivery bike|delivery bicycle|cargo plane|freighter plane|transport plane|cargo helicopter|transport helicopter|cargo ship|cargo boat|container ship|freighter|barge|freight train",
  { freight: true },
);
refine("wheel|tire|tyre", {
  courseSurface: true,
  courseCargo: true,
  ballStyle: "tire",
  color: "#41485a",
});
refine(
  "water bottle|bottled water|sports drink|mineral water|sparkling water|seltzer|flavored water|flavoured water|coconut water|tonic water|soda water|club soda",
  { vessel: "bottle", w: 31, h: 52, color: "#53c8ec" },
);
refine("cup of water|glass of water|iced water|ice water", { vessel: "glass", color: "#6cd3eb" });
refine(
  "smoothie|fruit smoothie|berry smoothie|banana smoothie|strawberry smoothie|mango smoothie|green smoothie|protein shake|lassi|mango lassi|slushie|slushy drink",
  { vessel: "glass", color: "#f479a4" },
);
refine("file cabinet|filing cabinet|locker", {
  art: "cabinet",
  courseSurface: true,
  w: 73,
  h: 104,
});
refine("spring mattress|spring bed|air bed|water bed|inflatable mattress|exercise mat|yoga mat", {
  art: "cushion",
  courseSurface: true,
});
refine("apple|red apple|crabapple|crab apple", { art: "apple" });
refine("green apple", { art: "apple", color: "#9fd339" });
refine("pizza|pizza slice|slice of pizza|cheese pizza|pepperoni pizza|cheese pizza slice", {
  art: "pizza",
  color: "#ffce4c",
});
refine("egg", { hatchesTo: "chick", color: "#ffefbb" });
refine("workbench", { repairs: true });
refine("bone|dog bone|chew toy|rawhide", { courseCargo: true });
refine("door|gate|garden gate|wooden gate|locker door|shutter", { doorway: true });
refine("drawbridge", { doorway: true, art: "drawbridge" });
for (const alias of ["draw bridge", "bascule bridge", "lifting bridge", "opening bridge"])
  nouns.set(alias, nouns.get("drawbridge")!);
refine("cash box|strongbox|strong box", { hasLock: true });
refine(
  "cotton candy|candy floss|fairy floss|marshmallow|meringue|whipped cream|sugar|honey|caramel|maple syrup|syrup|jam|jelly|jello|french toast|waffle|pancake|crepe|crêpe",
  { flavor: "sweet" },
);
refine(
  "grain|oats|wheat|barley|corn|corn kernel|rice|brown rice|white rice|popcorn|kettle corn|bread|toast|flour|oatmeal",
  { flavor: "grain" },
);
refine("fruit salad|banana|plantain|tomato|fruit snack|dried fruit", { flavor: "fruit" });
refine(
  "bean|green bean|kidney bean|soybean|bamboo shoot|ear of corn|vegetable sandwich|salad|veggie burger|coleslaw|pea|lentil|pumpkin|grass|herb",
  { flavor: "vegetable" },
);
refine("canvas|sketchbook", { art: "canvas" });
refine("paintbrush", { paint: "brush", color: "#fb6590" });
nouns.set("climbing chalk", { ...nouns.get("chalk")!, w: 36, h: 30, color: "#fffbe5" });
refine("pencil|chalk", { paint: "pen", color: "#484559" });
refine("artist|painter|illustrator", { paint: "brush" });
refine(
  "baseball bat|cricket bat|softball bat|rounders bat|sports bat|batting club|batting paddle",
  { art: "slugger", launchSpeed: 445, w: 103, h: 18, color: "#e7af69" },
);
refine(
  "pogo stick|pogo|pogo ball|space hopper|hopper ball|kangaroo ball|pogo boots|jumping stilts|spring shoes|moon boots",
  {
    courseSurface: true,
    mountAction: "Ride",
    launchSpeed: 0,
    jumpSpeed: 465,
  },
);
refine("pogo stick|pogo", { art: "pogo", w: 34, h: 74 });
refine("rabbit|bunny|bunny rabbit|cottontail|lop|cottontail rabbit|hare|jackrabbit|snowshoe hare", {
  jumpSpeed: 275,
});
refine("kangaroo|wallaby|joey|springbok|jerboa", { jumpSpeed: 422 });
refine(
  "frog|tree frog|green tree frog|toad|bullfrog|poison dart frog|tree toad|leopard frog|grasshopper|locust|cricket|flea",
  { jumpSpeed: 340 },
);
refine("fishing line|fishing net", { aquatic: "rod", pinned: true, lift: 2.5, w: 108, h: 23 });
refine("octopus", { aquatic: "squid", swimming: true });
refine("octopus|cuttlefish|anole|flounder|halibut", { colorChanging: true });
refine("diver|scuba diver|deep sea diver|free diver|freediver|deep diver", {
  swimming: true,
  diving: true,
});
refine(
  "treasure chest|gold|silver|gold ingot|gold bar|coin|ring|gem|gemstone|diamond|ruby|emerald|sapphire|amethyst|topaz|garnet|jade|peridot",
  { treasure: true },
);
refine("bee|honeybee|honey bee|bumblebee|bumble bee", { pollinator: true });
refine("book|textbook|comic book|magazine|newspaper|journal|diary|notebook", { reading: true });
refine("baby|toddler|kid|child|boy|girl", { w: 31, h: 53 });
refine("witch|warlock", { flying: true, color: "#684f91" });
refine("cowboy|cowgirl", { color: "#b96832" });
refine("towel|rag|broom|napkin|handkerchief", { cleaner: true });
refine("cooking oil|olive oil|vegetable oil", { applies: "oily" });
refine("solar panel", { electrical: "panel" });
refine("wire|cable|steel cable", { electrical: "cable" });
refine("electric eel", { powerSource: true });
refine("umbrella|parasol", { canopy: "umbrella", w: 82, h: 54, color: "#ffbe3f" });
refine("steak|beef|pork|bacon|chop|pork chop|venison", { cooksTo: "cooked meat" });
refine("fish fillet", { cooksTo: "cooked fish" });
refine(
  "bee|honeybee|honey bee|bumblebee|bumble bee|wasp|hornet|yellow jacket|tiger|bengal tiger|saber toothed tiger|tiger shark|tabby|tabby cat|clownfish|clown fish",
  { pattern: "striped" },
);
refine("zebra", { pattern: "striped", color: "#fff7da" });
refine(
  "ladybug|ladybird|lady beetle|dalmatian|cheetah|jaguar|leopard|snow leopard|whale shark|trout",
  { pattern: "spotted" },
);
refine("firefly|lightning bug|light bulb|lightbulb|moon", { glow: 138 });
nursery(nouns);
refine("net|safety net", {
  courseSurface: true,
  climbPath: "vertical",
  art: "net",
  w: 104,
  h: 148,
});
refine("rope", { courseSurface: true, climbPath: "vertical", art: "rope", w: 16, h: 180 });
refine("pole", { courseSurface: true, climbPath: "vertical", art: "pole", w: 16, h: 170 });
refine("ivy", { courseSurface: true, climbPath: "vertical", art: "vine", w: 40, h: 170 });
refine("wall|tower", { entrance: "optional" });
refine("tower", { courseSurface: true, climbPath: "face", art: "holds", h: 190 });
refine("cliff|mountain|crag|mesa|hill", { courseSurface: true, climbPath: "face", art: "holds" });
// Resizing a rock changes the length of the climb. Other objects that
// share its artwork, such as glass, still use the size-based fallback.
refine("boulder|rock|stone", { climbPath: "face" });
refine("wood", { courseSurface: true, floating: true });
// Opt in after inheritance so moving descendants of e.g. plank stay out.
refine(
  "plank|board|beam|bridge|walkway|log|tree trunk|platform|footbridge|diving board|crate|box|block|cube|brick|barrel|wall|pillar|rock|stone|boulder|ice|ice cube|ice block|spring|trampoline|launch pad|bounce pad|jump pad|springboard|bouncy castle|rubber mat|foam pad|crash mat|sandbag",
  { courseSurface: true },
);
// Opt in inert metal cargo after inheritance. Powered tools and locks
// also descend from steel block, but have different activation rules.
refine(
  "steel block|anvil|cannonball|metal|steel|iron|scrap|scrap metal|sheet metal|sheet of metal|metal plate|ingot|iron ingot|steel ingot|iron bar|rebar|girder|crowbar|chain|pipe|tube|rod",
  { courseCargo: true },
);
refine(
  "coin|gold coin|silver coin|gold piece|doubloon|gold doubloon|penny|nickel coin|dime|quarter|treasure|loot|booty|bounty|riches|fortune|gold nugget|medal|gold medal",
  { lootKind: "coin" },
);
refine("silver coin|nickel coin|dime|quarter", { color: "#bfdaee" });
refine("pearl", { color: "#fee6ff" });
refine("box|crate", { pack: "box" });
refine("basket|picnic basket", { pack: "basket", lootContainer: "chest", color: "#d39a53" });
refine("penny", { color: "#e58c51" });
refine(
  "gem|gemstone|diamond|ruby|emerald|sapphire|amethyst|topaz|garnet|jade|peridot|opal|pearl|precious stone|treasure gem|jewel|aquamarine",
  { lootKind: "gem", courseCargo: true, treasure: true },
);
refine(
  "chest|treasure chest|pirate chest|treasure box|chest of gold|pot of gold|pirate treasure|piggy bank|jewelry box|jewellery box|jewel box|cash box|strongbox|strong box|lockbox|lock box|security box|safe deposit box|safety deposit box",
  { lootContainer: "chest" },
);
refine("money bag|coin purse|coin bag|coin pouch|gem bag|treasure bag|treasure sack", {
  lootContainer: "chest",
  pack: "purse",
  defaultLoot: "gold coin",
});
refine("gem bag", { defaultLoot: "gem" });
refine("chest of gold|pot of gold|piggy bank|pirate treasure", { defaultLoot: "gold coin" });
refine("safe|vault|bank vault|bank safe|floor safe|wall safe|gun safe|hotel safe|money safe", {
  lootContainer: "safe",
});
refine(
  "pressure plate|pressure pad|floor switch|pressure switch|weight sensor|pressure sensor|foot switch|foot pedal|trigger plate|trip switch|floor button",
  { courseControl: "plate" },
);
refine("button|push button|pushbutton", { courseControl: "button", w: 58, h: 34 });
refine("stew|chowder", { dish: "soup", vessel: undefined, w: 50, h: 40, lure: "meat" });
refine("plate of food", { dish: "plate" });
refine("gravy", { lure: "meat", flavor: "meat" });
addEnglish(nouns);
// Without a launcher these are hand-carried lines, including the hooked ends.
for (const name of ["grappling hook", "grapnel", "grappling line", "tether", "harpoon"])
  nouns.set(name, nouns.get("rope")!);
// Some dictionary entries inherit a mechanism or silhouette unrelated to their substance.
refine("gas|air|steam|smoke|cloud|water|fire|mist|vapor|oxygen|hydrogen|nitrogen|wind", {
  rigidity: 0,
});
refine("rubber|rubber raft|rubber boat|foam pad|cushion|spring|spring washer", { rigidity: 5 });
refine("steel|steel drum|steel pan|concrete|rock", { rigidity: 10 });
const substanceAliases = [
  ["gasses", "gas"],
  ["foam", "foam pad"],
  ["cushion foam", "foam pad"],
  ["forged steel", "steel"],
] as const;
for (const [alias, noun] of substanceAliases) nouns.set(alias, nouns.get(noun)!);
for (const shoe of ["sneaker", "trainer", "slipper", "sandal"]) {
  if (!nouns.has(shoe)) nouns.set(shoe, nouns.get("shoe")!);
}
// Preserve the old motion sign used by courses saved before slides had a slope.
nouns.set("slide conveyor", nouns.get("movement")!);
const destinations = addDestinations(nouns);
// Register servings before plural, completion and container indexes are built.
// Keep the drink's effects and use the existing vessel drawings and sizes.
const servings = new Map<string, string>();
const vessels = [
  ["cup", "cup of coffee"],
  ["mug", "cup of coffee"],
  ["glass", "glass of juice"],
  ["bottle", "bottle of water"],
] as const;
for (const [drink, base] of [...nouns]) {
  if (!base.drinkable || base.needsPower || base.vessel === "kettle") continue;
  if (!base.vessel && !/(water|milk|shake)$/.test(drink)) continue;
  if (/\b(of|cup|mug|glass|bottle|bottled|jug|can|box|pouch|carton|flask|canteen)\b/.test(drink))
    continue;
  for (const [kind, model] of vessels) {
    const name = kind + " of " + drink;
    const { vessel, w, h, noun } = nouns.get(model)!;
    if (!nouns.get(name)?.vessel)
      nouns.set(name, {
        ...base,
        concept: subject(drink, drink, base.concept),
        noun,
        vessel,
        w,
        h,
        waterDrop: false,
      });
    servings.set(name, drink);
  }
}
addPortions(nouns, servings);
// A species can stand alone or qualify "tree". Keep a fruit (apple)
// distinct from its tree, and preserve "red maple tree" as painted maple.
const treeNames = new Map<string, string>();
for (const [name, base] of nouns) {
  if (
    base.climbPath !== "vertical" ||
    (base.art !== "tree" && base.art !== "pine" && base.art !== "fruit") ||
    name === "tree" ||
    name.endsWith(" tree") ||
    name === "red maple"
  )
    continue;
  const full = name + " tree";
  if (!nouns.has(full)) nouns.set(full, base);
  if (nouns.get(full) === base) treeNames.set(full, name);
}
// A plural still names one placement. Keep these forms out of prefix suggestions.
const { forms, pluralsOnly } = nounForms(nouns);

// A race credits one use per noun. Keep the first registered spelling for
// compounds such as "hot air balloon", "hot-air balloon" and "hotair balloon".
const useNames = new Map<string, string>();
const compact = (word: string) => word.replace(/[ -]/g, "");
for (const word of nouns.keys()) {
  const key = compact(word);
  if (!useNames.has(key)) useNames.set(key, treeNames.get(word) ?? word);
}
// Some menu entries are also ordinary variants of another item. Keep
// their appearance and placement, but give the racer one credit. Named
// species (red panda) and different materials (black ice) stay distinct.
for (const [noun, ...variants] of [
  ["apple", "red apple", "green apple"],
  ["pepper", "red pepper", "green pepper"],
  ["cab", "yellow cab"],
  ["wagon", "red wagon"],
  ["wing", "pair of wings"],
  ["parachute", "parachutes"],
  [
    "water",
    "water bottle",
    "water flask",
    "water canteen",
    "water jug",
    "sports bottle",
    "sports water bottle",
    "drinking bottle",
  ],
  [
    "coffee",
    "coffee mug",
    "coffee cup",
    "cup of joe",
    "pot of coffee",
    "coffee drink",
    "cold brew",
    "cold brew coffee",
    "decaf",
    "filter coffee",
    "drip coffee",
  ],
  ["tea", "pot of tea"],
  ["espresso", "espresso cup", "espresso shot", "shot of espresso"],
  ["latte", "cafe latte", "caffe latte", "café latte", "caffè latte"],
  ["americano", "café americano", "caffè americano"],
  ["mocha", "café mocha"],
  ["peach tea", "peach iced tea"],
  ["milk", "milk drink"],
  ["cocoa", "hot chocolate"],
  ["juice", "juice box", "juice pouch", "juice carton"],
  ["soda", "soda can", "soda pop", "pop"],
  ["key ring", "keychain", "set of keys", "bunch of keys", "ring of keys"],
  ["labor", "labour"],
  ["counseling", "counselling"],
  ["sulfur", "sulphur"],
  ["license", "licence"],
  ["organizer", "organiser"],
  ["honor", "honour"],
  ["tumor", "tumour"],
  ["flavor", "flavour"],
  ["privatization", "privatisation"],
  ["trousers", "trouser"],
  ["television", "telly"],
  ["gray whale", "grey whale"],
  // These have dedicated artwork, but adding wings to an animal never
  // grants another use of the same noun in a three-item race.
  ["horse", "flying horse", "winged horse"],
  ["unicorn", "winged unicorn"],
  ["thoroughbred", "thoroughbred horse"],
  ["show jumper", "show jumping horse", "showjumping horse"],
  ["draft horse", "draught horse", "workhorse", "cart horse"],
]) {
  for (const variant of variants) useNames.set(compact(variant), noun);
}
for (const [alias, noun] of substanceAliases) useNames.set(compact(alias), noun);
for (const [name, key] of destinations.aliases) useNames.set(compact(name), key);
// Every alias of the same rescue building has the same route and use credit.
for (const canonical of ["fire station", "fire tower"]) {
  const building = nouns.get(canonical);
  for (const [word, base] of nouns) if (base === building) useNames.set(compact(word), canonical);
}
// Full menu entries such as "sweet iced tea" can also be made with
// modifiers. Resolve only to existing drinks, keeping fruit flavors distinct.
for (const [name, base] of nouns) {
  if (!base.drinkable || servings.has(name)) continue;
  let drink = name;
  while (drink.includes(" ")) {
    const next = drink.replace(
      /^(?:hot|warm|steamed|cold|chilled|ice|iced|fresh|brewed|strong|sweet|double|instant|decaf|decaffeinated|black|white|green|pink|bottled|drinking|still|spring|tap|filtered|purified|distilled) /,
      "",
    );
    if (next === drink || !nouns.get(next)?.drinkable) break;
    drink = next;
  }
  if (drink !== name) useNames.set(compact(name), useNames.get(compact(drink)) ?? drink);
}
// Portions and serving containers keep the underlying food or drink credit.
for (const [name, food] of servings)
  useNames.set(compact(name), useNames.get(compact(food)) ?? food);
function useName(word: string) {
  const singular = forms.get(word) ?? forms.get(word.replaceAll("-", " ")) ?? word;
  // Some pairs also have an explicit singular entry in the menu.
  const one = singular.slice(0, -1);
  if (singular.endsWith("s") && nouns.has(one) && nouns.get(one) === nouns.get(singular))
    return useNames.get(compact(one)) ?? one;
  return useNames.get(compact(singular)) ?? singular;
}

// Parentheses distinguish a painted panda from the species "red panda".
// Completion and error recovery need the same noun boundary as placement.
function nounText(word: string) {
  return word.startsWith("(") ? word.replace(/^\(([^()]+)\)$/, "$1") : word;
}
function lookup(text: string) {
  const word = nounText(text);
  return (
    nouns.get(word) ?? nouns.get(forms.get(word) ?? forms.get(word.replaceAll("-", " ")) ?? "")
  );
}

const sharpEdges: Material[] = ["wood", "fabric"];
const colors = new Map(
  Object.entries({
    red: "#ef5036",
    blue: "#469bfd",
    yellow: "#ffcd43",
    green: "#91cf45",
    pink: "#fb6590",
    purple: "#b080ff",
    orange: "#f98732",
    white: "#fff7da",
    black: "#484559",
    gold: "#ffbc1f",
    brown: "#ac6850",
    teal: "#159a98",
    turquoise: "#18cfba",
    cyan: "#2bdafa",
    aqua: "#45ecd8",
    navy: "#283868",
    azure: "#459fff",
    royal: "#4457d8",
    indigo: "#5950bf",
    violet: "#955bea",
    lavender: "#c49bed",
    lilac: "#dea0fc",
    mauve: "#af7d9d",
    magenta: "#ed3f98",
    fuchsia: "#f232ce",
    rose: "#f37690",
    crimson: "#cf193f",
    scarlet: "#fc3f38",
    maroon: "#82263a",
    burgundy: "#842e50",
    coral: "#ff715e",
    peach: "#ffbe86",
    salmon: "#fb8b78",
    apricot: "#ffb264",
    amber: "#ffab2b",
    golden: "#ffc446",
    bronze: "#b87c40",
    copper: "#bc6948",
    silver: "#c4d6dc",
    gray: "#878998",
    grey: "#878998",
    charcoal: "#434551",
    slate: "#536577",
    beige: "#e4c9a3",
    ivory: "#fffbe7",
    cream: "#fff2c8",
    tan: "#d59c6e",
    khaki: "#c4b68e",
    lime: "#b7f139",
    olive: "#838a36",
    mint: "#83ecab",
    emerald: "#28b86f",
    jade: "#2da77a",
    chartreuse: "#b8ed35",
    marigold: "#ffb428",
    "sky-blue": "#77cef8",
    "light-blue": "#a3e0ff",
    "dark-blue": "#1a3980",
    "dark-green": "#126743",
  }),
);
const traits = new Map<string, string>();
for (const group of [
  "striped stripy stripey banded tiger-striped",
  "spotted spotty dotted polka-dot polka-dotted speckled freckled",
  "checked checkered chequered plaid checkerboard",
  "rainbow multicolored multicoloured colorful colourful prismatic iridescent",
  "plain unpatterned unmarked",
  "invisible hidden unseen camouflaged cloaked",
  "translucent transparent see-through ghostly faint",
  "visible opaque revealed",
  "caffeinated energizing energising",
  "decaf decaffeinated caffeine-free",
  "scanning searching detecting all-seeing",
  "glowing luminous radiant shining bright illuminated fluorescent neon lit bioluminescent",
  "unlit dim dark",
  "sparkly sparkling glittering glittery twinkling shiny shimmering",
  "matte dull",
  "round spherical rounded circular rolling-ball globe-shaped ball-shaped orb-shaped",
  "square cubical cubic boxy cube-shaped box-shaped",
  "long wide stretched elongated",
  "short narrow",
  "giant big huge enormous massive gigantic large colossal",
  "young baby juvenile newborn junior infantile immature youthful hatchling-sized pint-sized",
  "grown adult mature grown-up fully-grown full-grown full-sized",
  "tiny little mini small miniature",
  "heavy dense solid",
  "stone stony rocky granite concrete marble",
  "fabric cloth cotton wool woolly silken textile canvas",
  "sharp cutting bladed razor-sharp serrated",
  "blunt dull-edged harmless",
  "metal metallic iron steel",
  "magnetic magnetized magnetised",
  "light lightweight featherweight",
  "floating buoyant floaty inflatable drifting",
  "wooden wood",
  "ice",
  "glass glassy crystal porcelain ceramic",
  "fragile breakable brittle delicate flimsy cracked frail",
  "sturdy reinforced unbreakable tough durable shatterproof indestructible",
  "sinking sunken",
  "swimming aquatic paddling",
  "amphibious",
  "diving submerged underwater submersible subaquatic",
  "bouncy springy elastic rubber rubbery bouncing cushioned padded squishy",
  "firm rigid unyielding nonbouncy non-bouncy",
  "electric electrified electrical charged live sparking",
  "wired plug-in battery-operated battery-powered",
  "insulated nonconductive disconnected",
  "conductive conducting connected",
  "unpowered discharged depleted",
  "wind-powered wind-driven wind-operated wind-activated air-powered air-driven",
  "solar-powered solar sun-powered sunlight-powered light-powered photovoltaic photoelectric",
  "parachuting skydiving slow-falling gliding",
  "flying hovering airborne levitating magical anti-gravity weightless",
  "winged feather-winged bat-winged",
  "wingless flightless",
  "rocket-powered jet-powered rocket-propelled jet-propelled turbocharged turbo-boosted thruster-powered",
  "self-propelled self-driving self-moving autonomous motor-driven engine-powered",
  "jumping hopping leaping skipping jumpy springing bounding",
  "spring-loaded springloaded launching catapulting",
  "grounded nonjumping",
  "upside-down upsidedown inverted flipped overturned upended",
  "upright right-side-up rightside-up",
  "sideways side-lying",
  "spinning rotating whirling twirling revolving pivoting pirouetting swirling rotary",
  "clockwise",
  "counterclockwise anticlockwise counter-clockwise anti-clockwise",
  "nonspinning non-spinning nonrotating non-rotating",
  "wheeled rolling wheely wheeling four-wheeled motor-driven",
  "wheel-less wheelless",
  "conveying conveyor-powered",
  "linked remote-controlled switch-controlled normally-on",
  "triggered manual switched-off",
  "activated switched-on",
  "stopped halted motionless parked braked",
  "fast speedy powered moving racing",
  "motorized motorised",
  "slow sluggish",
  "left leftward backwards reversed westward westbound",
  "right rightward eastward eastbound",
  "up upward upwards vertical rising skyward",
  "down downward downwards descending",
  "windy blowing gusty breezy windblown",
  "calm still windless inactive dormant",
  "stationary fixed rooted anchored immovable frozen static",
  "loose movable moveable unanchored unpinned unfixed",
  "firefighting fire-fighting extinguishing",
  "rainy raining drizzling pouring",
  "dry arid",
  "wet damp drenched soaked soggy dripping moist waterlogged sodden saturated",
  "smoky smokey smoking hazy misty foggy smoggy",
  "smokeless",
  "unpainted blank uncolored uncoloured colourless colorless undyed",
  "painted dyed tinted colored coloured",
  "painting dyeing coloring colouring inky",
  "color-changing colour-changing color-shifting colour-shifting color-matching colour-matching chameleonic chameleon-like",
  "colorfast colourfast color-fast colour-fast",
  "slippery slick",
  "oily greasy lubricated oiled",
  "gluey gummy tacky gooey adhesive",
  "muddy dirty filthy dusty grimy soiled mucky",
  "clean spotless washed pristine",
  "waterproof stainproof water-resistant water-repellent",
  "absorbent porous",
  "cleaning scrubbing cleansing soapy erasing washing polishing",
  "warm warming heated incubating brooding toasty cosy cozy steaming",
  "icy cold chilled iced freezing frosty snowy snow-covered snowcapped snow-capped",
  "burning flaming fiery hot blazing fire erupting",
  "fireproof nonflammable",
  "flammable combustible",
  "sticky grippy",
  "loyal friendly faithful devoted tame obedient helpful following affectionate protective loving trusty attached",
  "shy timid nervous scared frightened fearful skittish cowardly panicked evasive anxious terrified",
  "angry fierce aggressive hostile enraged furious mad grumpy chasing wild vicious mean attacking",
  "curious inquisitive nosy fascinated attentive interested",
  "picky finicky fussy choosy selective",
  "herbivorous plant-eating herbivore",
  "carnivorous carnivore flesh-eating",
  "omnivorous omnivore unfussy",
  "meat-loving meat-eating",
  "fruit-loving fruit-eating frugivorous",
  "fish-loving fish-eating piscivorous",
  "cheese-loving cheese-eating",
  "grain-eating seed-eating granivorous",
  "vegetable-loving vegetable-eating",
  "sweet-toothed sugar-loving candy-loving",
  "candied sugary sugar-coated candy-coated chocolate-covered chocolate-coated",
  "cheesy cheese-flavored cheese-flavoured",
  "meaty meat-flavored meat-flavoured",
  "fruity fruit-flavored fruit-flavoured",
  "fish-flavored fish-flavoured",
  "fed full satisfied satiated sated well-fed wellfed stuffed",
  "edible eatable nutritious nourishing snackable",
  "inedible uneatable nonedible non-edible",
  "thirsty parched dehydrated",
  "drinkable potable quenching refreshing",
  "undrinkable unpotable nonpotable non-potable",
  "hungry starving ravenous famished peckish voracious greedy",
  "playful fun-loving frisky energetic sporty mischievous",
  "independent indifferent uninterested passive neutral",
  "scary terrifying spooky fearsome frightening menacing intimidating creepy horrifying haunted monstrous",
  "gentle comforting reassuring harmless-looking",
  "brave fearless courageous heroic bold daring unafraid",
  "cautious wary",
  "irresistible tempting delicious tasty appetizing",
  "noisy loud blaring booming roaring musical singing ringing buzzing deafening thunderous clanging rattling honking whistling",
  "silent quiet muted mute soundless hushed noiseless silenced",
  "broken damaged busted malfunctioning faulty defective inoperative kaput jammed out-of-order nonfunctional non-functional disabled",
  "repaired mended restored functional working operational",
  "repairing fixing mending restorative",
  "locked padlocked bolted latched secured closed",
  "gated openable",
  "open unlocked unlatched unbolted normally-open",
  "unlocking key-shaped",
  "sleeping sleepy asleep resting",
  "awake alert",
  "rideable ridable mountable saddled",
  "drivable driveable steerable",
  "unrideable unridable unmountable",
  "climbable scalable",
  "laddered rope-laddered rope-equipped vine-covered pole-equipped net-equipped scaffolded",
  "stepped stair-stepped spiral-stepped escalator-equipped",
  "ramped",
  "lift-equipped express-lift-equipped freight-lift-equipped",
  "collectible collectable",
  "unclimbable unscalable",
  "tall high",
  "flat thin",
]) {
  const names = group.split(" ");
  for (const name of names) traits.set(name, names[0]);
}
addQualities(traits);
// One substitution, missing/extra letter or adjacent transposition.
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}

export const communityAdjectives = new Map<string, string[]>();
const adjectiveFiles = import.meta.env?.MODE
  ? import.meta.glob("../../../adjectives/*.json", { eager: true, import: "default" })
  : {};
for (const [path, raw] of Object.entries(adjectiveFiles)) {
  const key = path.split("/").at(-1)!.slice(0, -5);
  if (!briefs.has("adjective-" + key) || traits.has(key) || colors.has(key) || lookup(key))
    throw Error("Unknown or duplicate adjective: " + key);
  communityAdjectives.set(key, adjectiveSpec(raw));
  traits.set(key, key);
}
const modifierNames = [...traits.keys(), ...colors.keys()];
// Compound modifiers keep the same meaning in suggestions, creation and edits.
const compound = new RegExp(
  "\\b(?:" +
    modifierNames
      .filter((name) => name.includes("-"))
      .map((name) => name.replaceAll("-", " "))
      .join("|") +
    ")\\b",
  "g",
);
// Keep explicit paint layers out of the ordinary color completion list.
// A space-separated "red painted" from older links still parses unchanged.
const layers = new Map<string, string>();
for (const pigment of [...colors.keys(), "rainbow"]) {
  const layer = pigment + "-painted";
  traits.set(layer, "painted");
  layers.set(layer, pigment);
}
const rewardTraits = new Set([
  "fast",
  "slow",
  "rocket-powered",
  "heavy",
  "light",
  "giant",
  "tiny",
  "caffeinated",
  "decaf",
]);
const fixtures = equipmentFor(
  nouns,
  forms,
  lookup,
  colors.keys(),
  courseFood,
  (word) => colors.has(word) || rewardTraits.has(traits.get(word) ?? ""),
);
// Keep the paint of an attached door and its lock independent on replay.
const fixturesByColor = new Map<string, { name: string; color: string }>();
for (const [name, color] of colors) {
  for (const [suffix, trait] of [
    ["-gated", "gated"],
    ["-keyed", "locked"],
    ["-escalator", "stepped"],
    ["-lift", "lift-equipped"],
    ["-express-lift", "lift-equipped"],
    ["-freight-lift", "lift-equipped"],
  ]) {
    traits.set(name + suffix, trait);
    fixturesByColor.set(name + suffix, { name, color });
  }
}
function normalize(text: string) {
  return searchKey(text).replace(compound, (name) => name.replaceAll(" ", "-"));
}
function afterModifiers(words: string[], start: number) {
  let next = start;
  while (
    next < words.length &&
    !lookup(words.slice(next).join(" ")) &&
    (category(words[next]) || words[next] === "and")
  )
    next++;
  return next;
}
// A trailing space leaves the writer ready for another adjective or a noun.
function modifierSuggestions(draft: string, editing: boolean) {
  const words = draft.split(" ");
  for (let i = 0; i < words.length; i++) {
    const token = words[i];
    if (!token || token === "and" || (!i && ["a", "an", "the"].includes(token))) continue;
    const last = i === words.length - 1;
    if (!last && category(token)) continue;
    if (token.length < 2 || (!last && lookup(words.slice(i).join(" ")))) return [];
    const next = afterModifiers(words, i + 1);
    if (next < words.length && !lookup(words.slice(next).join(" "))) return [];
    const more = next === words.length && !editing;
    const choices: string[] = [];
    for (const key of modifierNames) {
      if (!key.startsWith(token)) continue;
      const phrase =
        [...words.slice(0, i), key, ...words.slice(i + 1)].join(" ") + (more ? " " : "");
      if (phrase.length <= 64 && phrase !== draft) choices.push(phrase);
      if (choices.length === 2) break;
    }
    return choices;
  }
  return [];
}
export function meanings(text: string, selected?: Existing) {
  const draft = normalize(text).trimEnd();
  if (selected && category(draft)) return [];
  const words = draft.replace(/^(a|an|the) /, "").split(" ");
  while (words.length) {
    const tail = words.join(" ");
    if (lookup(tail)) {
      const key = nouns.has(tail)
        ? tail
        : (forms.get(tail) ?? forms.get(tail.replaceAll("-", " ")));
      const entry = key && readings.get(key);
      if (!entry || (selected && selected.word === tail)) break;
      const [label, other, alternative] = entry;
      const second = draft.slice(0, -tail.length) + other;
      if (second.length > 64) break;
      try {
        return [
          { idea: describe(draft, selected), label },
          { idea: describe(second, selected), label: alternative },
        ];
      } catch {
        // Let the normal submit path report an invalid or overlong phrase.
        break;
      }
    }
    if (!category(words[0]) && words[0] !== "and") break;
    words.shift();
  }
  return [];
}
export function suggestions(text: string, editing = false) {
  const draft = normalize(text);
  const names = phraseSuggestions(draft, editing);
  const modifiers = modifierSuggestions(draft, editing);
  if (!modifiers.length) return names;
  const first = !editing && names[0]?.startsWith(draft) ? [names[0]] : [];
  return [...new Set([...first, ...modifiers, ...names])].slice(0, 4);
}
function phraseSuggestions(
  draft: string,
  editing: boolean,
  names?: readonly string[],
  resolve?: (name: string) => string[],
) {
  if (!draft || lookup(draft.trimEnd())) return [];
  const words = draft.split(" ");
  const options = new Set<string>();
  function offer(name: string) {
    if (name.length > 64 || options.size === 4) return;
    for (const choice of resolve?.(name) ?? [name]) {
      if (choice.length <= 64) options.add(choice);
      if (options.size === 4) break;
    }
  }
  for (let i = 0; i < words.length; i++) {
    const tail = words.slice(i).join(" ");
    const prefix = draft.slice(0, draft.length - tail.length);
    if (lookup(tail)) return [...options];
    const noun = nounText(tail);
    const candidate = (key: string) => prefix + (noun === tail ? key : "(" + key + ")");
    const start = noun.replaceAll("-", " ");
    for (const key of names ?? nouns.keys()) {
      if (key.startsWith(start)) offer(candidate(key));
      if (options.size === 4) return [...options];
    }
    const token = words[i];
    if (category(token) || token === "and" || (i === 0 && ["a", "an", "the"].includes(token)))
      continue;
    if (noun.length >= 4) {
      for (const key of names ?? nouns.keys()) {
        if (near(noun, key)) offer(candidate(key));
      }
    }
    // Fix a modifier only if the rest can be applied unchanged.
    const next = afterModifiers(words, i + 1);
    if (
      token.length >= 4 &&
      (lookup(words.slice(next).join(" ")) || (editing && next === words.length))
    ) {
      for (const key of modifierNames) {
        if (near(token, key)) offer(prefix + key + tail.slice(token.length));
      }
    }
    break;
  }
  return [...options];
}
const categories = new Map<string, string>();
for (const group of [
  "striped spotted checked rainbow plain",
  "color-changing colorfast",
  "invisible translucent visible",
  "glowing unlit",
  "sparkly matte",
  "burning icy warm",
  "flammable fireproof",
  "loyal shy angry curious playful independent",
  "hungry fed",
  "drinkable undrinkable",
  "edible inedible",
  "picky herbivorous carnivorous omnivorous meat-loving fruit-loving fish-loving cheese-loving grain-eating vegetable-loving sweet-toothed",
  "candied cheesy meaty fruity fish-flavored",
  "scary gentle",
  "brave cautious",
  "noisy silent",
  "broken repaired",
  "locked open",
  "sleeping awake",
  "caffeinated decaf",
  "electric wired unpowered solar-powered wind-powered",
  "conductive insulated",
  "flying parachuting",
  "winged wingless",
  "rocket-powered self-propelled",
  "heavy light",
  "stationary loose",
  "bouncy firm",
  "metal wooden glass stone fabric ice",
  "sharp blunt",
  "fragile sturdy",
  "young grown",
  "giant tiny",
  "fast slow stopped",
  "triggered activated",
  "spinning nonspinning",
  "jumping grounded",
  "upside-down upright sideways",
  "clockwise counterclockwise",
  "wheeled wheel-less",
  "left right up down",
  "windy calm",
  "rainy dry wet",
  "smoky smokeless",
  "floating sinking swimming diving amphibious",
  "slippery sticky",
  "oily gluey muddy clean",
  "waterproof absorbent",
  "round square",
  "long short",
  "rideable drivable unrideable",
  "climbable laddered stepped ramped lift-equipped unclimbable",
  "flat tall",
]) {
  for (const key of group.split(" ")) categories.set(key, group);
}
// Claims can overlap. Rocket boots use both propulsion and footwear, but
// a plain shoe never spends the rocket and a plain rocket never spends shoes.
// Physics templates are much broader (e.g. "crate" also includes cars).
const families = new Map<string, string>();
for (const group of [
  "grappling hook|grapnel|grappling gun|rope gun|grapple gun|grappling line",
  "climbing harness|belay device",
  "climbing claws|climbing spikes|crampons",
  "ice axe|ice ax|ice pick",
  "pitons|piton",
  "harpoon|harpoon gun|spear gun|speargun",
  "plank|board|wood|timber|lumber|wood plank|wooden plank|floorboard|plank of wood|timber plank|plywood",
  "beam|wood beam|wooden beam|timber beam|girder",
  "bridge|footbridge|walkway|boardwalk|catwalk|wooden bridge|rope bridge|suspension bridge|ice bridge|pedestrian bridge",
  "road|roadway|street|highway|motorway|freeway",
  "log|tree trunk|driftwood",
  "jetty|dock|pier|wharf",
  "spring|trampoline|springboard|jump pad|bounce pad|launch pad|spring deck",
  "bike|bicycle|cycle|mountain bike|road bike|racing bike",
  "plane|airplane|aeroplane|aircraft|jet|jet plane|airliner|biplane|fighter jet|seaplane",
  "helicopter|chopper|helicopter taxi|rescue helicopter|rotorcraft",
  "drone|quadcopter|quadrotor|multirotor|camera drone|delivery drone",
  "airship|blimp|zeppelin",
  "spaceship|rocketship|space shuttle|starship|spacecraft",
  "ufo|saucer|flying saucer",
  "speedboat|motorboat|powerboat|motor boat|speed boat|power boat",
  "kayak|canoe|rowboat|row boat",
  "truck|pickup|pickup truck|lorry|semi truck",
  "skateboard|rocket board|longboard",
  "carpet|magic carpet|flying carpet",
  "glider|hang glider|sailplane|wingsuit|wing suit|hangglider",
  "parachute|paraglider|parasail|parafoil",
  "umbrella|parasol|brolly",
  "sofa|couch|settee",
  "crate|box|wooden box|packing crate",
]) {
  const names = group.split("|");
  for (const name of names) families.set(name, names[0]);
}

// Normalize tool spellings just like requests (e.g. fins → fin). Never
// assign a variant's extra action to its entire family (e.g. jet → plane).
const namedTools = new Map(toolNames);
for (const [name, tool] of toolNames) {
  const noun = useName(name);
  if (!namedTools.has(noun)) namedTools.set(noun, tool);
}

// Placement may add defaults (e.g. "fixed" on a plank). Use the actual
// request for personal builds. Saved courses contain only resolved names.
class CreationWords extends Map<string, string> {
  repeated?: string;
  repeatedNoun = false;
}

export function creationWords(piece: CoursePiece, phrase?: string) {
  let requested = piece.perRacer ?? piece;
  let implicit: string[] = [];
  if (phrase) {
    try {
      requested = describe(piece.fieldTool ? piece.word : phrase, undefined, true);
    } catch {
      // Shorthand such as a raised drawbridge needs the resolved course piece.
    }
  } else if (requested.modifiers.length) {
    implicit = coursePiece(requested.word)?.modifiers ?? [];
  }
  const modifiers = requested.modifiers.filter((word) => !implicit.includes(word));
  let noun = requested.useKey;
  // Dedicated artwork can hide a modifier in a compound noun. Preserve
  // named species like blue jay, and recover ordinary variants like red apple.
  const compound = noun.match(/^(flying|winged) (.+)$/);
  if (compound) {
    modifiers.push(compound[1]);
    noun = useName(compound[2]);
  }
  if (noun.endsWith(" car") || noun === "auto" || noun === "automobile") noun = "car";
  if (requested.balloon) noun = "balloon";
  const spelling = forms.get(requested.word) ?? requested.word;
  if (spelling.endsWith(" " + noun)) {
    const prefix = spelling.slice(0, -(noun.length + 1));
    if (category(prefix)) modifiers.push(prefix);
  }
  const words = new CreationWords();
  const claim = (family: string) => words.set("noun:" + family, noun);
  if (
    piece.thrust ||
    piece.rocketMotor ||
    piece.fieldTool === "thrust" ||
    /(?:^| )(?:jet|rocket)s?(?: |$)|^jetliner$/.test(noun)
  )
    claim("rocket");
  const footwear = /(?:^| )(?:boot|shoe|sneaker|trainer|skate|slipper|sandal|footwear)s?$/;
  if (piece.art === "jetBoots" || (requested.noun !== "fish" && footwear.test(noun)))
    claim("footwear");
  const stock = lookup(requested.word);
  const family =
    families.get(noun) ?? (noun === requested.useKey ? stock?.nounFamily : undefined) ?? noun;
  const tool = piece.fieldTool ?? namedTools.get(noun) ?? namedTools.get(family);
  const reserveActions = (item: CoursePiece) => {
    for (const action of traversalFamilies(item, noun, tool)) claim("effect/" + action);
  };
  reserveActions(piece);
  // Changing an object's form can replace its interaction. Keep the
  // original class as well. Explicit gear has its own action and slot.
  if (!piece.fieldTool && modifiers.length) {
    const original = coursePiece(noun);
    if (original) reserveActions(original);
  }
  if (stock?.nounFamily === "bike") claim("bike");
  if (stock?.canopy === "chute") claim("parachute");
  if (stock?.canopy === "umbrella") claim("umbrella");
  if (stock?.canopy === "wing") claim("glider");
  if (stock?.winged && /(?:^| )wings?(?: pack| backpack)?$/.test(noun)) claim("wing");
  const chassis = requested.useKey.match(
    /^(?:jet|rocket) (car|truck|bike|boat|train|skateboard|sled|wagon)$/,
  );
  if (chassis) claim(chassis[1]);
  claim(family);
  for (const word of modifiers) {
    const pigment = layers.get(word) ?? fixturesByColor.get(word)?.name;
    if (pigment) words.set("adj:" + (colors.get(pigment) ?? pigment), pigment);
    const key = colors.get(word) ?? traits.get(word) ?? word;
    // Routes share a modifier slot so edits replace one another, but
    // only two names for the same equipment should compete in a race.
    const route = routeClaim(key, word);
    if (route) {
      words.set("adj:route:" + route, route);
      // A fitted fixture spends the same noun as a freestanding one.
      const fixture = coursePiece(route);
      if (fixture && fixture.word !== requested.word) {
        for (const [key, label] of creationWords(fixture))
          if (key.startsWith("noun:") && !words.has(key)) words.set(key, label);
      }
    } else words.set("adj:" + key, word);
  }
  // A container cannot be used to smuggle an already claimed noun,
  // adjective or action into the shared field.
  for (const reward of requested.rewards ?? piece.rewards ?? []) {
    const contents = creationWords(reward);
    words.repeated ??= contents.repeated;
    words.repeatedNoun ||= contents.repeatedNoun;
    for (const [key, label] of contents) {
      if (words.has(key) && key.startsWith("noun:")) words.repeatedNoun = true;
      if (words.has(key)) words.repeated ??= words.get(key);
      else words.set(key, label);
    }
  }
  return words;
}

// Sandbox permits the same decoration on distinct objects. Keep class
// collisions visible to levelWords even inside a container or a list.
export function sandboxWords(pieces: readonly CoursePiece[]) {
  const claims = new CreationWords();
  for (const piece of pieces) {
    const keys = creationWords(piece);
    if (keys.repeatedNoun) claims.repeated ??= piece.word;
    for (const key of keys.keys()) {
      if (!key.startsWith("noun:")) continue;
      if (claims.has(key)) claims.repeated ??= piece.word;
      else claims.set(key, piece.word);
    }
  }
  return claims;
}

// A matching lock or machine can inherit a color from another piece.
// Reserve it once even when the original piece is removed or placed last.
export function makerWords(pieces: readonly CoursePiece[]) {
  const claims = pieces.map((piece) => {
    const group = piece.placementGroup;
    const authored = group && singlePiece(group.inputs[group.index]);
    return creationWords(authored && authored.useKey === piece.useKey ? authored : piece);
  });
  pieces.forEach((piece, i) => {
    const group = piece.placementGroup;
    if (!group) return;
    // A single fitting request can equip several rides. Reserve the
    // adjective on the first surviving member, even after removal.
    for (const trait of piece.perRacer ? (group.sharedTraits ?? []) : []) {
      const key = "adj:" + trait;
      if (
        claims.some(
          (other, j) =>
            j < i &&
            pieces[j].perRacer &&
            pieces[j].placementGroup?.source === group.source &&
            other.has(key),
        )
      )
        claims[i].delete(key);
    }
    const pigments =
      piece.keyRing && piece.rewards
        ? piece.rewards.map((key) => key.sampleColor)
        : [piece.lockTint?.name ?? circuitColor(piece)];
    for (const color of pigments) {
      if (!color) continue;
      const key = "adj:" + (colors.get(color) ?? color);
      if (
        !claims.some(
          (words, j) => pieces[j].placementGroup?.source === group.source && words.has(key),
        )
      )
        claims[i].set(key, color);
    }
  });
  return claims;
}

export type MatchClaims = ReadonlyMap<string, { seat: number; word: string }>;
export function levelWords(previous?: MatchClaims) {
  const claims = new Map(previous);
  function conflicts(words: Map<string, string>) {
    // Check before merging into the level. Otherwise a chest containing
    // an apple and a red apple silently collapses both claims into one.
    if (words instanceof CreationWords && words.repeated)
      return [{ seat: null, word: words.repeated, noun: false }];
    const reported = new Set<string>();
    return Array.from(words.keys()).flatMap((key) => {
      const owner = claims.get(key);
      if (!owner) return [];
      const noun = key.startsWith("noun:");
      const message = [owner.seat, noun, owner.word].join(":");
      if (reported.has(message)) return [];
      reported.add(message);
      return [{ ...owner, noun }];
    });
  }
  function claim(seat: number, words: Map<string, string>) {
    if (conflicts(words).length) return false;
    for (const [key, word] of words) claims.set(key, { seat, word });
    return true;
  }
  // Copy only accepted classes. Modifiers describe this course and can
  // decorate a different item next round. A preview cannot mutate history.
  function nextCourse(): MatchClaims {
    return new Map([...claims].filter(([key]) => key.startsWith("noun:")));
  }
  return { claim, conflicts, nextCourse };
}

function category(word: string) {
  // Distinct rewards coexist when a container has several contents.
  if (fixtures.rewardName(word)) return word;
  const print = markings.get(word);
  if (print) return "emblem-" + print.group;
  if (colors.has(word) || traits.get(word) === "unpainted") return "color";
  const key = traits.get(word);
  return key && (categories.get(key) ?? key);
}
// Match the parser's compound modifiers while preserving the maker's original spacing.
export function rejectedModifier(
  text: string,
  word: string,
  selected?: Existing,
  crossing?: (name: string) => ReturnType<typeof coursePiece>,
) {
  const parts = [...text.matchAll(/[^,，\s]+/g)];
  for (let i = 0; i < parts.length; i++) {
    const start = parts[i].index;
    const modifier = normalize(text.slice(start)).split(" ")[0];
    if (!category(modifier)) continue;
    let end = start + parts[i][0].length;
    while (normalize(text.slice(start, end)) !== modifier && i + 1 < parts.length) {
      const next = parts[++i];
      end = next.index + next[0].length;
    }
    const rest = text.slice(0, start) + text.slice(end);
    const repaired = normalize(rest)
      ? crossing
        ? crossing(rest)
        : coursePiece(rest, selected)
      : selected;
    if (repaired?.word === word) return { start, end };
  }
}

// Map the rejected suffix back to the original input only on a miss. Accepted
// phrases can contain articles, comma separators and multiword modifiers.
export class UnknownWord extends Error {
  readonly start: number;
  readonly end: number;
  constructor(text: string, remaining: string[], modifier = false) {
    const tail = remaining.join(" ");
    const token = [...text.matchAll(/[^,，\s]+/g)].find(
      (part) => normalize(text.slice(part.index)).trimEnd() === tail,
    );
    const wrapped = !modifier && token && nounText(tail) !== tail;
    const start = (token?.index ?? 0) + (wrapped ? 1 : 0);
    const end =
      modifier && token
        ? start + token[0].length
        : text.replace(/[,，\s]+$/, "").length - (wrapped ? 1 : 0);
    super(`I don’t know “${text.slice(start, end)}” yet.`);
    this.start = start;
    this.end = end;
  }
}

type Existing = { word: string; modifiers: string[] };
const movementTraits = new Set([
  "jumping",
  "flying",
  "winged",
  "floating",
  "sinking",
  "swimming",
  "amphibious",
  "diving",
  "wheeled",
  "drivable",
  "parachuting",
  "rocket-powered",
  "heavy",
]);

function objectPhrase(modifiers: string[], word: string) {
  // An edited panda stays full size even if its new color is red. The parser
  // prefers the longest noun after each modifier, so check every suffix.
  if (!modifiers.length) return word;
  // Keep separate edits separate on reload. "light and blue" describes
  // weight and color, while "light (blue jay)" keeps the species intact.
  const prefix = modifiers.join(" ").replace(compound, (pair) => pair.replaceAll(" ", " and "));
  const phrase = prefix + " " + word;
  const ambiguous =
    normalize(phrase) !== prefix + " " + normalize(word) ||
    modifiers.some((_, i) => lookup([...modifiers.slice(i), word].join(" ")));
  return ambiguous ? prefix + " (" + word + ")" : phrase;
}

function nounStart(head: string[]) {
  const i = afterModifiers(head, 0);
  return lookup(head.slice(i).join(" ")) ? i : undefined;
}

const climbFixtures = new Map([
  ["rope-equipped", "climbing rope"],
  ["vine-covered", "ivy"],
  ["net-equipped", "cargo net"],
  ["pole-equipped", "fire pole"],
  ["scaffolded", "scaffolding"],
]);

function liftFixture(word: string) {
  if (word === "express-lift-equipped" || word.endsWith("-express-lift")) return "express lift";
  if (word === "freight-lift-equipped" || word.endsWith("-freight-lift")) return "freight lift";
  return "lift";
}

function routeClaim(trait: string, word: string) {
  if (trait === "lift-equipped") return liftFixture(word);
  if (trait === "laddered")
    return climbFixtures.get(word) ?? (word === "rope-laddered" ? "rope ladder" : "ladder");
  if (trait === "stepped") {
    if (word === "escalator-equipped" || fixturesByColor.has(word)) return "escalator";
    return word === "spiral-stepped" ? "spiral stairs" : "stairs";
  }
  if (trait === "ramped") return "ramp";
}

// Explicit flight turns flat textiles into steerable carpets. A plain
// textile keeps its normal role, including when used as a collectible.
const flyingTextiles = new Set([
  "carpet",
  "rug",
  "blanket",
  "sheet",
  "bedsheet",
  "towel",
  "tablecloth",
  "tapestry",
  "quilt",
  "duvet",
  "curtain",
]);

function flyingTextile(word: string, modifiers: Iterable<string>) {
  if (!flyingTextiles.has(useName(word))) return false;
  for (const m of modifiers)
    if (traits.get(m) === "flying" || traits.get(m) === "winged") return true;
  return false;
}

const materialRigidity: Record<Material, Rigidity> = {
  fabric: 3,
  wood: 8,
  ice: 9,
  glass: 9,
  metal: 10,
  stone: 10,
};

export function describe(text: string, selected?: Existing, course = false) {
  const invalid = invalidDraft(text);
  if (invalid) throw Error(invalid);
  const name = normalize(text).trimEnd();
  const bare = name.replace(/^(a|an|the) /, "");
  const phrase = fixtures.servingPhrase(
    course ? bare.replace(/^(.+?) (?:that is |is )?on fire$/, "burning $1") : bare,
  );
  const tail = trailingTraits(phrase, nounStart, fixtures);
  if (tail?.error) throw new UnknownWord(text, tail.error.split(" "));
  const words = tail?.words ?? phrase.split(" ");
  if (!name) throw Error("Name something to create.");
  const modifiers = new Map<string, string>();
  function add(word: string) {
    const key = category(word);
    if (traits.get(word) === "clean" || traits.get(word) === "unpainted")
      modifiers.delete("painted");
    if (traits.get(word) === "firm") modifiers.delete("spring-loaded");
    if (
      traits.get(word) === "spring-loaded" &&
      traits.get(modifiers.get("bouncy") ?? "") === "firm"
    )
      modifiers.delete("bouncy");
    // Map.set alone leaves a repeated motion word before a later "fixed".
    // Preserve the order of the last pin and movement commands.
    const trait = traits.get(word);
    if (trait === "linked" && key && modifiers.get(key) === "normally-on") return;
    // "A blue lock I can unlock" confirms the lock without repainting it.
    if (
      key &&
      (word === "locked" || word === "openable") &&
      fixturesByColor.has(modifiers.get(key) ?? "")
    )
      return;
    // "With stairs I can climb" confirms the attached route.
    if (
      key &&
      trait === "climbable" &&
      ["laddered", "stepped", "ramped", "lift-equipped"].includes(
        traits.get(modifiers.get(key) ?? "") ?? "",
      )
    )
      return;
    if (key && trait && (trait === "stationary" || movementTraits.has(trait)))
      modifiers.delete(key);
    if (key) modifiers.set(key, word);
  }
  // "orange" can paint the selected bell. In "a tiny orange" the article
  // keeps the noun even when every word also works as a modifier.
  if (
    selected &&
    !tail &&
    (!lookup(phrase) || name === words[0]) &&
    words.some(category) &&
    words.every((w) => w === "and" || category(w)) &&
    (phrase === name || afterModifiers(words, 0) === words.length)
  ) {
    selected.modifiers.forEach(add);
    words.forEach(add);
    words.splice(0, words.length, selected.word);
  }
  while (!lookup(words.join(" ")) && words.length > 1) {
    const word = words[0];
    if (category(word)) add(word);
    else if (word !== "and") {
      // A selection supplies the noun when only adjectives follow the typo.
      const rest = words.slice(1);
      if (
        (selected && rest.some(category) && rest.every((w) => w === "and" || category(w))) ||
        rest.some((_, i) => lookup(rest.slice(i).join(" ")))
      )
        throw new UnknownWord(text, words, true);
      break;
    }
    words.shift();
  }
  const requested = nounText(words.join(" "));
  const age = modifiers.get(category("young")!);
  const word =
    age && traits.get(age) === "grown" ? (lookup(requested)?.maturesTo ?? requested) : requested;
  // Preserve the saved noun when a driver turns jump fuel into a vehicle.
  const boarding = traits.get(modifiers.get(category("drivable")!) ?? "");
  const pilot = course && (boarding === "drivable" || boarding === "rideable");
  const carpet = course && flyingTextile(word, modifiers.values());
  const base = lookup(
    carpet ? "flying carpet" : pilot && useName(word) === "rocket" ? "rocket ship" : word,
  );
  if (!base) throw new UnknownWord(text, words);
  // Riding is intrinsic to a cable. Asking for a ride does not add
  // a saddle or turn the anchored wire into a loose vehicle.
  if (base.cableRate && boarding === "rideable") modifiers.delete(category("rideable")!);
  // Restoring an ice floe's original material removes the previous override.
  const materialKey = category("ice")!;
  if (base.material === "ice" && modifiers.get(materialKey) === "ice")
    modifiers.delete(materialKey);
  // Make the built-in lock explicit so opening it always fits in the phrase budget.
  if (
    ((base.hasLock && !(course && base.doorway)) || (course && base.lootContainer === "safe")) &&
    !modifiers.has(category("locked")!)
  )
    add("locked");
  const hue = modifiers.get("color");
  const color = colors.get(hue ?? "");
  const applied = Array.from(modifiers.values());
  // "Active" normally starts a conveyor. On a volcano it means erupting.
  if (course && base.landform === "volcano") {
    let state = false;
    for (let i = applied.length - 1; i >= 0; i--) {
      const m = applied[i];
      if (!["active", "inactive", "dormant", "extinct"].includes(m) && traits.get(m) !== "burning")
        continue;
      if (state) applied.splice(i, 1);
      else if (m === "active") applied[i] = "erupting";
      state = true;
    }
  }
  // A bare edit like "hot" on a dog must still name a burning animal
  // when the resulting phrase is parsed without the selection on reload.
  const last = applied.at(-1);
  if (last) {
    const collision = last + " " + word;
    const alternative = readings.get(forms.get(collision) ?? collision)?.[1].split(" ");
    if (alternative && traits.get(last) && traits.get(last) === traits.get(alternative[0]))
      applied[applied.length - 1] = alternative[0];
  }
  let resolved = objectPhrase(applied, word);
  // Three keycard modifiers can exceed the saved name limit even when
  // the maker's phrase is short. Use a readable, replayable list instead.
  if (resolved.length > 64 && (base.keyRing || base.lootContainer || base.pack)) {
    const contents = applied.filter(fixtures.rewardName);
    const keys = contents.map((m) => fixtures.rewardName(m)!);
    if (keys.length > 1 && fixtures.keyList(keys.join(" and "))?.join(" ") === contents.join(" ")) {
      const type = keys[0].split(" ").slice(1).join(" ");
      const hues = keys.map((key) => key.split(" ")[0]);
      const list =
        type && keys.every((key, i) => colors.has(hues[i]) && key === hues[i] + " " + type)
          ? hues.slice(0, -1).join(", ") + " and " + hues.at(-1) + " " + type + "s"
          : keys.join(" and ");
      const outer = applied.filter((m) => !contents.includes(m));
      resolved =
        base.keyRing && !outer.length ? list : objectPhrase(outer, word) + " with a set of " + list;
    }
  }
  if (base.hatchesTo && [...applied, base.hatchesTo].join(" ").length > 64)
    throw Error("Remove a word to leave room for the hatchling.");
  if (base.cooksTo && [...applied, base.cooksTo].join(" ").length > 64)
    throw Error("Remove a word to leave room for the cooked food.");
  if (base.grows && [...applied, "rooted", base.grows].join(" ").length > 64)
    throw Error("Remove a word to leave room for the grown plant.");
  if (resolved.length > 64) throw Error("Remove a word to keep the phrase within 64 characters.");
  // Defaults first. Preserve the word in saved phrases, but resolve its existing
  // components with the same category precedence as explicit edits.
  const effective = new Map<string, string>();
  const inherited = defaultsByNoun.get(word);
  for (const w of inherited ? [inherited, ...applied] : applied) {
    for (const component of communityAdjectives.get(w) ?? [w]) {
      const key = category(component);
      if (key) effective.set(key, component);
    }
  }
  const mods = new Set([...effective.values()].map((w) => traits.get(w)));
  // A motor is equipment. It supplies the old default boost unless
  // the player has also specified a pace.
  if (mods.has("motorized") && !effective.has(category("fast")!)) mods.add("fast");
  const has = (key: string) => mods.has(key);
  const young = has("young") && !base.maturesTo;
  const size = (has("giant") ? 1.65 : has("tiny") ? 0.55 : 1) * (young ? 0.6 : 1);
  // Extend vertical routes upward and horizontal decks lengthwise.
  const upright = base.climbPath === "vertical" && base.h > base.w;
  const length = has("long") ? 1.5 : has("short") ? 0.6 : 1;
  const width = Math.min(960, base.w * size * (upright ? 1 : length));
  const height =
    base.noun === "ball"
      ? width
      : Math.max(
          10,
          base.h * size * (upright ? length : 1) * (has("tall") ? 2 : has("flat") ? 0.5 : 1),
        );
  const round = has("round") || (base.noun === "ball" && !has("square"));
  const shaped = has("square") || (has("round") && base.noun !== "ball");
  // Keep the footprint comparable for long thin objects such as planks.
  const span = Math.min(420, Math.max(12, Math.sqrt(width * height)));
  const w = shaped ? span : width;
  const h = shaped ? span : height;
  const material: Material | undefined = has("metal")
    ? "metal"
    : has("wooden")
      ? "wood"
      : has("glass")
        ? "glass"
        : has("stone")
          ? "stone"
          : has("fabric")
            ? "fabric"
            : has("ice")
              ? "ice"
              : base.metal
                ? "metal"
                : base.material;
  const metal = material === "metal";
  // Rate the assembled object. A coil can flex even when the wire is steel.
  // Weight, anchoring and restitution remain independent properties.
  const rigidity = (): Rigidity => {
    if (has("firm")) return 10;
    if (has("bouncy") || has("spring-loaded") || base.noun === "spring") return 5;
    if (material && modifiers.has(materialKey)) return materialRigidity[material];
    if (base.rigidity !== undefined) return base.rigidity;
    if (base.art === "cushion" || (base.bouncy && !metal && material !== "stone")) return 5;
    if (material) return materialRigidity[material];
    if (base.waterDrop || base.noun === "cloud") return 0;
    return 5;
  };
  // Replacing steel or stone with wood or ice removes the material's weight.
  // Explicit weight still wins, and size limits are evaluated separately.
  const lighterMaterial =
    (has("wooden") || has("ice")) &&
    (base.courseCargo || base.courseSurface) &&
    (base.metal || base.material === "stone");
  const heavy =
    !has("light") &&
    (has("heavy") || has("metal") || has("stone") || (base.heavy && !lighterMaterial));
  const swimming =
    has("amphibious") || has("swimming") || has("diving") || (!!base.swimming && !has("sinking"));
  const diving =
    has("diving") || (!!base.diving && !has("swimming") && !has("floating") && !has("sinking"));
  const winged = has("winged") || (!!base.winged && !has("wingless"));
  const flying =
    has("flying") ||
    (!has("wingless") && !has("parachuting") && !swimming && !heavy && (winged || base.flying));
  // A giant bird or an animal given flight can carry its creator. Leave
  // ordinary small birds free to roam unless the player supplies a saddle.
  const flyingMount =
    flying &&
    (base.noun === "bird" || base.animal) &&
    (has("giant") || has("winged") || has("flying"));
  const descent = !flying && !has("sleeping") && (base.canopy || has("parachuting"));
  // Ice supplies its own chill. A separately applied icy coating survives a material swap.
  const naturallyCold = material === "ice" || (base.cold && base.material !== "ice");
  // "Hot" describes a serving. Explicit fire and incubation still work.
  const serving = (!!base.drinkable || courseFood(base)) && !base.needsPower;
  const heat = effective.get(category("hot")!);
  const heatedServing = serving && (heat === "hot" || heat === "warm" || heat === "steaming");
  const menuName =
    serving && base.drinkable && !heat ? (forms.get(word.replaceAll("-", " ")) ?? word) : "";
  const cold =
    has("icy") ||
    (naturallyCold && !has("burning") && !has("warm")) ||
    /\b(iced|chilled|cold|ice) /.test(menuName);
  const wet = has("wet");
  const flame =
    !wet && !cold && !has("fireproof") && !heatedServing && (has("burning") || base.flame);
  let servingTemperature: "hot" | "cold" | undefined;
  if (serving && !flame) {
    if (cold) servingTemperature = "cold";
    else if (heatedServing || /\b(hot|warm|steamed) /.test(menuName)) servingTemperature = "hot";
  }
  const gateTint = fixturesByColor.get(modifiers.get(category("gated")!) ?? "");
  const lockTint = fixturesByColor.get(modifiers.get(category("locked")!) ?? "") ?? gateTint;
  const locked = has("locked");
  const doorway = !!base.doorway && (locked || has("open"));
  const broken = has("broken");
  const halted = broken || has("sleeping") || has("stopped");
  const stopped = halted || locked;
  const airflow =
    has("calm") || stopped
      ? 0
      : (base.airflow ?? (has("windy") ? 1 : 0)) * (has("fast") ? 1.5 : has("slow") ? 0.55 : 1);
  const outlet = has("left")
    ? "left"
    : has("right")
      ? "right"
      : has("up")
        ? "up"
        : has("down")
          ? "down"
          : (base.outlet ?? "right");
  // Appetite temporarily takes priority. Keep disposition in the phrase
  // so a friendly pet resumes following the player after its meal.
  const fed = has("fed");
  const disposition = has("independent")
    ? undefined
    : ((["loyal", "shy", "angry", "curious", "playful"] as const).find(has) ?? base.mood);
  function mappedTrait<T>(options: ReadonlyMap<string, T>) {
    for (const key of mods) if (key && options.has(key)) return options.get(key);
  }
  const diet: Diet | undefined = has("picky")
    ? base.seeks === "toy"
      ? "meat"
      : !base.seeks || base.seeks === "produce"
        ? "plants"
        : base.seeks
    : mappedTrait(diets);
  const adult =
    has("grown") || base.hatchesTo || base.cooksTo || base.grows
      ? undefined
      : (base.maturesTo ?? (young ? word : undefined));
  const grownName =
    adult &&
    [
      ...applied.filter(
        (w) => category(w) !== category("young") && category(w) !== category("hungry"),
      ),
      "fed",
      adult,
    ].join(" ");
  const maturesTo = grownName && grownName.length <= 64 ? adult : undefined;
  const hungry =
    has("hungry") ||
    (!fed &&
      (maturesTo !== undefined ||
        diet !== undefined ||
        (disposition === "hungry" && resolved.length <= 60)));
  const thirsty = has("thirsty");
  const mood: Mood | undefined = thirsty
    ? "thirsty"
    : hungry
      ? "hungry"
      : disposition === "hungry"
        ? undefined
        : disposition;
  const added = mappedTrait(flavors);
  const flavor: Flavor | undefined =
    added ??
    base.flavor ??
    (base.lure === "toy" || base.lure === "produce" ? undefined : base.lure);
  const edible =
    !has("inedible") &&
    (has("edible") || !!added || (!!base.lure && base.lure !== "toy" && !base.applies));
  // Give ordinary cargo and furniture the same controls as an explicit
  // steering wheel. Keep the motor on existing machinery doing its own job.
  const motorChassis =
    course &&
    has("motorized") &&
    !boarding &&
    (base.courseCargo || base.courseSurface) &&
    !base.climbPath &&
    !has("lift-equipped") &&
    !has("stepped") &&
    !base.mountAction &&
    !base.conveyor &&
    !base.airflow &&
    !base.launchSpeed &&
    !base.spin &&
    !base.pinned &&
    !has("wheel-less");
  const drive = has("drivable") || motorChassis;
  const chassis =
    drive && !flying && !swimming && !has("floating") && !riverCraft(base) && !base.iceGrip;
  const amphibious = has("amphibious") && !base.animal && base.noun !== "fish";
  const wheels = has("wheeled") || ((!!base.wheels || chassis || amphibious) && !has("wheel-less"));
  // Route thrust into steering on vehicles. Standalone rockets and packs
  // still grant a midair jump, including the wheeled toy rocket.
  const rocketMotor =
    course &&
    !base.thrust &&
    (base.rocketMotor || has("rocket-powered")) &&
    (wheels || !!base.iceGrip || base.mountAction === "Drive" || drive);
  const pace =
    (base.wheels && !wheels ? 0 : base.speed) ||
    (mood || wheels || swimming || (winged && flying) || has("self-propelled") ? 105 : 0);
  const routeTint = fixturesByColor.get(modifiers.get(category("stepped")!) ?? "");
  const escalator = (has("stepped") && !!routeTint) || applied.includes("escalator-equipped");
  const belt =
    base.conveyor ?? (escalator ? lookup("escalator")!.conveyor! : has("conveying") ? 160 : 0);
  const reverseSteps = (base.art === "escalator" || escalator) && has("down");
  // A lock controls entry. Opening it must leave the escalator motor ready.
  const conveyor =
    !belt || halted || (locked && !escalator)
      ? 0
      : (has("left") || reverseSteps ? -1 : has("right") ? 1 : Math.sign(belt)) *
        (has("fast") ? 360 : has("slow") ? 60 : Math.abs(belt));
  const rotating = base.spin || has("spinning") || has("clockwise") || has("counterclockwise");
  const spin =
    !rotating || stopped || has("nonspinning")
      ? 0
      : (has("counterclockwise") ? -1 : 1) *
        (base.spin ?? 2.4) *
        (has("fast") ? 1.8 : has("slow") ? 0.45 : 1);
  const motorSpeed = has("slow") ? 125 : has("fast") ? 310 : Math.max(250, pace);
  const speed =
    (rotating && !pace) || stopped || (base.airflow && !mood)
      ? 0
      : rocketMotor
        ? motorSpeed
        : belt
          ? base.speed
          : has("fast")
            ? 210
            : has("slow")
              ? 36
              : mood === "angry"
                ? pace * 1.5
                : pace;
  const resonance = material === "fabric" ? 0.42 : material === "wood" ? 0.8 : 1;
  const range = has("noisy") ? Math.max(240, (base.noise ?? 0) * 1.45) : (base.noise ?? 0);
  const surfaceColor =
    base.courseCargo || base.courseSurface
      ? has("wooden")
        ? "#cf9050"
        : has("metal")
          ? "#8f9bac"
          : has("stone")
            ? "#968d92"
            : undefined
      : undefined;
  const coating =
    (["oily", "gluey", "muddy"] as const).find(has) ??
    (has("clean") ? undefined : base.initialCoating);
  const paint =
    broken || has("sleeping") ? undefined : (base.paint ?? (has("painting") ? "brush" : undefined));
  const painted = has("painted");
  const layer = painted
    ? (layers.get(modifiers.get("painted") ?? "") ??
      (has("rainbow") ? "rainbow" : color && hue ? hue : "red"))
    : undefined;
  const unpainted =
    !painted &&
    !paint &&
    !base.applies &&
    !base.cleaner &&
    !has("cleaning") &&
    (has("unpainted") || (base.art === "canvas" && !color && !has("rainbow")));
  const pigment =
    layer ??
    (has("rainbow")
      ? "rainbow"
      : color && hue
        ? hue
        : base.paint === "pen"
          ? "black"
          : base.paint === "can"
            ? "blue"
            : base.paint === "brush"
              ? "pink"
              : "red");
  const waterproof = has("waterproof") || (!!base.waterproof && !has("absorbent"));
  const switchedOff = has("triggered");
  const connected =
    !broken && !has("insulated") && !(base.electrical === "switch" && (stopped || switchedOff));
  const nativePower =
    !has("electric") &&
    !has("wired") &&
    !has("unpowered") &&
    !has("solar-powered") &&
    !has("wind-powered");
  const solar = has("solar-powered") || (nativePower && base.electrical === "panel");
  const windPowered = has("wind-powered") || (nativePower && base.electrical === "windmill");
  const generator = solar || windPowered;
  const sensor: Traits["sensor"] = solar ? "sundial" : windPowered ? "wind" : base.sensor;
  const powerSource =
    !generator &&
    connected &&
    !stopped &&
    !has("unpowered") &&
    !has("wired") &&
    (has("electric") || !!base.powerSource);
  const needsPower =
    generator || has("unpowered") || has("wired") || (!!base.needsPower && !has("electric"));
  // Parking stops autonomous movement. A rider can still ask for a jump.
  const leap = !flying && !has("grounded") ? (heavy ? 0.67 : 1) : 0;
  const jumpSpeed = (has("jumping") ? 465 : (base.jumpSpeed ?? 0)) * leap;
  const outputs = {
    rain: !has("dry") && (has("rainy") || !!base.rain),
    thrust:
      stopped || rocketMotor || has("self-propelled")
        ? 0
        : (has("rocket-powered") ? 320 : (base.thrust ?? 0)) *
          (has("fast") ? 1.42 : has("slow") ? 0.52 : 1) *
          (heavy ? 0.6 : 1),
    jumpSpeed: stopped ? 0 : jumpSpeed,
    launchSpeed: stopped
      ? 0
      : has("spring-loaded")
        ? 625
        : has("firm")
          ? 0
          : (base.launchSpeed ?? 0),
    beam:
      has("sleeping") || has("unlit")
        ? 0
        : Math.min(810, (base.beam ?? (has("scanning") ? 350 : 0)) * size),
    spin,
    glow: has("unlit") ? 0 : has("glowing") ? 175 : (base.glow ?? 0),
    magnetic: has("magnetic") || base.magnetic,
    airflow,
    conveyor,
    broodRange:
      cold || has("sleeping") || locked
        ? 0
        : (base.broodRange ?? (has("warm") && !heatedServing ? 135 : 0)) * size,
    cookRange: cold || has("sleeping") ? 0 : (base.cookRange ?? 0) * size,
    noise: has("silent") || has("sleeping") ? 0 : Math.min(480, range * size * resonance),
    spray:
      has("sleeping") || has("dry") ? 0 : (base.spray ?? (has("firefighting") ? 130 : 0)) * size,
  };
  // Every phrase resolves to movement and use capabilities independently.
  // Docks and decks inherit an anchor for placement. Only an explicit
  // release can lift it. Axles, launch pads and switches keep their mounts.
  const releaseSurface =
    base.courseSurface && !base.launchSpeed && (has("loose") || has("sinking"));
  // Use the standalone climb's width, material color and drawing on the host.
  // A fitted route replaces the building's standard equipment.
  const fixture = has("laddered")
    ? climbFixtures.get(modifiers.get(category("laddered")!) ?? "")
    : has("stepped") || has("ramped") || has("lift-equipped") || has("unclimbable")
      ? undefined
      : base.defaultClimb;
  const builtInSteps = fixture === "stairs";
  const fittedClimb = fixture && !builtInSteps ? lookup(fixture) : undefined;
  const liftName = modifiers.get(category("lift-equipped")!) ?? "";
  const fittedLift = course && has("lift-equipped") ? lookup(liftFixture(liftName)) : undefined;
  const pinned = !!fittedLift || (!!base.pinned && !releaseSurface);
  const fixed = doorway || pinned || has("stationary") || base.art === "gust" || !!base.conveyor;
  // Narrow ladders travel upright. The grip still sweeps the whole
  // ladder for headroom, including the taller metal rescue variants.
  const handLadder =
    course && base.art === "ladder" && upright && has("light") && w <= 46 && h <= 192;
  const handling = fixed
    ? ("anchored" as const)
    : flying || (!handLadder && (w > 100 || h > 96 || w * h > 6500)) || spin || flame
      ? ("push" as const)
      : ("carry" as const);
  // A soft food inherits bounce in the kitchen. In a race its default
  // action is Eat. Keep explicit mechanisms and saved fixed platforms.
  const snack =
    course &&
    edible &&
    courseFood(base) &&
    !fixed &&
    !has("activated") &&
    !has("triggered") &&
    !has("spring-loaded");
  const bouncy = has("bouncy") || (base.bouncy && !has("firm") && !snack);
  const device = Object.values(outputs).some(Boolean) || !!sensor || bouncy;
  const switchable = base.electrical === "switch" && !has("insulated") && !stopped;
  const trigger = switchable
    ? ("switch" as const)
    : device
      ? ("device" as const)
      : powerSource || switchedOff || has("activated")
        ? ("source" as const)
        : undefined;
  const supplies =
    !switchedOff &&
    (powerSource ||
      (trigger === "source" && has("activated") && connected && !needsPower && !stopped));
  return {
    ...base,
    rocketMotor,
    concept: subject(word, forms.get(word) ?? word, base.concept),
    mountAction:
      base.mountAction ??
      ((has("rideable") || flyingMount) && !wheels
        ? ("Ride" as const)
        : drive
          ? ("Drive" as const)
          : undefined),
    unrideable: has("unrideable"),
    riderJumpSpeed:
      jumpSpeed ||
      (base.riderJumpSpeed ?? (base.animal === "horse" || base.ballStyle === "shell" ? 455 : 0)) *
        leap,
    attachedLift: fittedLift
      ? {
          w: fittedLift.freight ? w : Math.min(58, w),
          color: routeTint?.color ?? fittedLift.color,
        }
      : undefined,
    liftRate: fittedLift?.liftRate ?? base.liftRate,
    freight: fittedLift?.freight ?? base.freight,
    motorTint: routeTint,
    attachedSteps: escalator
      ? ("escalator" as const)
      : applied.includes("spiral-stepped")
        ? ("spiral" as const)
        : has("stepped") || builtInSteps
          ? ("stairs" as const)
          : has("ramped")
            ? ("ramp" as const)
            : undefined,
    attachedClimb: fittedClimb
      ? {
          art: fittedClimb.art,
          w: fittedClimb.w,
          color: fittedClimb.color,
        }
      : has("laddered")
        ? applied.includes("rope-laddered")
          ? ("rope ladder" as const)
          : ("ladder" as const)
        : undefined,
    climbPath: has("unclimbable")
      ? undefined
      : builtInSteps || has("stepped") || has("ramped")
        ? ("steps" as const)
        : has("laddered") || fittedClimb || fittedLift
          ? ("vertical" as const)
          : (base.climbPath ??
            (has("climbable") || (base.art === "stone" && w >= 46 && h >= 40)
              ? ("face" as const)
              : undefined)),
    handling,
    linked: has("linked"),
    normallyOpen: applied.includes("normally-open"),
    normallyOn: applied.includes("normally-on"),
    trigger: broken ? undefined : trigger,
    switchedOff,
    broken,
    repairTool: base.repairTool,
    repairs:
      !broken &&
      !locked &&
      !has("sleeping") &&
      (!!base.repairs || !!base.repairTool || has("repairing")),
    oneWay: !doorway && !round && w >= 48 && h <= 42 && w >= h * 2,
    ...(broken || needsPower || switchedOff ? offline : outputs),
    outputs: broken || switchedOff ? offline : outputs,
    powerSource: supplies,
    needsPower,
    sensor,
    solar,
    windPowered,
    sensing:
      !!sensor &&
      !switchedOff &&
      connected &&
      !stopped &&
      (generator || !needsPower) &&
      !powerSource,
    readingCount: 0,
    lightAngle: 0,
    electrical: base.electrical,
    surface: base.surface,
    applies: base.applies,
    gripFactor: base.gripFactor,
    coating,
    waterproof,
    paint,
    paintTool: base.paint,
    colorChanging:
      !paint &&
      !base.cleaner &&
      !base.applies &&
      !has("cleaning") &&
      !has("sleeping") &&
      !has("colorfast") &&
      (has("color-changing") || !!base.colorChanging),
    sampleColor: layer ?? (has("rainbow") ? "rainbow" : color ? hue : undefined),
    pigment,
    unpainted,
    painted,
    wet,
    mist: base.mist,
    smoky: !wet && (has("smoky") || (!!base.mist && !has("smokeless"))),
    cleaner: !broken && !has("sleeping") && (has("cleaning") || !!base.cleaner),
    conductive: connected && !has("unpowered") && (metal || has("conductive")),
    acceptsPower: connected && !has("unpowered"),
    energized: supplies,
    // Explicit undefined values clear optional traits on in-place noun changes.
    art: base.art,
    ballStyle: base.ballStyle,
    tool: base.tool,
    instrument: base.instrument,
    soundRange: broken ? 0 : outputs.noise,
    kitchen: base.kitchen,
    vessel: base.vessel,
    servingTemperature,
    caffeinated: !has("sleeping") && !has("decaf") && (has("caffeinated") || !!base.caffeinated),
    balloon: base.balloon,
    balloonLift:
      base.balloon && flying && !((drive || has("rideable")) && base.balloon === "basket")
        ? (base.balloon === "basket" ? 176 : 132) * Math.sqrt(size) * (has("light") ? 1.25 : 1)
        : 0,
    canopy: base.canopy,
    fallSpeed: descent
      ? (base.canopy === "umbrella" ? 104 : 62) * (heavy ? 2.25 : has("light") ? 0.7 : 1)
      : 0,
    hatchesTo: base.hatchesTo,
    nursery: base.nursery,
    cooksTo: cold || has("fireproof") ? undefined : base.cooksTo,

    wheels,
    mood,
    round,
    shaped,
    winged,
    propelled: has("self-propelled"),
    rotor: base.rotor,
    optic: base.optic,
    aquatic: base.aquatic,
    fishing: base.aquatic === "rod",
    swimming,
    diving,
    pinned,
    returns: !!base.returns,
    role: base.role,
    interest: base.interest,
    treasure: !!base.treasure || modifiers.get("color") === "golden",
    reading: !!base.reading,
    pollinator: !!base.pollinator,
    brave: has("brave") || (!!base.brave && !has("cautious")),
    scary: has("scary") || (!!base.scary && !has("gentle")),
    hasBelt: !!belt,
    hasWind: !!base.airflow || has("windy"),
    hasMagnet: outputs.magnetic,
    material,
    cuts:
      broken || has("blunt") || has("sleeping")
        ? undefined
        : has("sharp")
          ? [...new Set([...(base.cuts ?? []), ...sharpEdges])]
          : base.cuts,
    reinforced: has("sturdy"),
    pattern: layer
      ? layer === "rainbow"
        ? "rainbow"
        : undefined
      : has("plain")
        ? undefined
        : has("striped")
          ? "striped"
          : has("spotted")
            ? "spotted"
            : has("rainbow")
              ? "rainbow"
              : has("checked")
                ? "checked"
                : base.pattern,

    sparkle: has("sparkly"),
    opacity: has("invisible") ? (course ? 0.22 : 0) : has("translucent") ? 0.42 : 1,
    grows: base.grows,
    waterDrop: !!base.waterDrop,
    respondsToFire: !!base.respondsToFire || has("firefighting"),

    outlet,
    animal: base.animal,
    thirsty,
    drinkable: !has("undrinkable") && (has("drinkable") || !!base.drinkable),
    hungry,
    maturesTo,
    grownName: maturesTo ? grownName : undefined,
    fed,
    edible,
    pickupOnly: false,
    waterRide: false,
    placeOnWater: false,
    roadRide: false,
    flavor,
    diet,
    meal: diet ? mealNames[diet] : "food",
    seeks: fed && base.seeks !== "toy" ? undefined : base.seeks,
    lure: added === "fruit" || added === "sweet" ? "produce" : (added ?? base.lure),
    name: resolved,
    plural: pluralsOnly.has(word.replaceAll("-", " ")),
    initialAngle: has("upside-down")
      ? Math.PI
      : has("sideways")
        ? Math.PI / 2
        : has("upright")
          ? 0
          : undefined,
    modifiers: applied,
    emblem: applied.filter((w) => markings.has(w)).join(" "),
    fragile:
      !has("sturdy") &&
      (has("fragile") ||
        has("glass") ||
        (!!base.fragile && !has("metal") && !has("wooden") && !has("stone") && !has("fabric"))),
    tempting: has("irresistible"),
    doorway,
    gateHeight: 0,
    gateTint,
    lockTint,
    passage: doorway && has("open"),
    locked,
    open: has("open"),
    lootKind: undefined as Traits["lootKind"],
    lootContainer: course ? base.lootContainer : undefined,
    pack: base.pack,
    keyType: base.keyType,
    unlocks: !broken && !locked && !has("sleeping") && (!!base.keyType || has("unlocking")),
    sleeping: has("sleeping"),
    word,
    useKey: carpet && useName(word) === "carpet" ? useName("flying carpet") : useName(word),
    objectSpec: base.objectSpec,
    reacting: false,
    w,
    h,
    color: layer
      ? colors.get(layer)
      : unpainted
        ? "#f5eedc"
        : paint && !color
          ? colors.get(pigment)
          : (color ?? (has("glass") ? "#9defef" : cold ? "#a9ebff" : (surfaceColor ?? base.color))),
    cold,
    flame,
    flammable:
      !cold &&
      !has("fireproof") &&
      (has("flammable") ||
        has("wooden") ||
        has("fabric") ||
        (base.flammable && !metal && !has("glass") && !has("stone") && !has("ice"))),
    heavy,
    flying,
    metal,
    lift:
      !broken && !spin && (flying || base.canopy || base.aquatic === "rod") && !has("sleeping")
        ? Math.max(base.lift, winged ? 1.15 : 0) * w * h
        : 0,

    // Speed applies to the rider, even when placement anchors the ramp.
    slideRate: base.slideRate && base.slideRate * (has("slow") ? 0.5 : has("fast") ? 1.5 : 1),
    cableRate: base.cableRate && base.cableRate * (has("slow") ? 0.5 : has("fast") ? 1.5 : 1),
    speed: base.slideRate || base.cableRate ? 0 : speed * (has("left") ? -1 : 1),
    speedAdjusted: has("slow") || has("fast"),
    fixed,
    // Printed designs add a raised tread. Explicit surface coatings take priority.
    friction:
      coating === "oily"
        ? 0
        : coating === "gluey"
          ? 4
          : coating === "muddy"
            ? 1.7
            : has("sticky")
              ? 3
              : has("slippery") || cold
                ? 0
                : has("dry")
                  ? 1.1
                  : (base.gripFactor ?? (applied.some((w) => markings.has(w)) ? 1.25 : 0.85)),
    attachmentPoint: attachmentPoint(useName(word), has("sticky"), base.art),
    rigidity: rigidity(),
    density: heavy ? 5 : has("light") ? 0.2 : 1,
    floating:
      !has("sinking") &&
      (has("floating") ||
        swimming ||
        has("wooden") ||
        has("ice") ||
        (base.floating && (!base.courseSurface || material === base.material))),
    bouncy: !broken && !switchedOff && bouncy,
  };
}

// Shared races support terrain, traction, launch surfaces, belts and wind. Resolve
// aliases through the same dictionary and reject unsupported active effects.
// A motor counts as a speed modifier for equipment compatibility only.
function equipmentTrait(word: string) {
  const trait = traits.get(word);
  return trait === "motorized" ? "fast" : (trait ?? "");
}
const windTraits = new Set(["left", "right", "up", "down", "fast", "slow"]);
const beltTraits = new Set(["left", "right", "fast", "slow", "stopped"]);
const controlTraits = new Set([
  "triggered",
  "activated",
  "stationary",
  "tiny",
  "giant",
  "long",
  "short",
  "flat",
  "tall",
  "metal",
  "wooden",
]);
const courseTraits = new Set([
  "painted",
  "sparkly",
  "matte",
  "glass",
  "fabric",
  "broken",
  "repaired",
  "calm",
  "wet",
  "waterproof",
  "fragile",
  "sharp",
  "blunt",
  "translucent",
  "grown",
  "solar-powered",
  "emblem",
  "young",
  "burning",
  "warm",
  "invisible",
  "unlit",
  "dry",
  "electric",
  "glowing",
  "sturdy",
  "visible",
  "unpainted",
  "noisy",
  "silent",
  "drinkable",
  "undrinkable",
  "caffeinated",
  "decaf",
  "edible",
  "inedible",
  "candied",
  "cheesy",
  "meaty",
  "fruity",
  "fish-flavored",
  "scary",
  "gentle",
  "irresistible",
  "magnetic",
  "metal",
  "wooden",
  "light",
  "conveying",
  "windy",
  "triggered",
  "activated",
  "stationary",
  "tiny",
  "giant",
  "jumping",
  "grounded",
  "rideable",
  "drivable",
  "unrideable",
  "climbable",
  "laddered",
  "stepped",
  "ramped",
  "unclimbable",
  "long",
  "short",
  "flat",
  "tall",
  "square",
  "round",
  "bouncy",
  "firm",
  "spring-loaded",
  "slippery",
  "sticky",
  "oily",
  "gluey",
  "muddy",
  "clean",
  "icy",
  "striped",
  "spotted",
  "checked",
  "rainbow",
  "plain",
]);
// Reuse feeding traits, excluding live fish, plants without a food type and spills.
function courseFood(base: Traits) {
  return (
    !!base.lure &&
    base.lure !== "toy" &&
    base.noun !== "fish" &&
    !base.animal &&
    !base.applies &&
    !base.speed &&
    !base.flying &&
    (base.lure !== "produce" || !!base.flavor || !!base.kitchen)
  );
}
function courseAnimal(base: Traits) {
  return !base.swimming && (!!base.animal || base.noun === "bird");
}
function courseFlier(base: Traits) {
  // Rescue aircraft use the same pilot controls as other aircraft.
  return (
    base.flying &&
    !base.rain &&
    !base.mist &&
    (base.noun === "bird" ||
      base.winged ||
      base.mountAction === "Drive" ||
      base.art === "ghost" ||
      (base.noun === "cloud" && !base.art))
  );
}
function riverCraft(base: Traits) {
  return (
    (!base.diving || base.aquatic === "sub") &&
    base.aquatic !== "scope" &&
    (base.noun === "boat" || base.noun === "fish")
  );
}
function raceNoun(base: Traits) {
  return (
    base.courseSurface ||
    base.courseControl ||
    base.doorway ||
    base.lootContainer ||
    base.keyType ||
    base.art === "hearth" ||
    base.art === "extinguisher" ||
    base.art === "tree" ||
    base.art === "pine" ||
    base.art === "fruit" ||
    (!!base.instrument && !base.role && !base.needsPower && !base.vessel) ||
    base.noun === "rocket" ||
    !!base.balloon ||
    !!base.canopy ||
    base.courseCargo ||
    courseFood(base) ||
    (!!base.drinkable && !base.needsPower) ||
    courseAnimal(base) ||
    courseFlier(base) ||
    riverCraft(base) ||
    (!!(base.wheels || base.iceGrip) && !base.thrust)
  );
}
const animalTraits = new Set([
  "angry",
  "loyal",
  "shy",
  "playful",
  "curious",
  "independent",
  "hungry",
  "thirsty",
  "picky",
  "fed",
  "omnivorous",
  ...diets.keys(),
  "fast",
  "slow",
  "stopped",
  "brave",
  "cautious",
  "sleeping",
  "awake",
]);
export function missingObject(name: string) {
  if (lookup(name) || category(name)) return false;
  try {
    describe(name);
    return false;
  } catch (e) {
    return e instanceof UnknownWord;
  }
}
export const communityObjects = new Map<string, Definition>();
const definitions = import.meta.env?.MODE
  ? import.meta.glob("../../../objects/*.json", { eager: true, import: "default" })
  : {};
const defaultsByNoun = new Map<string, string>();
const files = new Map(
  Object.entries(definitions).map(([path, data]) => [path.split("/").at(-1)!.slice(0, -5), data]),
);
for (const key of orderOf(briefs)) {
  if (!key.startsWith("object-")) continue;
  const slug = key.slice(7);
  if (!files.has(slug)) continue;
  const name = slug.replaceAll("-", " ");
  if (!missingObject(name)) throw Error("Object already exists: " + name);
  const brief = briefs.get(key)!;
  const parent = brief.parent?.replaceAll("-", " ");
  const inherited = parent ? communityObjects.get(parent) : undefined;
  if (parent && !inherited) throw Error("Missing parent " + parent);
  const adjective = brief.adjective ?? (parent && defaultsByNoun.get(parent));
  if (adjective) {
    if (!communityAdjectives.has(adjective)) throw Error("Missing adjective " + adjective);
    defaultsByNoun.set(name, adjective);
  }
  const spec = definition(files.get(slug), inherited);
  files.delete(slug);
  const { w, h, color, material } = spec;
  nouns.set(name, {
    ...nouns.get("block")!,
    w,
    h,
    color,
    material,
    metal: material === "metal",
    flammable: material === "wood" || material === "fabric",
    floating: material === "wood",
    fragile: material === "glass",
    heavy: material === "stone",
    cold: material === "ice",
    objectSpec: spec,
    entrance: name === "building" ? "optional" : parent ? nouns.get(parent)?.entrance : undefined,
    courseSurface: true,
  });
  communityObjects.set(name, spec);
}
if (files.size) throw Error("Unreviewed vocabulary: " + [...files.keys()].join(", "));
function cardSubject(word: string, base: Traits) {
  return base.concept === "person" || cardSubjects.has(forms.get(word) ?? word);
}
export const courseNames = [...nouns]
  .filter(([word, base]) => raceNoun(base) || cardSubject(word, base))
  .map(([name]) => name);
// A material can release shared scenery for cargo puzzles. Personal climbs
// need an anchor, so supply it unless the player specified movement or weight.
export function personalPiece(text: string) {
  const piece = coursePiece(text, undefined, true);
  return piece && anchorMaterialClimb(piece);
}

function anchorMaterialClimb(piece: CoursePiece) {
  if (
    !piece.climbPath ||
    piece.fixed ||
    !piece.modifiers.some((m) => category(m) === category("metal"))
  )
    return piece;
  for (const modifier of piece.modifiers) {
    const trait = traits.get(modifier);
    if (
      trait &&
      (movementTraits.has(trait) ||
        trait === "loose" ||
        trait === "light" ||
        trait === "stationary")
    )
      return piece;
  }
  return coursePiece(objectPhrase([...piece.modifiers, "fixed"], piece.word), undefined, true);
}

// Old links used the bare location name for a short sign. Resolve the
// full noun before migration so "train station" keeps its own geometry.
export function legacyPlaceName(name: string, version: number) {
  const piece = describe(name);
  const word = forms.get(piece.word) ?? piece.word;
  const sign = destinations.landSigns.has(word)
    ? word + " sign"
    : version < 5 && destinations.signs.get(word);
  return sign && piece.name === name ? objectPhrase(piece.modifiers, sign) : name;
}

export type CoursePiece = ReturnType<typeof describe> & {
  climbingChalk?: boolean;
  // Maker suggestions only. Each placed object has its own saved name.
  nextBuilds?: string[];
  // Retain the maker's words before matching colors and wiring are added.
  placementGroup?: { source: string; inputs: string[]; index: number; sharedTraits?: string[] };
  // Legacy “each” syntax keeps its canonical base for shared race physics.
  perRacer?: CoursePiece;
  miniature?: ReturnType<typeof describe>;
  rewards?: ReturnType<typeof describe>[];
};

// A printed or painted finish keeps a key, control or pickup in its original role.
function finishModifier(word: string) {
  return colors.has(word) || markings.has(word);
}

function circuitColor(piece: CoursePiece) {
  return (piece.doorway ? piece.lockTint : piece.motorTint)?.name ?? piece.sampleColor;
}

function issuedNoun(phrase: string) {
  const request =
    phrase.match(
      /^(.+?) (?:each|apiece|for everyone|for all (?:six |6 )?(?:players|racers)|(?:per|for (?:each|every)) (?:racer|player|driver|person|runner))$/i,
    ) ??
    phrase.match(
      /^(?:give everyone|give (?:each|every) (?:player|racer)|(?:each|every) (?:player|racer) gets) (.+)$/i,
    );
  return request?.[1].replace(/^(?:one|1) /i, "");
}

function canIssue(base: CoursePiece) {
  // Each rider can operate a motor on their own climb. Wired
  // machinery and gates still need the shared course circuit.
  const climb = base.fixed && base.climbPath && !base.doorway;
  const support =
    (!base.trigger || (climb && (base.liftRate || isEscalator(base)))) &&
    !base.speed &&
    !base.animal &&
    !base.linked &&
    !base.needsPower &&
    ((base.fixed && base.oneWay && base.courseSurface) ||
      climb ||
      (base.floating && base.waterRide && (base.oneWay || base.courseSurface)));
  return transport(base) || support || (base.handling === "carry" && !base.trigger && !base.fixed);
}

function issueToRacers(piece: CoursePiece) {
  // Keep one physical pickup. Checkpoints credit each racer separately.
  // A consumable such as climbing chalk still has only one recipient.
  if (piece.pickupOnly || piece.courseControl === "plate") return piece;
  // Match personal builds for dense climbs such as stone stairs. Keep
  // portable ladders and floating supports in their original state.
  let base = piece;
  if (!canIssue(base)) {
    const anchored = anchorMaterialClimb(base);
    if (!anchored || anchored === base || !canIssue(anchored)) return;
    base = anchored;
  }
  const name = base.name + " each";
  if (name.length <= 64) return { ...base, name, perRacer: base };
}

const quantityPrefix = /^([1-8]|one|two|three|four|five|six|seven|eight) /;
// Try the longest complete object first. The "and" in a hotel with a
// gate and stairs belongs to the hotel, even in a longer list.
function buildParts(text: string, mode: "circuit" | "issued" | "list", effect = "") {
  const circuit = mode === "circuit";
  const parts = text.split(" and ");
  const result: { name: string; piece: CoursePiece; input: string }[] = [];
  while (parts.length) {
    if (result.length === 8) return;
    let count = parts.length;
    for (; count; count--) {
      let name = parts.slice(0, count).join(" and ");
      if (circuit && result.length) {
        const verb = name.match(
          /^(?:(?:open|close|raise|lower|unlock|start|stop|pause|power|control|activate|deactivate)s?|(?:turns?|switch(?:es)?) (?:on|off)) /,
        );
        if (verb) {
          effect = verb[0];
          name = name.slice(effect.length);
        }
      }
      name = name.replace(/^(?:an?|the) /, "");
      const quantity = name.match(quantityPrefix);
      let copies = 1;
      if (quantity) {
        copies =
          Number(quantity[1]) ||
          "zero one two three four five six seven eight".split(" ").indexOf(quantity[1]);
        name = name.slice(quantity[0].length);
        // A score alias may strip a serving or an item's equipment.
        // Singularize only when the underlying object is identical.
        const singular = forms.get(name);
        if (singular && lookup(name) === lookup(singular)) name = singular;
      }
      // "Lower a bridge" requires a moving deck. A plain bridge stays fixed.
      if (
        circuit &&
        /\b(?:lower|raise)/.test(effect) &&
        !/\b(?:draw|bascule|lifting|opening) bridges?$/.test(name)
      )
        name = name.replace(/(^| )bridges?$/, "$1drawbridge");
      // A plate wired to a machine is a pressure plate. The ordinary
      // dish keeps its meaning outside a circuit.
      if (circuit && /(?:^| )plates?$/.test(name) && singlePiece(name)?.useKey === "plate")
        name = name.replace(/plates?$/, "pressure $&");
      const input = name;
      const individual = circuit ? undefined : issuedNoun(name);
      let piece = singlePiece(
        individual ?? name,
        undefined,
        mode === "issued" || individual ? "issued" : "shared",
      );
      if (piece && (mode === "issued" || individual)) {
        piece = issueToRacers(piece);
        if (piece) name = piece.name;
      }
      if (circuit && !piece?.courseControl && !piece?.linked) {
        name = "linked " + name;
        piece = singlePiece(name);
      }
      if (!piece || (circuit && !piece.courseControl && !piece.linked)) continue;
      if (circuit && !piece.courseControl && /\b(?:lower|close)/.test(effect)) {
        if (
          !piece.doorway ||
          piece.locked ||
          (effect.includes("lower") && piece.art !== "drawbridge")
        )
          continue;
        piece = singlePiece("normally-open", piece);
        if (!piece?.linked || !piece.passage) continue;
        name = piece.name;
      }
      if (circuit && !piece.courseControl && /\b(?:stop|pause|deactivate)| off\b/.test(effect)) {
        if (piece.doorway) continue;
        piece = singlePiece("normally-on", piece);
        if (!piece?.normallyOn || piece.switchedOff) continue;
        name = piece.name;
      }
      // A count belongs to the named keys, not to an implicit ring
      // made by combining them with the next item in the list.
      if (
        quantity &&
        count > 1 &&
        piece.keyRing &&
        !/\b(?:rings?|sets?|bunch(?:es)?|keyrings?|keychains?)\b/.test(name)
      )
        continue;
      if (circuit && result.length && !!result[0].piece.courseControl !== !!piece.courseControl)
        return;
      if (result.length + copies > 8) return;
      for (let i = 0; i < copies; i++) result.push({ name, piece, input });
      break;
    }
    if (!count) return;
    parts.splice(0, count);
  }
  return result;
}

function singularTail(text: string, word: string) {
  const singular = forms.get(word);
  return singular && text.endsWith(word) && lookup(word) === lookup(singular)
    ? text.slice(0, -word.length) + singular
    : text;
}

function circuitSide(text: string, effect: string) {
  const parts: { name: string; piece: CoursePiece; input: string }[] = [];
  for (const entry of sharedNouns(text).split(/,\s*(?:and\s+)?/)) {
    const group = buildParts(searchKey(entry).trim(), "circuit", effect);
    if (!group || parts.length + group.length > 8) return;
    parts.push(...group);
  }
  if (parts.every(({ piece }) => !!piece.courseControl === !!parts[0].piece.courseControl))
    return parts;
}

// Both "turn off the fan" and "turn the fan off" use the same link.
const circuitPair = new RegExp(
  "^(.+?) (?:(?:that|which) )?(" +
    "(?:(?:is|are) )?(?:controlled|powered|operated|activated|opened|closed|raised|lowered|triggered|stopped|paused|deactivated|(?:turned|switched) off) by|" +
    "(?:opens?|closes?|raises?|lowers?|starts?|stops?|pauses?|runs?|(?:turns?|switch(?:es)?) (?:on|off)) with|" +
    "(?:linked|connected|wired) to|for|with(?= (?:a matching|matching|their own|its own) )|" +
    "(?:to |that |which )(?:open|close|raise|lower|unlock|start|stop|pause|power|control|activate|deactivate|(?:turn|switch) (?:on|off))|" +
    "opens|closes|raises|lowers|unlocks|starts|stops|pauses|powers|controls|activates|deactivates|(?:turns|switches) (?:on|off)" +
    ") (.+)$",
);

// An invalid color pairing must not fall through to ordinary placements.
// Otherwise only the last color may survive as a single disconnected device.
function circuitBuild(
  text: string,
  split = true,
  distributed?: string,
): CoursePiece | null | undefined {
  const phrase = (distributed ?? text)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(
      /\b(turns?|switches|(?:to|and|that|which) switch) (?!on |off )([^,]+?) (on|off)(?= and |,|$)/g,
      (original, verb, noun, state) =>
        noun.includes(" and ") ? original : verb + " " + state + " " + noun,
    );
  const pair = phrase.match(circuitPair);
  if (!pair) return;
  const [, first, effect, second] = pair;
  const left = circuitSide(first, effect);
  const right =
    left &&
    circuitSide(
      second.replace(/^(?:a matching|matching|their own|its own) /, "").replace(/ each$/, ""),
      effect,
    );
  if ((!left || !right) && split) {
    // Try a complete circuit first so "start a fan and a belt" stays wired.
    // Either side of a list separator can also be an ordinary placement
    // such as "a car each" beside "a pressure plate to open a gate".
    for (const separator of phrase.matchAll(/, ?(?:and )?| and /g)) {
      const before = phrase.slice(0, separator.index);
      const after = phrase.slice(separator.index! + separator[0].length);
      const firstCircuit = circuitBuild(before, false);
      const secondCircuit = circuitBuild(after, false);
      if (firstCircuit === null || secondCircuit === null || (!firstCircuit && !secondCircuit))
        continue;
      // The machines stay shared. Give each racer their own equipment
      // even when the distribution request surrounds the entire list.
      const a = firstCircuit ?? placementList(before, !!distributed);
      const b = secondCircuit ?? placementList(after, !!distributed);
      if (!a || !b) continue;
      return joinPlacements(text, a, b);
    }
  }
  // In a circuit alone "each" can mean one gate per color. Let the
  // original wording resolve those pairings before stripping it.
  if (distributed && / each$/i.test(text)) return;
  if (!left || !right || !!left[0].piece.courseControl === !!right[0].piece.courseControl) return;
  const hue = (part: { piece: CoursePiece }) => circuitColor(part.piece)?.replace("grey", "gray");
  const colors = [...new Set([...left, ...right].map(hue).filter(Boolean))];
  // A plural partner stands for one device per named circuit. One
  // switch can still operate several machines of a single color.
  for (const side of [left, right]) {
    const first = side[0];
    if (
      colors.length > 1 &&
      side.length === 1 &&
      !hue(first) &&
      (first.piece.plural || phrase.endsWith(" each"))
    ) {
      first.name = singularTail(first.name, first.piece.word);
      while (side.length < colors.length) side.push({ ...first });
    }
  }
  const group = [...left, ...right];
  if (group.length > 8) return null;
  for (const side of [left, right]) {
    const missing = colors.filter((color) => !side.some((part) => hue(part) === color));
    for (const part of side) {
      if (hue(part)) continue;
      const color = colors.length === 1 ? colors[0] : missing.shift();
      if (!color) continue;
      part.name = color + " " + part.name;
      const painted = singlePiece(part.name);
      if (
        !painted ||
        !!painted.courseControl !== !!part.piece.courseControl ||
        (!painted.courseControl && !painted.linked)
      )
        return null;
      part.piece = painted;
    }
  }
  // Do not leave a color without a controller or a machine.
  if (
    left.some((a) => !right.some((b) => hue(a) === hue(b))) ||
    right.some((b) => !left.some((a) => hue(a) === hue(b)))
  )
    return null;
  return {
    ...group[0].piece,
    nextBuilds: group.slice(1).map(({ name }) => name),
    placementGroup: { source: text, index: 0, inputs: group.map((part) => part.input) },
  };
}

// In "red and blue safes" each color describes a separate placement.
// Preserve separators so a later comma can still end a container's contents.
function sharedNouns(text: string, single?: CoursePiece, alternatives = false) {
  const parts = text.split(/(\s+and\s+|\s*,\s*(?:and\s+)?)/i);
  if (parts.length < 3) return text;
  const entries = parts.map((part, i) => {
    if (i % 2) return undefined;
    const name = searchKey(part).trim();
    const bare = name.replace(/^(?:an?|the) /, "").replace(quantityPrefix, "");
    const [first, ...rest] = bare.split(" ");
    return { group: category(first), qualified: name !== bare, suffix: rest.join(" "), bare, name };
  });
  for (let i = 2; i < parts.length; i += 2) {
    const end = entries[i];
    if (!end?.group || !end.suffix) continue;
    const item = singlePiece(end.bare);
    if (!item) continue;
    if (item.keyType) {
      if (single?.rewards?.length) continue;
      // Commas within a key list belong to the ring, even after a
      // separate placement such as "two safes, red, green and blue keys".
      for (let j = i - 2; j >= 0; j -= 2) {
        const head = entries[j];
        if (!head || !colors.has(head.bare.replace(/^(?:set|ring|bunch) of /, ""))) break;
        parts[j + 1] = " and ";
        if (head.suffix) break;
      }
      continue;
    }
    const suffix = singularTail(end.suffix, item.word);
    for (let j = i - 2; j >= 0; j -= 2) {
      const head = entries[j];
      if (!head || head.suffix || head.group !== end.group) break;
      if (!alternatives && !item.plural && !(head.qualified && end.qualified)) break;
      parts[j] += " " + suffix;
      // A noun such as "safe" could otherwise modify the next item.
      parts[j + 1] = ", ";
      parts[i] = end.name.slice(0, -end.suffix.length) + suffix;
    }
  }
  return parts.join("");
}

// "Safe" can also be an adjective. A color on the safe, a comma or
// a request for multiple keys distinguishes a list of separate locks.
function lockList(text: string, multipleKeys = false) {
  const names = text.split(/\s+and\s+|\s*,\s*(?:and\s+)?/i);
  if (names.length < 2 || names.length > 8) return;
  const locks = names.map((name) => singlePiece(name));
  if (!multipleKeys && !text.includes(",") && !locks[0]?.sampleColor) return;
  if (!locks.every((item) => item?.doorway || item?.lootContainer)) return;
  return placementList(names.join(", "));
}

// "With its key" describes a playable pair. Reserve a separate
// pickup so a racer never needs the contents to open the same lock.
function matchingKeys(text: string, source = text): CoursePiece | undefined {
  // A comma between complete lock requests keeps their keys local.
  // Commas inside a single lock list still use the shared ring.
  if (text.includes(",")) {
    const clauses = text.split(/,\s*(?:and )?/i);
    if (clauses.length <= 4 && clauses.every((part) => /\bkey(?:card)?s?\b/i.test(part))) {
      let combined = matchingKeys(clauses[0].trim());
      for (const clause of clauses.slice(1)) {
        const pair = matchingKeys(clause.trim());
        if (!combined || !pair) return;
        combined = joinPlacements(source, combined, pair) ?? undefined;
      }
      return combined;
    }
  }
  // A locked container supplied with an unqualified key needs that
  // key outside. Explicit contents and named keys can start a chain.
  const simple = text.match(/^(.+) (?:and|with) (?:a )?(key|keycard)$/i);
  if (simple) {
    const lock = singlePiece(simple[1]);
    if (lock?.lootContainer && lock.locked && !lock.rewards)
      text = simple[1] + " and its " + simple[2];
  }
  const pair = text.match(
    /^(.+)\s+(?:and|with)\s+(?:(?:(?:its|their)(?: own)?(?: matching)?|(?:an? |the )?matching) (.+)|(?:an? |the )?(.+?) for (?:it|them))$/i,
  );
  if (!pair) return;
  const partner = searchKey(pair[2] ?? pair[3]).trim();
  // In "a safe and its key hidden in a box", resolve the key from
  // the lock first. A location on a matching door stays with the door.
  const inside = partner.match(/^(.+?) (?:hidden )?(?:in|inside) (.+)$/);
  const hidden = inside && lookup(inside[1])?.keyType ? inside : undefined;
  const keyName = hidden?.[1] ?? partner;
  const container = hidden?.[2].replace(/^(?:an?|the) /, "").replace(/ respectively$/, "");
  const key = lookup(keyName)?.keyType ? undefined : singlePiece(pair[1]);
  if (key?.keyRing) return;
  const kind = key?.keyType ?? lookup(keyName)?.keyType;
  if (kind !== "regular" && kind !== "card") return;
  const request = key ? partner : pair[1].replace(/,$/, "");
  const first = lockList(request, keyName.endsWith("s")) ?? coursePiece(request);
  if (!first || (first.nextBuilds?.length ?? 0) >= 7) return;
  const locks: CoursePiece[] = [];
  const keys = new Set<string>();
  const inputs = [first.name, ...(first.nextBuilds ?? [])];
  for (const name of inputs) {
    let item = singlePiece(name);
    if (
      !item ||
      item.open ||
      item.broken ||
      (!item.doorway && !item.lootContainer && item.pack !== "box")
    )
      return;
    if (key?.sampleColor && !item.lockTint && !item.sampleColor) {
      item = singlePiece(key.sampleColor, item);
      if (!item) return;
    }
    const lock = item.locked ? item : singlePiece("locked", item);
    if (!lock?.locked) return;
    locks.push(lock);
    const color = lock.lockTint?.name ?? lock.sampleColor;
    if (key?.sampleColor && color !== key.sampleColor) return;
    keys.add([color, kind === "card" ? "keycard" : "key"].filter(Boolean).join(" "));
  }
  // One hiding place holds the whole ring. With a list of hiding
  // places, pair each distinct key with its container in lock order.
  const names = [...keys];
  let places = [container];
  if (container && (/^separate /.test(container) || !singlePiece(container))) {
    const list = buildParts(container.replace(/^separate /, ""), "list");
    if (!list || list.length !== names.length || list.length + locks.length > 8) return;
    places = list.map(({ name }) => name);
  }
  const nextBuilds = locks.slice(1).map((lock) => lock.name);
  for (const [index, place] of places.entries()) {
    const contents = places.length === 1 ? names : [names[index]];
    const connector = place?.includes(" containing ") ? " and " : " containing ";
    const placement = (place ? place + connector : "") + contents.join(" and ");
    const pickup = singlePiece(placement);
    if (!pickup) return;
    if (place) {
      if (
        !pickup.lootContainer ||
        contents.some((name) => !pickup.rewards?.some((reward) => reward.name === name))
      )
        return;
    } else if (!pickup.unlocks || (keys.size > 1 && pickup.rewards?.length !== keys.size)) return;
    // Save the nouns before supplying a matching color and lock.
    if (key)
      return {
        ...pickup,
        placementGroup: { source, index: 0, inputs: [key.name, ...inputs] },
        nextBuilds: locks.map((lock) => lock.name),
      };
    inputs.push(place ? pickup.name : pickup.word);
    nextBuilds.push(placement.length <= 64 ? placement : pickup.name);
  }
  return {
    ...locks[0],
    placementGroup: { source, index: 0, inputs },
    nextBuilds,
  };
}

// Before list-wide distribution, a trailing "each" applied only to
// the machines. Accept shared equipment only if the old parse placed it.
export function legacySharedPiece(source: string, index: number, name: string) {
  if (!/ each$/i.test(source.trim())) return false;
  const group = circuitBuild(source);
  if (!group) return false;
  return (index === 0 ? group.name : group.nextBuilds?.[index - 1]) === name;
}

export const hardCarrySpeed = 0.6;

// Resolve after all modifiers, since the same noun can be fixed or loose.
export function pickupWeight(item: CoursePiece): "easy" | "hard" | "impossible" {
  if (item.fixed || item.pickupOnly || item.handling !== "carry") return "impossible";
  return item.heavy ? "hard" : "easy";
}

export function coursePiece(
  text: string,
  target?: Existing & { name?: string; perRacer?: CoursePiece },
  personal = false,
): CoursePiece | undefined {
  if (!personal && !invalidDraft(text)) {
    const phrase = text.trim().replace(/\s+/g, " ");
    const noun = issuedNoun(phrase);
    if (!target) {
      const paired = matchingKeys(noun ?? phrase, text);
      if (paired) return paired;
    }
    if (noun && !target) {
      // Offer all the listed alternatives at their own positions. Riders
      // can change their choice by exiting and boarding the other mount.
      const list = noun.replace(/ or /gi, " and ");
      const base = singlePiece(list, undefined, "issued");
      const expanded = sharedNouns(list, base, list !== noun);
      if (base && expanded === list) {
        const item = issueToRacers(base);
        if (item) return item;
      } else {
        const rides = equippedRides(text, expanded) ?? rideCheckpoint(text, expanded);
        if (rides) return rides;
        const group = placementList(expanded, true);
        if (group) return group;
        const circuit = circuitBuild(text, true, list);
        if (circuit !== undefined) return circuit ?? undefined;
      }
    } else if (target && (noun || target.perRacer)) {
      const base = singlePiece(noun ?? phrase, text === target.name ? undefined : target, "issued");
      // A full replacement restores a shared vehicle. Adjective-only
      // edits keep the maker's distribution choice.
      if (base && (noun || singlePiece(phrase)?.word !== base.word)) {
        const item = issueToRacers(base);
        if (item) return item;
      }
    }
  }
  const piece = singlePiece(text, target, personal ? "personal" : "shared");
  if (personal || target || invalidDraft(text) || piece?.keyRing) return piece;
  if (!piece) {
    // A compact registered compound must expand like its spaced form, including
    // the placement list when it has no standalone shared definition.
    const parent = forms.get(searchKey(text));
    if (parent?.includes(" and ") && !searchKey(text).includes(" and "))
      return placementList(parent);
    // "A car and a plate for each racer to open a gate" puts the
    // distribution just before the purpose of the plate.
    const purpose = text
      .trim()
      .replace(/\s+/g, " ")
      .match(/^(.+?) (to .+)$/i);
    const issued = purpose && issuedNoun(purpose[1]);
    const distributed = issued ? issued + " " + purpose[2] : undefined;
    const rides = rideCheckpoint(text, distributed);
    if (rides) return rides;
    const circuit = circuitBuild(text, true, distributed);
    if (circuit !== undefined) return circuit ?? undefined;
  }
  if (piece?.doorway || piece?.lootContainer) {
    const locks = lockList(text);
    if (locks) return locks;
  }
  const expanded = sharedNouns(text, piece);
  if (piece && expanded === text) return piece;
  text = expanded;
  // Single builds, including filled containers and key rings, take
  // priority. Only makers can place a list across multiple course slots.
  const phrase = searchKey(text);
  if (!text.includes(",") && !phrase.includes(" and ") && !quantityPrefix.test(phrase)) return;
  return placementList(text);
}

// Keep the source and input order so peers can reconstruct equipment
// and circuit colors even after the maker removes a placement.
function joinPlacements(source: string, a: CoursePiece, b: CoursePiece): CoursePiece | null {
  const inputs = (part: CoursePiece) =>
    part.placementGroup?.inputs ?? [part.name, ...(part.nextBuilds ?? [])];
  const nextBuilds = [...(a.nextBuilds ?? []), b.name, ...(b.nextBuilds ?? [])];
  if (nextBuilds.length >= 8) return null;
  return {
    ...a,
    nextBuilds,
    placementGroup: {
      source,
      index: 0,
      inputs: [...inputs(a), ...inputs(b)],
      sharedTraits: a.placementGroup?.sharedTraits ?? b.placementGroup?.sharedTraits,
    },
  };
}

// A checkpoint belongs to the whole course even when "each" covers
// the complete request. Only the ride choices inherit the fittings.
function rideCheckpoint(source: string, distributed?: string): CoursePiece | undefined {
  const list = (distributed ?? source).toLowerCase().trim().replace(/\s+/g, " ");
  if (!list.includes(" with ")) return;
  for (const separator of list.matchAll(/, ?(?:and )?| and /g)) {
    const before = list.slice(0, separator.index);
    const after = list.slice(separator.index! + separator[0].length);
    for (const first of [true, false]) {
      const side = first ? before : after;
      const request = issuedNoun(side) ?? (distributed && side);
      if (!request?.includes(" with ")) continue;
      const rides = equippedRides(source, request.replace(/ or /g, " and "));
      if (!rides) continue;
      const other = first ? after : before;
      const plate = singlePiece(other);
      const checkpoint = plate?.courseControl === "plate" ? plate : circuitBuild(other, false);
      if (!checkpoint) continue;
      return (
        (first
          ? joinPlacements(source, rides, checkpoint)
          : joinPlacements(source, checkpoint, rides)) ?? undefined
      );
    }
  }
}

// "A tiger or a bear with saddles" offers both mounts to every racer.
// Preserve ordinary lists where only the last item has a fitting.
function equippedRides(source: string, list: string): CoursePiece | undefined {
  const match = list.toLowerCase().match(/^(.+?) (?:(both|all|each) )?with (.+)$/);
  if (!match) return;
  const [, subjects, scope, equipment] = match;
  const names = subjects.replace(/,$/, "").split(/, *(?:and )?| and /);
  if (names.length < 2 || names.length > 8 || (scope === "both" && names.length !== 2)) return;
  const labels = equipment.split(/, *(?:and )?| and /);
  // "Wings", "wheels" and "handlebars" can describe one ride. Require
  // "both" or another plural fitting before applying them to the list.
  if (!scope && labels.every((label) => Object.hasOwn(fixtures.options, label))) return;
  const fittings: string[] = [];
  const sharedTraits: string[] = [];
  for (const label of labels) {
    const singular = label.replace(/s$/, "");
    if (!scope && singular === label) return;
    const fitting = [label, singular, "a " + singular, "an " + singular].find((name) =>
      Object.hasOwn(fixtures.options, name),
    );
    if (!fitting) return;
    const trait = fixtures.options[fitting];
    if (
      !["rideable", "drivable", "motorized", "wheeled", "winged"].includes(trait) ||
      sharedTraits.includes(trait)
    )
      return;
    fittings.push(fitting);
    sharedTraits.push(trait);
  }
  const inputs = names.map((name) => name + " with " + fittings.join(" and "));
  const rides: CoursePiece[] = [];
  for (const input of inputs) {
    const base = singlePiece(input, undefined, "issued");
    if (!base || !transport(base)) return;
    // A compound like "winged horse" carries its wings in the noun.
    // Check the same inherited traits the race will reserve.
    const words = creationWords(base);
    if (!sharedTraits.every((trait) => words.has("adj:" + trait))) return;
    if (sharedTraits.includes("winged") && !base.flying) return;
    const ride = issueToRacers(base);
    if (!ride) return;
    rides.push(ride);
  }
  return {
    ...rides[0],
    nextBuilds: rides.slice(1).map((ride) => ride.name),
    placementGroup: { source, inputs, index: 0, sharedTraits },
  };
}

function placementList(text: string, distribute = false): CoursePiece | undefined {
  // A comma can separate a chest's contents from the next placement.
  // Keep that boundary even when the next item could fit inside it.
  const parts = [];
  for (const entry of text.split(/,\s*(?:and\s+)?/i)) {
    const group = buildParts(searchKey(entry).trimEnd(), distribute ? "issued" : "list");
    if (!group || parts.length + group.length > 8) return;
    parts.push(...group);
  }
  if (parts.length === 1) return parts[0].piece;
  return { ...parts[0].piece, nextBuilds: parts.slice(1).map(({ name }) => name) };
}

function singlePiece(
  text: string,
  target?: Existing & { name?: string },
  scope: "shared" | "personal" | "issued" = "shared",
): CoursePiece | undefined {
  const piece = resolvePiece(text, target, scope === "personal", scope === "issued");
  // A fixed solid gets its single support from placement. Pickups enter
  // the hand/inventory instead, and explicit lines retain both ends.
  if (piece?.fixed && !piece.pickupOnly && piece.attachmentPoint === "Held")
    piece.attachmentPoint = "Single";
  // An explicit carry request must leave Grab available. Weight alone
  // cannot make oversized scenery fit in a racer's hands.
  if (/\bi can (?:carry|pick up)\b/i.test(text) && piece?.handling !== "carry") return;
  return piece;
}

function resolvePiece(
  text: string,
  target: (Existing & { name?: string }) | undefined,
  personal: boolean,
  issued: boolean,
): CoursePiece | undefined {
  // Moving a piece resubmits its saved name. Parse it like a course link
  // so a noun like "wood" cannot overwrite the material in "metal wood".
  const selected = text === target?.name ? undefined : target;
  try {
    // A raised bridge opens the waterway. Keep the ordinary height
    // meaning of "raised" on all other objects.
    const request =
      /\b(?:draw ?bridge|(?:bascule|lifting|opening) bridge)s?$/i.test(text) ||
      (selected &&
        lookup(selected.word)?.art === "drawbridge" &&
        /^(?:raised|lowered)$/i.test(text))
        ? text.replace(/\braised\b/gi, "open").replace(/\blowered\b/gi, "closed")
        : text;
    // The long cable reaches the far bank from the normal start.
    const span =
      /\b(?:zip|aerial)/i.test(request) &&
      request.match(/^(.+?) (?:across|over) (?:the )?(?:river|water|gap|channel|creek)$/i);
    let piece = describe(span ? span[1] : request, selected, true);
    if (span) {
      if (!piece.cableRate) piece = describe(request, selected, true);
      else if (!piece.modifiers.some((m) => category(m) === category("long")))
        piece = describe("long", piece, true);
    }
    // Keep ordinary parcel cards intact. A personal delivery or a loose
    // package needs a body and a stable cargo name for course replay.
    if (
      /^(?:package|parcel)s?$/.test(piece.word) &&
      !piece.modifiers.some((m) => traits.get(m) === "collectible") &&
      (issued || piece.modifiers.some((m) => ["loose", "light"].includes(traits.get(m) ?? "")))
    ) {
      piece = describe(
        objectPhrase(piece.modifiers, "shipping " + piece.word.replace(/s$/, "")),
        undefined,
        true,
      );
    }
    const base = lookup(flyingTextile(piece.word, piece.modifiers) ? "flying carpet" : piece.word);
    if (!base) return;
    if (
      issued &&
      piece.attachmentPoint !== "Multiple" &&
      base.art === "ladder" &&
      !base.pinned &&
      !piece.fixed &&
      !piece.modifiers.some((m) => ["light", "heavy", "collectible"].includes(traits.get(m) ?? ""))
    ) {
      // Issued ladders are portable by default. Resolve the carrying physics
      // without charging all six players for an adjective nobody typed.
      const portable = singlePiece(objectPhrase(["portable", ...piece.modifiers], piece.word));
      return portable && { ...portable, name: piece.name, modifiers: piece.modifiers };
    }
    // Infer the default from the maker's initial state only. Runtime
    // toggles also use "activated" but must never reverse their wiring.
    if (
      piece.linked &&
      !piece.normallyOn &&
      !base.doorway &&
      !base.entrance &&
      piece.modifiers.some((m) => traits.get(m) === "activated")
    )
      piece = describe("normally-on", piece, true);
    const modifiers = piece.modifiers.map((m) => traits.get(m));
    const motorized = modifiers.includes("motorized");
    if (piece.word === "climbing chalk") {
      if (piece.modifiers.length) return;
      return { ...piece, fixed: true, handling: "anchored", pickupOnly: true, climbingChalk: true };
    }
    const fastener = attachmentPoint(piece.useKey, false, base.art) !== "Held";
    if (
      modifiers.includes("collectible") ||
      (!fastener && !raceNoun(base) && cardSubject(piece.word, base))
    ) {
      if (
        personal ||
        piece.modifiers.some(
          (m) =>
            !finishModifier(m) &&
            !["collectible", "tiny", "giant", "stationary", "locked", "open"].includes(
              traits.get(m) ?? "",
            ),
        )
      )
        return;
      // Preserve the subject rating and illustration. A pictured key must
      // never unlock a door, nor a pictured fan blow a racer off the map.
      const scale = modifiers.includes("tiny") ? 0.7 : modifiers.includes("giant") ? 1.5 : 1;
      return {
        ...describe("crate"),
        rigidity: piece.rigidity,
        name: piece.name,
        useKey: piece.useKey,
        emblem: piece.emblem,
        concept: piece.concept,
        word: piece.word,
        modifiers: piece.modifiers,
        w: 72 * scale,
        h: 60 * scale,
        fixed: true,
        handling: "anchored",
        pickupOnly: true,
        lootKind: "card",
        miniature: base.lootKind ? { ...piece, lootKind: base.lootKind } : piece,
      };
    }
    if (piece.attachmentPoint === "Multiple") {
      // A flexible line has no support until its end is tied in the world.
      // Start with an inert coil so fixed, powered and climbing variants can't
      // inherit a rigid fixture, motor or other traversal action.
      const scale = modifiers.includes("tiny") ? 0.7 : modifiers.includes("giant") ? 1.5 : 1;
      return {
        ...describe("rope"),
        name: piece.name,
        word: piece.word,
        useKey: piece.useKey,
        modifiers: piece.modifiers,
        color: piece.color,
        opacity: piece.opacity,
        material: piece.material,
        metal: piece.metal,
        conductive: piece.conductive,
        electrical: piece.electrical,
        heavy: piece.heavy,
        density: piece.density,
        rigidity: Math.min(3, piece.rigidity) as Rigidity,
        art: undefined,
        fixed: false,
        climbPath: undefined,
        handling: "carry",
        w: 28 * scale,
        h: 16 * scale,
      };
    }
    if (!fastener && !raceNoun(base)) return;
    const entrance =
      base.entrance === "gate" ||
      (base.entrance === "optional" && (modifiers.includes("gated") || piece.locked || piece.open));
    // Apply the speed to the rider's platform, even behind a gate.
    // The shaft and any building around it stay in place.
    if (piece.liftRate) {
      piece.liftRate *= modifiers.includes("slow") ? 0.6 : piece.speedAdjusted ? 1.5 : 1;
      piece.speed = 0;
    }
    if (piece.liftRate && !entrance) {
      const motorSwitch = modifiers.includes("triggered") || modifiers.includes("activated");
      // An attached shaft uses the support's footprint. Keep standalone
      // lifts, moving machinery and narrow climbing gear separate.
      if (
        piece.attachedLift &&
        (!base.courseSurface ||
          base.liftRate ||
          base.climbPath === "steps" ||
          (base.climbPath === "vertical" && base.art !== "treehouse") ||
          (piece.trigger && !(motorSwitch && piece.trigger === "source" && !base.powerSource)) ||
          piece.wheels ||
          piece.flying ||
          piece.swimming ||
          piece.w < 44 ||
          piece.h < 48)
      )
        return;
      if (
        piece.modifiers.some(
          (m) =>
            !finishModifier(m) &&
            ![
              "rideable",
              "climbable",
              "lift-equipped",
              "linked",
              "triggered",
              "activated",
              "stationary",
              "tiny",
              "giant",
              "tall",
              "flat",
              "long",
              "short",
              "fast",
              "slow",
              "metal",
              "glass",
            ].includes(equipmentTrait(m)),
        )
      )
        return;
      // A shared motor can pause all platforms without changing the
      // individual direction, height or cargo of a rider.
      if (piece.linked || motorSwitch) {
        if ((personal && piece.linked) || !piece.fixed) return;
        piece.trigger = "device";
        if (piece.linked) piece.switchedOff = !piece.normallyOn;
      }
      return piece;
    }
    // Shared treasure can be collected once by each racer. Explicit loose
    // pieces and personal builds keep their ordinary cargo physics.
    if (
      !personal &&
      base.lootKind &&
      piece.modifiers.every(
        (m) => finishModifier(m) || ["stationary", "tiny", "giant"].includes(traits.get(m) ?? ""),
      )
    ) {
      const gem = base.lootKind === "gem";
      const size = piece.w / base.w;
      return {
        ...piece,
        lootKind: base.lootKind,
        w: size * (gem && piece.word !== "pearl" ? 42 : 34),
        h: size * 34,
        fixed: true,
        handling: "anchored",
        pickupOnly: true,
      };
    }
    const rewards = piece.modifiers.filter(fixtures.rewardName);
    // A lock turns ordinary box-shaped cargo into a treasure container.
    // Plain boxes and crates keep their usual platform and carry rules.
    if (
      base.lootContainer ||
      (rewards.length && base.pack) ||
      (base.pack === "box" && piece.locked)
    ) {
      if (
        piece.modifiers.some(
          (m) =>
            !finishModifier(m) &&
            m !== "openable" &&
            !rewards.includes(m) &&
            !["locked", "open", "tiny", "giant", "stationary", "metal", "wooden"].includes(
              traits.get(m) ?? "",
            ),
        )
      )
        return;
      // Food may be solid on the course. Inside a container only its
      // eating effect applies. Other rewards must be standalone pickups.
      const items: CoursePiece[] = [];
      const names = rewards.map((modifier) => fixtures.rewardName(modifier)!);
      if (!names.length && base.defaultLoot) names.push(base.defaultLoot);
      else if (!names.length && base.pack && base.pack !== "box") names.push("sandwich");
      for (const name of names) {
        const item = coursePiece(name);
        if (
          !item ||
          (!item.edible &&
            !item.drinkable &&
            !(
              item.pickupOnly &&
              (item.lootKind || item.keyType || item.thrust || item.fallSpeed || item.balloonLift)
            ))
        )
          return;
        items.push(item);
      }
      const safe = base.lootContainer === "safe";
      return {
        ...piece,
        lootContainer: base.lootContainer ?? "chest",
        rewards: items.length ? items : undefined,
        w: (piece.w / base.w) * (safe ? 64 : 74),
        h: (piece.h / base.h) * (safe ? 66 : 54),
        locked: piece.locked && !piece.modifiers.includes("closed"),
        open: false,
        fixed: true,
        handling: "anchored",
        pickupOnly: true,
      };
    }
    if (base.keyType) {
      if (
        !piece.unlocks ||
        piece.modifiers.some(
          (m) =>
            !finishModifier(m) &&
            !(base.keyRing && rewards.includes(m)) &&
            !["tiny", "giant", "metal", "wooden", "stationary"].includes(traits.get(m) ?? ""),
        )
      )
        return;
      if (rewards.length) {
        const keys = rewards.map((m) => describe(fixtures.rewardName(m)!));
        if (!keys.every((key) => key.keyType && key.unlocks)) return;
        return { ...piece, rewards: keys, fixed: true, handling: "anchored", pickupOnly: true };
      }
      return { ...piece, fixed: true, handling: "anchored", pickupOnly: true };
    }
    if (piece.normallyOpen && !(base.doorway || entrance)) return;
    if (base.doorway || entrance) {
      if (piece.normallyOn) return;
      if (entrance && (piece.h < 88 || piece.w < 44)) return;
      // An explicit route is behind the door. A plain gate stays a gate,
      // even if its building normally offers an exterior climb.
      const grips = piece.climbPath && modifiers.includes("climbable");
      const route =
        entrance && (piece.attachedClimb || piece.attachedSteps || piece.attachedLift || grips);
      if (route && (!base.courseSurface || base.liftRate || base.climbPath === "steps")) return;
      if (
        piece.modifiers.some((m) => {
          const trait = equipmentTrait(m);
          return (
            !finishModifier(m) &&
            !controlTraits.has(trait) &&
            !(
              piece.attachedSteps === "escalator" && ["up", "down", "fast", "slow"].includes(trait)
            ) &&
            !(piece.attachedLift && (trait === "fast" || trait === "slow")) &&
            !(
              route &&
              ["climbable", "laddered", "stepped", "ramped", "lift-equipped"].includes(trait)
            ) &&
            !["locked", "open", "linked", "gated"].includes(trait)
          );
        })
      )
        return;
      // The original door and garden gate are loose panels. Stand them
      // upright in a fixed frame, preserving size and shape modifiers.
      const locked = piece.locked && !piece.modifiers.includes("closed");
      const passage = !locked && (piece.open || modifiers.includes("activated"));
      const keepShape = entrance || base.hasLock || base.art === "drawbridge";
      return {
        ...piece,
        w: keepShape ? piece.w : (piece.w / base.w) * 34,
        h: keepShape ? piece.h : (piece.h / base.h) * 132,
        gateHeight: entrance ? Math.min(102, piece.h - 32) : 0,
        climbPath: route ? piece.climbPath : undefined,
        fixed: true,
        handling: "anchored",
        doorway: true,
        oneWay: base.art === "drawbridge",
        trigger: "device",
        switchedOff: !passage,
        passage,
        open: passage,
        locked,
        linked: locked || piece.linked || piece.normallyOpen,
      };
    }
    // The fuel bed stays in place so the next racer can light it again.
    if (base.art === "hearth") {
      if (
        piece.modifiers.some(
          (m) =>
            !finishModifier(m) &&
            !controlTraits.has(traits.get(m) ?? "") &&
            !["unlit", "glowing", "burning"].includes(traits.get(m) ?? ""),
        )
      )
        return;
      const fixed = piece.fixed ? piece : describe("fixed", piece, true);
      const flame = !piece.switchedOff && !modifiers.includes("unlit");
      return {
        ...fixed,
        trigger: "device" as const,
        switchedOff: !flame,
        flame,
        glow: flame ? fixed.glow : 0,
      };
    }
    // Validate the ordinary switchable version first, including its anchor
    // and both power states. Links only belong to the maker's machines.
    if (modifiers.includes("linked")) {
      const local = piece.modifiers.filter((m) => traits.get(m) !== "linked");
      if (!piece.switchedOff) local.push("triggered");
      const device = coursePiece(objectPhrase(local, piece.word), undefined, personal);
      if (!device?.fixed || device.courseControl || device.trigger !== "device") return;
      const linked = describe(piece.normallyOn ? "normally-on" : "linked", device, true);
      const active = describe("activated", linked, true);
      return piece.normallyOn ? active : linked;
    }
    // Shared controls are checkpoints. A press changes the signal
    // for everyone, while each racer still needs their own activation.
    if (base.courseControl) {
      if (
        piece.modifiers.some((m) => !finishModifier(m) && !controlTraits.has(traits.get(m) ?? ""))
      )
        return;
      if (base.courseControl === "plate") {
        // A pad follows its load. It cannot be latched on by the maker.
        if (modifiers.includes("activated")) return;
        return piece.switchedOff ? piece : describe("triggered", piece, true);
      }
      const fixed = piece.fixed ? piece : describe("fixed", piece, true);
      const off = fixed.switchedOff ? fixed : describe("triggered", fixed, true);
      const on = describe("activated", off, true);
      return modifiers.includes("activated") ? on : off;
    }
    const escalatorRoute = piece.attachedSteps === "escalator";
    // An attached route shares a solid support and its single build slot.
    if (
      piece.attachedSteps &&
      (piece.w < 44 || (base.climbPath === "vertical" && base.art !== "treehouse"))
    )
      return;
    // Preserve the separate actions of moving steps, lifts and switches.
    if (
      (piece.attachedClimb || piece.attachedSteps) &&
      (base.climbPath === "steps" ||
        base.art === "spiral" ||
        piece.flying ||
        piece.swimming ||
        (piece.hasBelt && (!escalatorRoute || !!base.conveyor)) ||
        piece.hasWind ||
        piece.hasMagnet ||
        piece.launchSpeed ||
        piece.h < 24)
    )
      return;
    if (
      (piece.attachedClimb ||
        piece.attachedSteps ||
        modifiers.includes("climbable") ||
        modifiers.includes("unclimbable")) &&
      ((!base.courseSurface && !base.climbPath) || piece.wheels || piece.thrust || piece.fallSpeed)
    )
      return;
    if (
      base.cableRate &&
      (!piece.fixed ||
        piece.round ||
        piece.w < 64 ||
        piece.attachedSteps ||
        piece.attachedClimb ||
        piece.attachedLift)
    )
      return;
    const animal = courseAnimal(base) || base.noun === "fish";
    if (base.drinkable && !piece.drinkable && !modifiers.includes("edible")) piece.edible = false;
    if (
      (modifiers.includes("caffeinated") || modifiers.includes("decaf")) &&
      !piece.drinkable &&
      !piece.edible
    )
      return;
    const flight = modifiers.includes("flying") || modifiers.includes("winged");
    if (flight && !piece.flying) return;
    if (
      !piece.fixed &&
      !piece.trigger &&
      !piece.pickupOnly &&
      !piece.mountAction &&
      !piece.flying &&
      !piece.launchSpeed &&
      piece.attachmentPoint === "Single" &&
      piece.w <= 100 &&
      piece.h <= 96 &&
      piece.w * piece.h <= 6500
    )
      return { ...piece, handling: "carry", climbPath: undefined, oneWay: false };
    // Cargo pins are deliberate and survive changes of material and weight.
    const normallyLoose = base.courseCargo;
    const anchor = modifiers.indexOf("stationary");
    const mobile =
      anchor < 0 ||
      modifiers.some(
        (t, i) =>
          i > anchor &&
          t !== undefined &&
          (movementTraits.has(t) || (t === "motorized" && piece.wheels)) &&
          !(normallyLoose && t === "heavy"),
      );
    const airborne = piece.flying && mobile;
    const wind = piece.hasWind;
    // Explicit weight frees ordinary terrain for shared pushing. Built-in
    // weight (e.g. a rock) and switches keep their original anchoring.
    const controlled =
      piece.hasMagnet ||
      piece.hasBelt ||
      wind ||
      modifiers.some((t) => t === "activated" || t === "triggered");
    const mechanism = controlled || modifiers.includes("spring-loaded");
    const movableLoad = (base.courseSurface || base.courseCargo) && !piece.pinned && !mechanism;
    // Explicit stone adds mass like metal without inheriting its attraction.
    // Keep naturally heavy scenery (rocks, pillars) anchored by default.
    const denseLoad =
      movableLoad && !piece.launchSpeed && (piece.metal || modifiers.includes("stone"));
    // Released ice and wood share the same displacement and passenger rules.
    // Plain terrain still starts anchored, including the opening plank.
    const sinking = modifiers.includes("sinking");
    const released = modifiers.includes("loose");
    const looseLoad =
      normallyLoose || released || modifiers.includes("light") || modifiers.includes("heavy");
    const buoyantLoad =
      movableLoad &&
      !sinking &&
      ((piece.material === "wood" && (piece.floating || looseLoad)) ||
        (piece.material === "ice" && (modifiers.includes("ice") || looseLoad))) &&
      !piece.launchSpeed &&
      !piece.wheels &&
      !piece.thrust &&
      !piece.fallSpeed;
    const portable =
      piece.handling === "carry" &&
      (base.courseCargo ||
        piece.noun === "ball" ||
        buoyantLoad ||
        modifiers.includes("light") ||
        (movableLoad && piece.heavy));
    const watercraft =
      riverCraft(base) ||
      modifiers.includes("floating") ||
      modifiers.includes("swimming") ||
      modifiers.includes("amphibious") ||
      (piece.diving && piece.mountAction === "Drive") ||
      (piece.wheels && (piece.diving || base.swimming)) ||
      buoyantLoad;
    const sub =
      piece.diving &&
      watercraft &&
      (piece.wheels || base.aquatic === "sub" || piece.mountAction === "Drive");
    const afloat = !sinking && !piece.flying && mobile && (!piece.diving || sub) && watercraft;
    const onRoad =
      mobile &&
      !airborne &&
      !afloat &&
      (piece.wheels ||
        piece.iceGrip ||
        (piece.round && piece.noun === "ball" && piece.mountAction === "Ride"));
    const jumper = mobile && (modifiers.includes("jumping") || !!base.jumpSpeed);
    if (modifiers.includes("jumping") || modifiers.includes("grounded")) {
      if (
        piece.flying ||
        piece.pinned ||
        mechanism ||
        piece.thrust ||
        piece.fallSpeed ||
        !(animal || movableLoad || onRoad || afloat || piece.noun === "ball")
      )
        return;
    }
    const driving = modifiers.includes("drivable");
    const riding = modifiers.includes("rideable");
    if (
      driving &&
      ((animal && !airborne) ||
        (base.mountAction === "Ride" && !airborne && !afloat) ||
        modifiers.includes("sinking") ||
        !(onRoad || airborne || afloat))
    )
      return;
    // Keep shared vehicles within reach at GO unless the maker asks
    // for motion. Preserve the driver's speed and jump when parked.
    const vehicle =
      onRoad || ((airborne || afloat) && (piece.wheels || piece.mountAction === "Drive"));
    const needsDriver =
      vehicle &&
      (motorized || piece.rocketMotor || base.waitForDriver || (afloat && piece.wheels)) &&
      !piece.unrideable;
    const waiting =
      (driving || riding || needsDriver) &&
      !piece.propelled &&
      !modifiers.includes("swimming") &&
      // A motor alone waits for its driver. Direction and motion
      // requests still start moving traffic.
      !modifiers.some((m) => m && beltTraits.has(m));
    piece.driverSpeed = vehicle && waiting ? piece.speed : undefined;
    if (waiting && (onRoad || riding)) piece.jumpSpeed = 0;
    if (waiting) piece.speed = 0;
    // A saddle grants steering. The noun or another modifier supplies locomotion.
    if (driving || riding || modifiers.includes("unrideable")) {
      if (
        !mobile ||
        !(animal || airborne || afloat || onRoad || jumper) ||
        mechanism ||
        piece.thrust ||
        piece.fallSpeed ||
        piece.balloonLift ||
        piece.pinned
      )
        return;
    }
    // A material edit releases ordinary terrain. Preserve explicit anchors in
    // typed phrases and saved courses, including old "fixed metal" layouts.
    const materialWord = (word: string) => category(word) === category("metal");
    const materialEdit =
      !normallyLoose &&
      (denseLoad || buoyantLoad) &&
      anchor >= 0 &&
      selected?.word === piece.word &&
      !selected.modifiers.some(materialWord) &&
      piece.modifiers.some(materialWord) &&
      !normalize(text)
        .split(" ")
        .some((m) => traits.get(m) === "stationary");
    const weighted =
      movableLoad &&
      (modifiers.includes("heavy") ||
        (denseLoad && piece.heavy) ||
        (modifiers.includes("light") &&
          !piece.fixed &&
          (piece.handling === "push" || piece.launchSpeed)));
    // Release the default anchor when the maker adds light. Re-resolve
    // without fixed so size still determines whether to carry or push.
    const lightEdit =
      !normallyLoose &&
      (piece.instrument || movableLoad) &&
      selected?.word === piece.word &&
      modifiers.includes("light") &&
      !selected.modifiers.some((m) => traits.get(m) === "light") &&
      !normalize(text)
        .split(" ")
        .some((m) => traits.get(m) === "stationary");
    if (
      (materialEdit ||
        lightEdit ||
        jumper ||
        airborne ||
        afloat ||
        onRoad ||
        (mobile && (sinking || weighted || piece.fallSpeed || piece.thrust))) &&
      anchor >= 0
    ) {
      const next = piece.modifiers.filter((m) => traits.get(m) !== "stationary");
      return coursePiece(objectPhrase(next, piece.word), undefined, personal);
    }
    for (const mod of piece.modifiers) {
      const trait = equipmentTrait(mod);
      if (trait === "firefighting" && vehicle) continue;
      if (trait === "flying" || trait === "winged") continue;
      if (trait === "floating" || trait === "swimming" || trait === "amphibious") continue;
      if (
        trait === "loose" &&
        (piece.instrument ||
          (movableLoad && !piece.launchSpeed) ||
          (base.noun === "boat" && riverCraft(base) && !mechanism))
      )
        continue;
      if ((trait === "stone" || trait === "ice") && (base.courseSurface || base.courseCargo))
        continue;
      if (trait === "sinking" && (movableLoad || base.noun === "boat")) continue;
      if (trait === "diving" && sub) continue;
      if (trait === "self-propelled" && vehicle) continue;
      if (trait === "rocket-powered" && piece.rocketMotor && vehicle) continue;
      if (trait === "wheeled" || trait === "wheel-less") continue;
      if (
        trait === "heavy" &&
        (weighted ||
          flight ||
          watercraft ||
          piece.wheels ||
          piece.iceGrip ||
          animal ||
          piece.thrust ||
          piece.fallSpeed)
      )
        continue;
      if ((piece.slideRate || piece.cableRate) && (trait === "fast" || trait === "slow")) continue;
      if (piece.thrust && ["rocket-powered", "fast", "slow"].includes(trait)) continue;
      if (piece.fallSpeed && trait === "parachuting") continue;
      if ((airborne || afloat || onRoad || jumper) && beltTraits.has(trait)) continue;
      if ((animal || base.art === "ghost") && animalTraits.has(trait)) continue;
      if ((piece.art === "escalator" || escalatorRoute) && (trait === "up" || trait === "down"))
        continue;
      if ((wind && windTraits.has(trait)) || (piece.hasBelt && beltTraits.has(trait))) continue;
      if (!communityAdjectives.has(mod) && !colors.has(mod) && !courseTraits.has(trait)) return;
    }
    // A nozzle fires on demand. It is not a switch for linked machines.
    if (
      base.art === "extinguisher" &&
      !airborne &&
      !afloat &&
      !onRoad &&
      !mechanism &&
      piece.spray
    ) {
      const nozzle =
        piece.fixed || modifiers.includes("light") ? piece : describe("fixed", piece, true);
      return { ...nozzle, trigger: undefined };
    }
    // Animals and balls can bounce without being switchable devices.
    // An explicit mechanism anchors the piece instead.
    const passive =
      (!piece.fixed || airborne || afloat || onRoad) &&
      !mechanism &&
      (!piece.launchSpeed || weighted);
    // Thrust becomes personal jump fuel. Don't register a shared device.
    if (piece.thrust) {
      if (!passive || piece.bouncy || piece.fixed || piece.pinned) return;
      return {
        ...piece,
        fixed: true,
        handling: "anchored" as const,
        trigger: undefined,
        pickupOnly: true,
        outlet: "up" as const,
      };
    }
    if (piece.balloonLift && airborne) {
      if (!passive || piece.bouncy || piece.trigger) return;
      return { ...piece, fixed: true, handling: "anchored" as const, pickupOnly: true };
    }
    // Wearable wings glide like a wingsuit. A saddle still grants
    // control of the flying object itself.
    if (base.winged && airborne && passive && !piece.mountAction && !piece.trigger) {
      return {
        ...piece,
        fixed: true,
        handling: "anchored" as const,
        pickupOnly: true,
        canopy: "wing" as const,
        fallSpeed: modifiers.includes("light") ? 62 * 0.7 : 62,
      };
    }
    // Canopies are shared pickup zones. A fixed canopy is a solid platform.
    if (piece.fallSpeed && !piece.fixed) {
      if (!passive || piece.bouncy || piece.trigger || onRoad || afloat) return;
      return { ...piece, fixed: true, handling: "anchored" as const, pickupOnly: true };
    }
    if (onRoad) {
      if (!passive || piece.pinned || piece.outputs.thrust) return;
      return {
        ...piece,
        fixed: false,
        handling: "push" as const,
        trigger: undefined,
        roadRide: true,
      };
    }
    // A sinking hull loses both lift and propulsion. Gravity still lets
    // it rest on a bank, and hand-sized cargo can be rescued before it sinks.
    if (sinking && mobile) {
      if (controlled || airborne || piece.pinned) return;
      return {
        ...piece,
        handling: portable && !piece.launchSpeed ? ("carry" as const) : ("push" as const),
        trigger: undefined,
        speed: 0,
      };
    }
    if (afloat) {
      // Contact launches work on a shared hull at any weight. Switched
      // mechanisms still need an anchor, even on a spring-loaded surface.
      const floatingPad = base.courseSurface && piece.launchSpeed && !controlled;
      if (!passive && !floatingPad) return;
      const powered =
        piece.swimming ||
        !!piece.speed ||
        base.noun === "fish" ||
        modifiers.includes("left") ||
        modifiers.includes("right");
      const resting = waiting || piece.sleeping || modifiers.includes("stopped");
      // Buoyancy alone doesn't turn hand-held cargo into a powered ride.
      const carry =
        portable &&
        !piece.mountAction &&
        !jumper &&
        !powered &&
        !piece.launchSpeed &&
        (base.courseSurface || base.courseCargo || piece.noun === "ball");
      return {
        ...piece,
        fixed: false,
        handling: carry ? ("carry" as const) : ("push" as const),
        trigger: undefined,
        // The race channel has 40 units of water. Leave room for ballast
        // travel while keeping size modifiers relative to the original hull.
        aquatic: sub ? "sub" : piece.aquatic,
        h: sub ? (piece.h / base.h) * 30 : piece.h,
        roadRide: !!piece.wheels,
        waterRide: true,
        // Wooden cargo can float after a drop. Only an explicit flotation
        // request or an actual watercraft should start it out in the channel.
        placeOnWater: !carry || riverCraft(base) || modifiers.includes("floating"),
        floating: true,
        swimming: powered,
        speed: resting || !powered ? 0 : piece.speed || (piece.outlet === "left" ? -95 : 95),
      };
    }
    if (airborne) {
      if (!passive) return;
      const resting = waiting || piece.sleeping || modifiers.includes("stopped");
      const speed = resting ? 0 : piece.speed || (piece.outlet === "left" ? -105 : 105);
      return {
        ...piece,
        fixed: false,
        handling: "push" as const,
        trigger: undefined,
        speed,
        lift: 0,
        returns: !piece.animal,
      };
    }
    if (weighted && portable && passive && !animal && !jumper && !piece.launchSpeed)
      return { ...piece, trigger: undefined };
    if ((animal || weighted || jumper) && passive)
      return { ...piece, handling: "push" as const, trigger: undefined };
    // Plain food is a pass-through pickup. Preserve solid supports, mechanisms
    // and loose cargo when the maker explicitly asks for them.
    if (
      (courseFood(base) || base.drinkable) &&
      (piece.edible || piece.drinkable) &&
      !piece.fixed &&
      !piece.trigger &&
      !piece.modifiers.some((m) => traits.get(m) === "light")
    ) {
      return { ...piece, fixed: true, handling: "anchored" as const, pickupOnly: true };
    }
    // Cargo too large to carry stays pushable and can still be pulled by
    // magnets. Portable surfaces bounce on contact without a switch.
    if (
      passive &&
      (base.courseCargo ||
        (released && movableLoad) ||
        (portable && (piece.noun === "ball" || (base.courseSurface && piece.bouncy))))
    ) {
      return { ...piece, trigger: undefined };
    }
    // A portable instrument uses the same switch states as a fixed one.
    // Keep force-producing mechanisms on their anchored circuit.
    const loose = !piece.fixed && (modifiers.includes("light") || released);
    if (loose) {
      if (piece.handling !== "carry") return;
      if (!piece.trigger) return piece;
      if (
        !piece.instrument ||
        !piece.soundRange ||
        piece.trigger !== "device" ||
        piece.magnetic ||
        wind ||
        piece.hasBelt ||
        piece.bouncy ||
        piece.launchSpeed
      )
        return;
    }
    // An issued hand-sized solid is personal cargo. Keep shared terrain
    // anchored and preserve the usual climb and platform placements.
    if (
      issued &&
      base.courseSurface &&
      piece.handling === "carry" &&
      !piece.oneWay &&
      !piece.climbPath &&
      !piece.trigger &&
      !piece.launchSpeed
    )
      return piece;
    const resolved = loose || piece.fixed ? piece : describe("fixed", piece, true);
    if (resolved.trigger) {
      // Both switch states must fit the phrase budget before the race starts.
      const off = resolved.switchedOff ? resolved : describe("triggered", resolved, true);
      const active = describe("activated", off, true);
      if (
        !active.noise &&
        !active.bouncy &&
        !active.launchSpeed &&
        !active.airflow &&
        !active.magnetic &&
        !active.glow &&
        !active.broodRange &&
        !active.powerSource &&
        !active.solar
      ) {
        if (!active.conveyor) return;
        // A slick belt is usable terrain, but switching it would have no effect.
        if (!active.friction)
          return resolved.switchedOff ? undefined : { ...resolved, trigger: undefined };
      }
    }
    return resolved;
  } catch {
    // Incomplete input has no preview. The maker keeps the original draft.
    return;
  }
}

// A compound like "red panda" can also describe a painted panda. Offer
// the split when it changes the object's size, movement or controls.
function splitReading(draft: string, selected?: Existing) {
  const words = draft.replace(/^(a|an|the) /, "").split(" ");
  const start = afterModifiers(words, 0);
  if (start >= words.length - 1 || !category(words[start]) || !lookup(words.slice(start).join(" ")))
    return;
  const next = afterModifiers(words, start + 1);
  const noun = words.slice(next).join(" ");
  if (!lookup(noun)) return;
  const split = objectPhrase(words.slice(0, next), noun);
  const alternate = coursePiece(split, selected);
  if (!alternate) return;
  const original = coursePiece(draft, selected);
  if (
    !original ||
    original.w !== alternate.w ||
    original.h !== alternate.h ||
    original.handling !== alternate.handling ||
    original.trigger !== alternate.trigger ||
    original.waterRide !== alternate.waterRide ||
    original.speed !== alternate.speed
  )
    return split;
}

// Search only race nouns before the four-result cutoff. Validate the full
// phrase, including adjective edits, against the same resolver as placement.
export function raceSuggestions(
  text: string,
  selected?: Existing,
  crossing?: (name: string) => ReturnType<typeof coursePiece>,
) {
  const draft = normalize(text);
  const accepts = crossing ?? ((name: string) => coursePiece(name, selected));
  const candidates = new Set<string>();
  const add = (name: string) => {
    if (name && name.length <= 64 && candidates.size < 4 && !candidates.has(name) && accepts(name))
      candidates.add(name);
  };
  if (!draft) {
    for (const name of crossing
      ? ["ladder", "kayak", "jetpack", "trampoline"]
      : selected
        ? ["red", "tiny", "slippery", "bouncy"]
        : ["spring deck", "light tiny crate", "playful dog", "soccer ball"])
      add(name);
    return [...candidates];
  }
  // A complete word may still be the prefix of another crossing (plan → plank).
  // Leave the exact draft buildable until the racer selects a completion.
  if (crossing?.(text)) {
    if (draft.length >= 3 && courseNames.includes(draft)) {
      for (const name of courseNames) {
        if (name.length > draft.length && name.startsWith(draft) && !name.includes(" ")) add(name);
        if (candidates.size === 4) break;
      }
    }
    return [...candidates];
  }
  const tail = trailingTraits(draft.trimEnd().replace(/^(a|an|the) /, ""), nounStart, fixtures);
  if (tail?.error) {
    for (const option of tail.options)
      if (option.startsWith(tail.value) || near(tail.value, option)) add(tail.replace(option));
    if (candidates.size) return [...candidates];
  }
  // A correction can restore a compound whose only playable reading is the second one.
  function alternatives(name: string) {
    // The same correction can paint a bell or replace it with fruit.
    // Keep the bare edit first and make the noun explicit for placement.
    if (selected && name.split(" ").every((word) => word === "and" || category(word))) {
      const noun = coursePiece(name);
      if (noun && noun.word !== selected.word && coursePiece(name, selected)?.word !== noun.word)
        return [name, "the " + name];
    }
    const senses = meanings(name, selected);
    if (senses.length) return senses.map(({ idea }) => idea.name);
    const split = splitReading(name, selected);
    return split ? [name, split] : [];
  }
  // Keep a known animal or floating object in the phrase when a
  // saddle is all it needs to become a personal crossing.
  if (crossing && coursePiece(text) && !crossing(text)) {
    add("rideable " + draft.trimEnd());
    if (candidates.size) return [...candidates];
  }
  for (const name of alternatives(draft.trimEnd())) add(name);
  const pictured = !crossing && draft.split(" ").some((m) => traits.get(m) === "collectible");
  const matches = phraseSuggestions(
    draft,
    !!selected,
    pictured ? undefined : courseNames,
    (name) => {
      const choices = alternatives(name);
      return (choices.length ? choices : [name]).filter(accepts);
    },
  );
  for (const name of matches) if (candidates.size < 4) candidates.add(name);
  for (const name of modifierSuggestions(draft, !!selected)) {
    if (name.endsWith(" ")) {
      for (const noun of ["plank", "crate", "dog", "spring deck"]) add(name + noun);
    } else add(name);
  }
  if (!candidates.size && !accepts(text)) {
    try {
      const idea = describe(text, selected);
      // Offer the noun without the incompatible modifier, never apply it automatically.
      for (let i = 0; i < idea.modifiers.length && candidates.size < 4; i++) {
        add(
          objectPhrase(
            idea.modifiers.filter((_, j) => i !== j),
            idea.word,
          ),
        );
      }
      add(idea.word);
      for (const noun of ["plank", "dog", "spring deck", "soccer ball"]) {
        if (idea.modifiers.length) add(objectPhrase(idea.modifiers, noun));
      }
    } catch {
      // UnknownWord supplies the exact range to correct on submit.
    }
  }
  return [...candidates];
}

// Separate a transferred color from the noun so e.g. painting a fox red
// cannot silently change it to the distinct "red fox" vocabulary entry.
export function repaint(target: ReturnType<typeof describe>, pigment: string) {
  const mods = target.modifiers.filter((w) => traits.get(w) !== "painted");
  return changeFinish(target, [...mods, pigment + "-painted"]);
}

export function scrub(target: ReturnType<typeof describe>) {
  const legacy = target.painted && !target.modifiers.some((w) => layers.has(w));
  const mods = target.modifiers.filter(
    (w) =>
      traits.get(w) !== "painted" &&
      category(w) !== categories.get("clean") &&
      !(legacy && (colors.has(w) || traits.get(w) === "rainbow")),
  );
  if (lookup(target.word)?.initialCoating) mods.push("clean");
  return changeFinish(target, mods);
}

export function feedPhrase(target: Existing) {
  // Implicit appetites have no hungry token to replace on very long phrases.
  const next = target.modifiers.filter((w) => category(w) !== category("hungry"));
  if ([...next, "fed", target.word].join(" ").length <= 64) return describe("fed", target);
  return describe(
    [...next.filter((w) => category(w) !== category("picky")), "fed", target.word].join(" "),
  );
}

export function clearState(target: Existing, state: "wet" | "smoky" | "thirsty" | "broken") {
  const remaining = target.modifiers.filter((w) => traits.get(w) !== state);
  return describe([...remaining, target.word].join(" "));
}

// Keep the underlying finish (including deliberately slippery surfaces) after washing.
export function recoat(target: ReturnType<typeof describe>, coating?: Coating) {
  const modifiers = target.modifiers.filter((w) => category(w) !== categories.get("clean"));
  if (coating) modifiers.push(coating);
  else if (lookup(target.word)?.initialCoating) modifiers.push("clean");
  return changeFinish(target, modifiers);
}
function changeFinish(target: ReturnType<typeof describe>, modifiers: string[]) {
  const phrase = [...modifiers, target.word].join(" ");
  const recipe = lookup(target.word)?.cooksTo;
  if (
    phrase.length > 64 ||
    (target.hatchesTo && [...modifiers, target.hatchesTo].join(" ").length > 64) ||
    (target.grows && [...modifiers, "rooted", target.grows].join(" ").length > 64) ||
    (recipe && [...modifiers, recipe].join(" ").length > 64)
  )
    return;
  return describe(phrase);
}
