// Keep these groups in initialization order.
import { runKeyboard } from "../../ui/input/runKeyboard";
import { type RunAction, runKeys, runPrompt } from "../../ui/settings/controls";
import { preferences } from "../../ui/settings/store";
import { anchorPosition, attachmentLabel } from "./attachments";
import { typingSpeed, typingTime } from "./typing";

// CPU choices

import {
  buildPriorities,
  choices,
  cpuBuildLimit,
  hasAscentKit,
  jumpChoices,
  preference,
  randomRoll,
  recoveryChoices,
} from "./raceChoices";

// Route planning

import { landscapeHint, landscapeMove, landscapePlans, suitPlans } from "./landscapeRoute";
import { advanceMillRoute, galleryStep, millRoute, recoverySite, releaseHint } from "./millRoute";
import { suits } from "./raceSuits";

// Equipment hints

import { chalkPlacement, inputDelay } from "./chalkApproach";
import { flightInput, flightTools, gripTools, highTools, hints } from "./raceTools";

// Physics, audio and round timing

import R from "@dimforge/rapier2d-deterministic-compat";
import { instruments } from "../../audio/instruments";
import { roundClock } from "../../core/roundClock";
import { actionLabel, isEscalator, manualSprayer, modeFor } from "./actions";
import { anchor, ascent, firesLine, rigs } from "./airspace";
import { ceiling, pitch, required } from "./collapse";
import { controller, gamepads } from "./controller";
import { courseView } from "./courseView";

// Course inspection and presentation

import { terrainReport } from "./courseInspector";
import { courseWordMenu } from "./courseWordMenu";
import { cpuCourse } from "./cpuCourses";
import { buildingSeconds } from "./devPanel";
import { seatColors as defaultSeatColors, painter } from "./draw";
import { names as defaultNames, portrait as defaultPortrait } from "./millwater";

// Round admission

import { acceptsNext, authorizeNext } from "./admission";
import { staleTicks, validMask } from "./online/events";

// Map and product settings

import { mapSeedControls, planNextMap, rememberRaceMap, takeMapSeed } from "./mapSeed";
import { gameProduct, type PartyOptions, productFeatureUrl, productRevision } from "./product";

// Recap and replay

import { recap, recapPanel } from "../../ui/recap";
import { checkpoint, type RoundRecord, readMatch } from "./raceHistory";
import {
  boundaryHint,
  canCarryParcel,
  openRace,
  parcelClear,
  raceLink,
  replayGeneration,
  replayProfile,
} from "./raceLink";

// Session and storage

import { attachDiagnostics } from "./diagnostics";
import { heartbeatMs } from "./online/guest";
import { raceRoom } from "./raceRoom";
import { sandboxCatchUp, sandboxHistory } from "./sandboxReplay";
import {
  clearScene,
  pinnedWords,
  pinWord,
  saveScene,
  sceneSlots,
  unpinWord,
} from "./studioStorage";

// Simulation and creation

import {
  bank,
  courseBounds,
  crossingPiece,
  describe as describeWord,
  type Idea,
  keyFits,
  lockHint,
  type Point,
  type Prop,
  river,
  sandboxPiece,
  sandboxRequest,
} from "./river";
import {
  type CourseGeneration,
  currentCourseGeneration,
  raceSeconds as defaultRaceSeconds,
  roomSeedCount,
} from "./terrain";
import {
  communityAdjectives,
  communityObjects,
  courseNames,
  coursePiece,
  creationWords,
  hardCarrySpeed,
  levelWords,
  type MatchClaims,
  makerWords,
  pickupWeight,
} from "./words";
import "./party.css";
import { itemKeyboard } from "./itemKeyboard";
import { landscapePrompt, portraitTest, touchScreen } from "./landscape";
import "./raceHud.css";
import { placementLens } from "./placementLens";
import { touchControls } from "./touch";

const pieces = [
  ...new Set([
    "plank",
    "tiny plank",
    "tiny crate",
    "light tiny crate",
    "light box",
    "bed",
    "firm mattress",
    "sofa",
    "coffee table",
    "bookshelf",
    "chair",
    "jetpack",
    "rocket boots",
    "fast rocket",
    "rocket-powered crate",
    "helium balloon",
    "hot air balloon",
    "parachute",
    "light umbrella",
    "hang glider",
    "parachuting crate",
    "car",
    "left taxi",
    "school bus",
    "race car",
    "bike",
    "wheeled crate",
    "raft",
    "left ferry",
    "speedboat",
    "swimming crate",
    "dolphin",
    "blue whale",
    "eagle",
    "left dragon",
    "fast magic carpet",
    "winged plank",
    "flying pig",
    "stopped cloud",
    "dog",
    "playful dog",
    "dog bone",
    "hungry rabbit",
    "fast mouse",
    "cheese",
    "loyal horse",
    "shy cat",
    "angry bull",
    "apple",
    "pizza",
    "cookie",
    "triggered bell",
    "light triggered bell",
    "sleeping loyal dog",
    "drum",
    "loud piano",
    "alarm clock",
    "musical plank",
    "water bottle",
    "coffee",
    "decaf latte",
    "lemonade",
    "thirsty dog",
    "drinkable plank",
    "edible boardwalk",
    "candied spring",
    "magnet",
    "steel ball",
    "triggered electromagnet",
    "magnetic boardwalk",
    "light metal crate",
    "paper clip",
    "soccer ball",
    "basketball",
    "tennis ball",
    "light bowling ball",
    "fixed beach ball",
    "crate",
    "spring",
    "slippery plank",
    "bouncy plank",
    "tiny slippery plank",
    "tiny bouncy plank",
    "tiny spring",
    "slippery crate",
    "bouncy crate",
    "boardwalk",
    "muddy racetrack",
    "oily boardwalk",
    "sticky ice bridge",
    "mudflat",
    "stepping stone",
    "tiny ice bridge",
    "red spring deck",
    "updraft",
    "triggered up fan",
    "windy upward boardwalk",
    "left conveyor",
    "triggered spring deck",
    "triggered conveying plank",
    "triggered bouncy plank",
    "striped catwalk",
    ...courseNames,
  ]),
];
const spans = choices.span;
// Parse once, since goal text updates every frame. Keep ordinary keys
// first so a plain lock needn't consume a master key for a colored one.
const spareKeys = [
  "key",
  "keycard",
  "spare key",
  "door key",
  "house key",
  "access card",
  "master key",
  "skeleton key",
  "universal key",
  "passkey",
  "magic key",
  "golden master key",
].flatMap((phrase) => {
  const key = crossingPiece(phrase);
  return key ? [{ phrase, key, words: creationWords(key, phrase) }] : [];
});
const keys = [
  ["KeyA", "KeyD", "KeyW", "KeyS", "KeyE", "KeyF", "KeyQ", "KeyR"],
  ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "ShiftRight", "Comma", "Period"],
];
const typingBit = 1 << 8;
const previousDevice = 1 << 20;
const jumpButton = 1 << 29;
// Bits 17–24 carry two four-bit stick magnitudes. Digital keys retain full speed.
const strength = (magnitude: number) => (magnitude || 15) / 15;
const pads = () =>
  Array.from(gamepads()).filter((p): p is Gamepad => !!p && p.mapping === "standard");

function animalHint(idea: ReturnType<typeof describeWord>) {
  if (idea.sleeping) return "Sleeping. Place a bell within earshot or add awake.";
  if (!idea.speed) return "Stopped. Select the animal and type fast to get it moving.";
  if (idea.thirsty) return "Follows the nearest drink. Try water or a light juice box.";
  if (idea.hungry) return "Follows " + (idea.meal || "food") + ". Each runner still gets a boost.";
  switch (idea.mood) {
    case "shy":
      return "Runs away from the nearest runner.";
    case "angry":
      return "Charges the nearest runner. Jump to get past.";
    case "loyal":
      return "Follows the nearest runner.";
    case "curious":
      return "Follows moving objects. Try rolling a ball past it.";
    case "playful":
      return "Chases toys. Pick up a ball to lead it.";
  }
  const bait = {
    toy: "soccer ball",
    produce: "apple",
    cheese: "cheese",
    meat: "steak",
    fish: "fish fillet",
  };
  return idea.seeks
    ? "Try " + bait[idea.seeks] + " to lead it."
    : "Try playful or hungry to make it follow a lure.";
}
export async function play(options: PartyOptions = {}) {
  const params = new URLSearchParams(location.search);
  const wordPreview = params.has("object") || params.has("adjective");
  const crew = options.crew;
  const names = crew?.names ?? defaultNames;
  const seatColors = crew?.colors ?? defaultSeatColors;
  const pressPass = crew?.portrait ?? defaultPortrait;
  await R.init();
  document.body.innerHTML = `<main class="play-surface">
 <header><h1>${gameProduct}</h1><strong></strong><time></time><button id="inspectTerrain" aria-label="Inspect terrain">Map seed</button><div class="modes"><button data-fullscreen>Fullscreen</button><button id="sound" aria-pressed="false">Sound off</button><a href="?online">Online</a><a href="?handoff">2-player handoff</a><a href="?online&action=solo">Solo</a><a href="?classic">Classic</a></div></header>
 <section id="standings" aria-label="Race standings"></section>
 <div id="personalBuilds" hidden></div>
 <div id="dispatch" hidden></div>
 <div id="raceGoal" hidden></div>
 <div id="chalkPlacement" hidden></div>
 <div class="field"><canvas id="worldView" width="1000" height="480" aria-label="Six racers cross the landscape to the red flag"></canvas><div class="stage"><div class="arena"><div id="aim" hidden></div></div></div></div>
 <div class="hud-space"></div>
 <aside id="roster"><button id="resumeMatch" hidden></button><span id="count"></span><button id="first" hidden>P1 gamepad</button><button id="second">Add arrows</button></aside>
 <span id="padHelp" hidden></span>
 <nav><div class="word-entry"><input maxlength="128" role="combobox" autocomplete="off" aria-controls="pieces" aria-autocomplete="list" aria-expanded="false" aria-label="Course piece" value="tiny crate"><div id="pieces" role="listbox" aria-label="Race words" hidden></div></div>
 <button id="parcel">Add parcel</button><button id="snackRule" hidden>Require snacks</button><button id="switchRule" hidden>Require switch</button><button id="removePiece" hidden>Remove</button><button id="undo">Undo</button><div id="review" hidden><button id="prior" aria-label="Previous course">&#9664;</button> <span id="courseName" aria-live="polite"></span> <button id="later" aria-label="Next course">&#9654;</button> <small id="nextMapSeed" hidden></small></div><button id="remix" hidden>Remix</button><button id="copyCourse">Copy course</button><input id="manualCourse" aria-label="Course link" readonly hidden><button id="go">Start race</button></nav>
 <form id="crossing" hidden>
   <label><span>Your crossing</span> <input aria-label="Your crossing" role="combobox" aria-autocomplete="list" aria-controls="crossingWords" aria-expanded="false" maxlength="64" autocomplete="off" placeholder="plank, equip ball…"></label>
   <div id="crossingWords" role="listbox" tabindex="-1" aria-label="Crossing words" hidden></div>
   <button type="submit">Build</button><button type="button" data-piece="plank">Plank</button><button type="button" id="rig">Flight kit</button>
 </form>
 <p role="status"></p>
 <dialog id="studioLibrary" aria-labelledby="studioTitle">
   <h2 id="studioTitle">Saved Studio scenes</h2>
   <p id="studioSlots"></p>
   <ul aria-label="Saved scenes"></ul>
   <form method="dialog"><button>Close</button></form>
 </dialog>
 <dialog id="terrainInspector" aria-labelledby="terrainHeading">
   <h2 id="terrainHeading">Starting terrain</h2>
   <dl>
     <dt>Current map seed</dt><dd><code id="terrainMapSeed"></code></dd>
     <dt>Terrain ID</dt><dd><code id="terrainId"></code></dd>
     <dt>First river</dt><dd id="terrainRiver"></dd>
     <dt>Second creek</dt><dd id="terrainCreek"></dd>
     <dt>Upper pier offset</dt><dd id="terrainOffset"></dd>
   </dl>
   <small id="networkRules" hidden></small>
   <div id="terrainSeedControls"></div>
   <small id="roundSeedRule" hidden>Each round gets a random seed unless Lock seed is checked.</small>
   <div id="demoSeedActions" hidden>
     <button type="button" id="restartDemo">Restart demo</button>
     <small>Restart at round 1 with fresh results. Leave the seed blank for a random map.</small>
   </div>
   <input id="seedForCopying" aria-label="Map seed for manual copying" readonly hidden>
   <textarea id="terrainReport" aria-label="Terrain report for manual copying" rows="5" readonly hidden></textarea>
   <form method="dialog">
     <button type="button" id="leaveRace" hidden>Leave race</button>
     <button type="button" id="copyMapSeed">Copy map seed</button>
     <button type="button" id="copyTerrain">Copy terrain report</button>
     <button>Close</button>
   </form>
 </dialog>
 </main>`;
  document.body.hidden = false;
  const get = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const main = get("main");
  if (portraitTest) main.classList.add("portrait-test");
  const sound = instruments(get<HTMLButtonElement>("#sound"));
  function playInstrument(item: Idea) {
    if (item.noise && !room?.replaying) sound(item.instrument ?? "speaker", item.material);
  }
  const canvas = get<HTMLCanvasElement>("canvas"),
    context = canvas.getContext("2d")!,
    draw = painter(context, crew);
  const arena = get(".arena");
  const hudSpace = get(".hud-space");
  // Use the same logical frame for placement, the controller cursor and the overview.
  function frameWorld() {
    const rect = canvas.getBoundingClientRect();
    const box = arena.getBoundingClientRect();
    const density = Math.min(devicePixelRatio, 2);
    const width = Math.round(rect.width * density),
      height = Math.round(rect.height * density);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = (box.width * density) / 1000;
    context.setTransform(
      scale,
      0,
      0,
      scale,
      (box.left - rect.left) * density,
      (box.top - rect.top) * density,
    );
    return density;
  }
  const input = get<HTMLInputElement>("input"),
    go = get<HTMLButtonElement>("#go"),
    roster = get("#roster"),
    count = get("#count"),
    firstPad = get<HTMLButtonElement>("#first"),
    second = get<HTMLButtonElement>("#second"),
    parcel = get<HTMLButtonElement>("#parcel"),
    undo = get<HTMLButtonElement>("#undo");
  const status = get("p"),
    title = get("header strong"),
    clock = get("time");
  const makerPad = controller(arena, input);
  const aim = get("#aim"),
    help = get("#padHelp");
  let writing = false,
    cursor: Point | undefined;
  function closeEditor() {
    words.clear();
    makerPad.close();
    writing = false;
    cursor = undefined;
    aim.hidden = help.hidden = true;
  }
  const seats = seatColors.map((color, i) => {
    const card = document.createElement("article");
    card.style.backgroundColor = color;
    card.style.setProperty("--pass", "url(" + pressPass(i) + ")");
    card.dataset.name = names[i];
    get("section").append(card);
    return {
      card,
      i,
      finish: null as number | null,
      builtUntil: 0,
      control: "",
      pad: -1,
      offline: false,
      use: false,
      take: false,
      nextCargo: false,
      nextDevice: false,
      jumpButton: false,
      fly: false,
      up: false,
      down: false,
      direction: 0,
    };
  });
  let millRoutes = seats.map(millRoute);
  const rejected = new Set<string>();
  let roundIndex = 0;
  let rematches = 0,
    roomSeed = wordPreview ? 0 : Math.floor(Math.random() * roomSeedCount);
  // The lobby backdrop and word preview never consume a map selection.
  let mapSeed = 0;
  let sandbox = false;
  let historyLog: ReturnType<typeof sandboxHistory> | undefined;
  let catchingUp: ReturnType<typeof sandboxCatchUp> | undefined;
  let inventory: { prior?: MatchClaims; remaining: number } | undefined;
  const courseRiver = (profile: number, generation: CourseGeneration = currentCourseGeneration) =>
    river(
      undefined,
      undefined,
      playInstrument,
      courseBounds,
      profile,
      sandbox,
      generation,
      inventory,
    );
  let scene = courseRiver(mapSeed),
    dual = false,
    padFirst = false,
    phase: "build" | "ready" | "race" | "result" = "build",
    remaining = 0,
    timer = roundClock(),
    ticks = 0,
    lag = 0;
  let pos: Point | undefined;
  let aiming = false;
  const removePiece = get<HTMLButtonElement>("#removePiece");
  let selected: Prop | undefined;
  const words = courseWordMenu(input, get("#pieces"), status, () => selected);
  let previousDraft = "";
  // Replace a preset or placed piece once. Refocusing a partial word must keep the caret.
  let replaceOnFocus = true;
  let drag: { id: number; start: Point; offset: Point } | undefined;
  function selectPiece(item: Prop) {
    selected = item;
    removePiece.hidden = false;
    draftTarget = undefined;
    previousDraft = input.value;
    input.value = item.name;
    replaceOnFocus = true;
    pos = item.body.translation();
    undo.textContent = "Cancel";
    status.textContent =
      "Move " +
      item.name +
      " or type new words. Enter applies in place. Cancel keeps the original.";
  }
  function deselect() {
    if (selected && (selected.climbingChalk || scene.props.some((p) => p.climbingChalk)))
      pos = undefined;
    if (selected) input.value = previousDraft;
    selected = undefined;
    removePiece.hidden = true;
    drag = undefined;
    undo.textContent = "Undo";
  }
  const edits: Array<() => void> = [];
  function parcelMode(active: boolean) {
    aiming = active;
    parcel.textContent = active ? "Cancel" : scene.parcel ? "Remove parcel" : "Add parcel";
    parcel.setAttribute("aria-pressed", String(active));
  }
  parcel.onclick = () => {
    deselect();
    if (scene.parcel) {
      const at = scene.parcel,
        carrier = scene.parcelCarrier;
      edits.push(() => scene.setParcel(at, carrier));
      scene.setParcel();
      parcelMode(false);
      status.textContent = "Straight race to the red flag.";
      return;
    }
    parcelMode(!aiming);
    status.textContent = aiming
      ? "Click open space for a checkpoint, or click an object to attach it. Everyone must touch the parcel."
      : "Place a course piece or start the race.";
  };
  const keyboard = runKeyboard();
  const pressed = new Set<string>();
  const taps = new Set<string>();
  let changedAt: number | undefined;
  function controlChanged(event: Event) {
    if (room && phase === "race") changedAt ??= event.timeStamp;
  }
  const touch = touchControls(
    get(".field"),
    keys[0],
    (code) => {
      if (phase === "race") taps.add(code);
    },
    controlChanged,
  );
  const lens = placementLens(get(".field"), context);
  const placement = get("#chalkPlacement");
  let touchAim: number | undefined;
  let placementPointer: number | undefined;
  function cancelAim() {
    if (touchAim === undefined) return;
    touchAim = undefined;
    if (drag) deselect();
    pos = undefined;
    lens();
  }
  const view = courseView(canvas, arena, () => {
    placementPointer = undefined;
    cancelAim();
    if (drag) deselect();
    pos = undefined;
    aim.hidden = true;
  });
  const held = (code: string) => pressed.has(code) || touch.held(code);
  // Pointer previews redraw each frame. Parse only when the player edits.
  const requested = new URLSearchParams(location.search).get("object")?.replaceAll("-", " ");
  if (requested && communityObjects.has(requested)) input.value = requested;
  const adjective = new URLSearchParams(location.search).get("adjective");
  if (!requested && adjective && communityAdjectives.has(adjective))
    input.value = adjective + " crate";
  let placementQueue: { name: string; placementGroup?: Idea["placementGroup"] }[] = [];
  input.addEventListener("input", () => {
    placementQueue = [];
  });
  function placementHint() {
    return (
      "Choose where to place the " +
      placementQueue[0].name.replace(/ each$/, " for everyone") +
      "." +
      (placementQueue.length > 1 ? " " + placementQueue.length + " pieces left." : "")
    );
  }
  let draft = input.value;
  let draftTarget: Prop | undefined;
  let preview = coursePiece(draft);
  const piece = () => {
    if (input.value !== draft || draftTarget !== selected) {
      draftTarget = selected;
      draft = input.value;
      preview = coursePiece(draft, selected);
    }
    return preview;
  };
  let previousStart = false;
  function assign() {
    const controllers = pads();
    // The opening Start press claims the editor. Require a fresh press to race.
    const join = !!controllers[0]?.buttons[9]?.pressed && document.hasFocus();
    if (join && !previousStart && !padFirst) {
      padFirst = true;
      makerPad.poll(controllers[0].index);
    }
    previousStart = join;
    if (!controllers.length && padFirst) {
      padFirst = false;
      closeEditor();
    }
    firstPad.hidden = !controllers.length;
    const action = padFirst ? (touchScreen ? "P1 touch" : "P1 keyboard") : "P1 gamepad";
    if (firstPad.textContent !== action) firstPad.textContent = action;
    let next = 0;
    seats.forEach((s, i) => {
      const keyboard = i === 0 && !padFirst ? "WASD" : i === 1 && dual ? "Arrows" : "";
      const pad = keyboard ? undefined : controllers[next++];
      s.pad = pad?.index ?? -1;
      s.offline = false;
      s.control = keyboard || (pad ? "Pad " + (pad.index + 1) : "CPU");
    });
    const humans = seats.filter((s) => s.control !== "CPU").length;
    const label =
      (humans === 6 ? "All six seats joined" : humans + " joined · " + (6 - humans) + " CPU") +
      (!padFirst && controllers.length
        ? " · Start on Pad " + (controllers[0].index + 1) + " takes P1"
        : humans < 6
          ? " · Press a gamepad button to join"
          : "");
    if (count.textContent !== label) count.textContent = label;
  }
  firstPad.onclick = () => {
    closeEditor();
    padFirst = !padFirst;
    assign();
  };
  // Once play begins never shift occupied seats to fill a hole in the browser's pad list.
  function reconnect() {
    const controllers = pads();
    for (const s of seats) {
      if (s.pad < 0) continue;
      s.offline = !controllers.some((p) => p.index === s.pad);
      if (!s.offline) continue;
      const replacement = controllers.find(
        (p) => p.buttons[9]?.pressed && !seats.some((other) => other.pad === p.index),
      );
      if (replacement) {
        s.pad = replacement.index;
        s.control = "Pad " + (s.pad + 1);
        s.offline = false;
      }
    }
  }
  const snackRule = get<HTMLButtonElement>("#snackRule");
  function collectionName(world: ReturnType<typeof river>) {
    let total = 0,
      cards = 0,
      coins = 0,
      gems = 0,
      treasures = 0,
      drinks = 0;
    for (const item of world.props) {
      if (!world.isCollectible(item)) continue;
      total++;
      if (item.lootKind === "card") cards++;
      // A container is one collection, even with several rewards.
      const contents = item.rewards;
      const first = contents?.[0]?.lootKind;
      const kind =
        item.lootKind ??
        (first && contents?.every((r) => r.lootKind === first) ? first : undefined);
      if (kind === "coin") coins++;
      if (kind === "gem") gems++;
      if (item.lootContainer || item.lootKind) treasures++;
      if (item.drinkable) drinks++;
    }
    if (cards) return cards < total ? "items" : total === 1 ? "card" : "cards";
    if (coins === total && coins) return total === 1 ? "coin" : "coins";
    if (gems === total && gems) return total === 1 ? "gem" : "gems";
    if (treasures) return treasures < total ? "items" : total === 1 ? "treasure" : "treasures";
    if (drinks && drinks < total) return "snacks/drinks";
    return (drinks ? "drink" : "snack") + (total === 1 ? "" : "s");
  }
  function collectionProgress(count: number) {
    return collectionName(scene) + " " + count + "/" + scene.snackGoal;
  }
  function collectionGoal(world: ReturnType<typeof river>) {
    const total = world.snackCount();
    return (
      "Collect " +
      (total === 1 ? "the " : world.snackGoal + " of " + total + " ") +
      collectionName(world)
    );
  }
  function switchTask(devices = scene.raceDevices()) {
    if (devices.length && devices.every((item) => item.locked))
      return devices.length === 1 ? "Use " + lockHint(devices[0]) : "Use a key at a gate";
    if (devices.length && devices.every((item) => item.doorway)) return "Open or close a gate";
    if (!devices.some((item) => item.courseControl === "plate"))
      return devices.some((item) => item.doorway) ? "Use a gate or switch" : "Use a switch";
    return devices.every((item) => item.courseControl === "plate")
      ? "Land on a pressure plate"
      : "Land on a plate or use a switch";
  }
  function snackBriefing() {
    return (
      collectionGoal(scene) +
      (scene.requireSwitch ? ", " + switchTask().toLowerCase() : "") +
      (scene.parcel ? ", touch the parcel" : "") +
      " then reach the flag. Each runner collects separately."
    );
  }
  snackRule.onclick = () => {
    if (snackRule.hidden) return;
    const prior = scene.snackGoal;
    edits.push(() => (scene.snackGoal = prior));
    scene.snackGoal = (prior + 1) % (scene.snackCount() + 1);
    remaining ||= buildSeconds;
    status.textContent = scene.snackGoal
      ? snackBriefing()
      : "Collection is optional again. Pickups still boost speed.";
  };
  const switchRule = get<HTMLButtonElement>("#switchRule");
  switchRule.onclick = () => {
    if (switchRule.hidden) return;
    const prior = scene.requireSwitch;
    edits.push(() => (scene.requireSwitch = prior));
    scene.requireSwitch = !prior;
    remaining ||= buildSeconds;
    status.textContent = scene.requireSwitch
      ? "Each runner must " +
        (scene.raceDevices().some((item) => item.courseControl === "plate" || item.doorway)
          ? switchTask().toLowerCase()
          : (room && touchScreen ? "tap " : "press ") + switchControl() + " near a device") +
        " before finishing."
      : "Switches are optional again.";
  };
  function placing(i: number, times = seats.map((s) => s.finish)) {
    const finish = times[i];
    if (finish === null) return "";
    const rank = 1 + times.filter((t) => t !== null && t < finish).length;
    return "#" + rank + " " + (finish * scene.dt).toFixed(3) + "s";
  }
  const goalBar = get("#raceGoal");
  const goalText = document.createElement("span");
  const progress = document.createElement("b");
  const actionPrompt = document.createElement("small");
  progress.hidden = actionPrompt.hidden = true;
  const scores = document.createElement("button");
  scores.id = "raceScores";
  scores.hidden = true;
  scores.setAttribute("aria-controls", "standings personalBuilds");
  scores.title = "Racers, controls and your creations";
  clock.after(scores);
  const personalBuilds = get("#personalBuilds");
  function showScores(open: boolean) {
    scores.setAttribute("aria-expanded", String(open));
    main.classList.toggle("scores-open", open);
    personalBuilds.hidden = !open;
  }
  scores.onclick = (event) => {
    showScores(!!personalBuilds.hidden);
    if (!personalBuilds.hidden) hud();
    if (event.detail || personalBuilds.hidden) scores.blur();
  };
  function raceHud(active: boolean) {
    const playing = active && !demo && !room?.watching;
    main.classList.toggle("race-active", active);
    main.classList.toggle("race-player", playing);
    scores.hidden = !playing;
    if (studio) {
      // A test run has no expiry. The opening already contains every editor change.
      if (active) clock.after(rewindScene);
      else openStudio.before(rewindScene);
      rewindScene.hidden = false;
      rewindScene.setAttribute("aria-label", "Rewind scene");
      rewindScene.textContent = active ? "Rewind" : "Rewind scene";
    }
    progress.hidden = actionPrompt.hidden = true;
    showScores(false);
  }
  let noticeUntil = 0;
  let timedNotice = "";
  let briefing = "";
  function expireNotice(seconds: number) {
    timedNotice = status.textContent ?? "";
    noticeUntil = ticks + Math.ceil(seconds / scene.dt);
  }
  const switchName = document.createElement("button");
  switchName.hidden = true;
  function keyHint(action: RunAction) {
    return runPrompt(action, preferences.original).split(" / ")[0];
  }
  function raceKeys() {
    const settings = preferences.original;
    const { jump, left, drop, right } = runKeys(settings);
    const movement = settings.shortcuts
      ? (jump + left + drop + right).toUpperCase() + " or arrows"
      : "Arrows";
    return movement + " · " + keyHint("action") + " activate · " + keyHint("grab") + " grab";
  }
  switchName.title = "Next action (R) · Previous action (Shift+R)";
  switchName.onclick = (e) => {
    controlChanged(e);
    if (room && phase === "race") taps.add(e.shiftKey ? "PreviousDevice" : "KeyR");
  };
  goalBar.append(progress, " ", goalText, " ", actionPrompt, switchName);
  function availableKey(seat: number, lock: Prop) {
    const choices = spareKeys.filter(
      ({ key, words }) => keyFits(lock, key) && !scene.words.conflicts(words).length,
    );
    if (!choices.length) return;
    // Pair free words with racers who still need a key in round order.
    // Skip anyone who built a fitting key, even if it isn't picked up yet.
    let index = 0;
    for (let i = roundIndex; i !== seat; i = (i + 1) % seats.length) {
      if (
        !scene.hasKey(scene.racers[i], lock) &&
        !scene.buildsBySeat[i].some((p) => p.keyType && keyFits(lock, p))
      )
        index++;
    }
    return choices[index % choices.length].phrase;
  }
  // The first launch needs a clear approach from the bank.
  function ascentRoute(runner: (typeof scene.racers)[number]) {
    const shot = runner.rig && firesLine(runner.rig.name);
    return { shot, noKit: !hasAscentKit(runner), x: scene.terrain.mill + 298 };
  }
  function recoveryHint(seat: number) {
    const site = recoverySite(scene, seat, millRoutes[seat]);
    if (!site || (site.airborne && !site.summitJump)) return;
    const r = scene.racers[seat];
    const controls = seats[seat];
    if (controls.down) return "Release ↓";
    if (!site.stable) return "Landing";
    const release = releaseHint(controls);
    if (release) return release;
    if (site.airborne) {
      const tool = r.tools.get("brake") ?? r.tools.get("glide");
      if (tool) return "Jump with " + tool.word;
    }
    if (!site.item) {
      if (pendingBuilds.length) return "Checking word";
      function available(phrase: string) {
        if (rejected.has(phrase)) return false;
        const item = crossingPiece(phrase);
        return item && !scene.words.conflicts(creationWords(item, phrase)).length;
      }
      const ground = recoveryChoices(scene, seat).find(available);
      if (ground) return "Try " + ground;
      const air = (site.nextJump || site.summitJump) && jumpChoices(scene, seat).find(available);
      return air ? "For jumps · Try " + air : "Need another item use";
    }
    if (r.layer) return site.safeDrop ? "Tap ↓ · Mill roof" : "No safe drop here";
    if (!site.direction || r.momentum) return "Stop";
    return "Walk with " + site.item.word + (site.direction > 0 ? " →" : " ←");
  }
  // A spectator has no personal goal. Keep each instruction until all
  // remaining racers have satisfied it, even after the first finish.
  function spectatorGoal(devices: ReturnType<typeof scene.raceDevices>) {
    const pending: string[] = [];
    const racers = scene.racers;
    function progress(label: string, met: (r: (typeof racers)[number]) => boolean) {
      const done = racers.filter((r) => r.finished || met(r)).length;
      if (done < racers.length)
        pending.push(label + " (" + done + "/" + racers.length + " racers)");
    }
    if (scene.terrain.landscape)
      progress("Solve 3 obstacles with different builds", (r) => r.solved.size === 3);
    else progress("Use " + required + " different builds", (r) => r.assists.size >= required);
    if (scene.snackGoal)
      progress(collectionGoal(scene), (r) => scene.snackCount(r) >= scene.snackGoal);
    if (scene.requireSwitch) progress(switchTask(devices), (r) => r.switched);
    if (scene.parcel) progress("Touch the parcel", (r) => r.collected);
    return pending.length ? pending.join(" · ") + " · then flag" : "Reach the red flag";
  }
  // Read the same restored layout that determines finish eligibility. Never
  // trust a course-supplied label or count another runner's progress as ours.
  function onlineGoal(seat: number, devices: ReturnType<typeof scene.raceDevices>) {
    const racing = phase === "race";
    const runner = scene.racers[seat];
    const tasks: string[] = [];
    const own = scene.buildsBySeat[seat];
    const land = scene.terrain.landscape;
    const used = land ? runner.solved.size : runner.assists.size;
    const active = racing || phase === "ready";
    const player = active && !demo && !room?.watching;
    let keyStep: Prop | string | undefined;
    function keyTask(lock: Prop) {
      const source =
        scene.keySource(runner.body.translation(), lock, runner) ?? availableKey(seat, lock);
      if (!source) return "Need " + lockHint(lock);
      // A ring or a chest can supply both the treasure and the gate.
      if (source === keyStep) return "";
      keyStep = source;
      if (typeof source === "string") return "Build " + source;
      if (source.keyType) return source.rewards ? "Take key ring" : "Take " + source.name;
      const color = source.lockTint?.name ?? source.sampleColor;
      return (source.locked ? "Unlock " : "Open ") + (color ? color + " " : "") + source.word;
    }
    if (scene.snackGoal) {
      const count = racing ? scene.snackCount(runner) : 0;
      if (count < scene.snackGoal) {
        const progress = racing ? collectionProgress(count) : collectionGoal(scene);
        const lock =
          scene.snackCount() === scene.snackGoal &&
          scene.props.find(
            (item) =>
              item.lootContainer &&
              item.locked &&
              !runner.snacks.has(item) &&
              !scene.hasKey(runner, item),
          );
        tasks.push("◆ " + progress + (lock ? " · " + keyTask(lock) : ""));
      }
    }
    if (scene.requireSwitch && !(racing && runner.switched)) {
      const gate = devices.length === 1 && devices[0].locked ? devices[0] : undefined;
      if (!gate) tasks.push(switchTask(devices));
      else if (!scene.hasKey(runner, gate)) tasks.push(keyTask(gate) || "Use key at gate");
      else if (runner.target !== gate) tasks.push("Use key at gate");
      else {
        // A rival may have opened the entrance since we took the key.
        // Boarding its route moves the lock to the secondary button.
        const lock = actionLabel(gate, true);
        const primary = actionLabel(gate);
        if (runner.mode)
          tasks.push(touchScreen ? "Tap " + lock : lock + " gate (" + keyHint("grab") + ")");
        else if (primary !== lock) tasks.push(primary + " then " + lock);
        else tasks.push(lock + " gate");
      }
    }
    if (scene.parcel && !(racing && runner.collected)) tasks.push("Touch the parcel");
    const dx = scene.flag.x - runner.body.translation().x;
    const craft = runner.mode?.item;
    const summit = scene.terrain.ledges.at(-1)!;
    const position = runner.body.translation();
    const path = scene.terrain.path;
    if (active) crossingWords.dismissEmptyPrompt();
    const section =
      position.y > bank - 180 && path?.sections.find((s) => Math.abs(position.x - s.x) < 350);
    const height = Math.round(position.y + 24 - scene.terrain.base);
    const onRoof =
      !runner.layer &&
      scene.launchReady(runner, position) &&
      scene.terrain.shelves.some(
        (s) =>
          s.kind === "mill" &&
          s.y === runner.rested &&
          Math.abs(position.y + 24 - s.y) <= 2 &&
          position.x >= s.x &&
          position.x <= s.x + s.width,
      );
    const location = land
      ? ""
      : onRoof
        ? "Mill roof"
        : runner.layer
          ? scene.terrain.biome.layers[runner.layer].name
          : section
            ? { log: "Fallen tree", bluff: "Rock bluff", creek: "Creek" }[section.kind]
            : position.y < 0
              ? "Heights"
              : "Quay";
    let hint = (dx > 0 ? "→ " : "← ") + Math.round(Math.abs(dx));
    if (height > 3) hint += " · ↑ " + height;
    if (!land && craft?.flying && Math.abs(dx) <= 26 && height < ascent - 200) {
      if (runner.layer === summit.layer && tasks.length) hint = "";
      else
        hint = craft.body.translation().y + craft.h / 2 > summit.y + 1 ? "↑ Fly higher" : "↓ Land";
    } else if (
      runner.mode?.kind !== "Climb" &&
      craft?.waterRide &&
      (!craft.roadRide || craft.body.translation().y + craft.h / 2 > bank + 1)
    ) {
      if (craft.roadRide && (!craft.diving || craft.body.translation().y <= scene.terrain.water))
        hint = "Steer into the bank to climb out";
      else if (!craft.roadRide && scene.dockedBank(craft) !== undefined)
        hint = "Exit onto the bank";
      else if (craft.diving) {
        const depth = Math.max(0, Math.round(craft.body.translation().y - scene.terrain.water));
        hint = (depth ? "Depth " + depth : "Surfaced") + " · ↓ Dive · ↑ Surface";
      } else hint = "→ Steer across";
    } else if (!craft && position.x < scene.terrain.far && position.y > bank + 30)
      hint = "Jump left to the quay";
    else if (!craft && runner.grace && scene.terrain.jumpAhead(position.x, position.y + 24, 1))
      hint += " · ↑ Leap";
    else if (Math.abs(dx) <= 26 && height <= 3 && runner.grace) hint = "↑ Jump";
    const keys = Array.from(runner.usedPickups).flatMap(
      (item) => item.rewards?.filter((reward) => reward.keyType) ?? (item.keyType ? [item] : []),
    );
    if (keys.length) {
      const held = new Map<string, string>();
      for (const key of keys) {
        const name = key.keyType === "master" ? "master" : (key.sampleColor ?? "plain");
        const pigment = key.sampleColor && name !== "master" && name !== "rainbow";
        held.set(pigment ? (key.color ?? name) : name, name);
      }
      const names = Array.from(held.values()).slice(-3);
      hint += " · " + names.join("/") + (held.size === 1 ? " key" : " keys");
      if (held.size > 3) hint += " +" + (held.size - 3);
    }
    const controls = seats[seat];
    const typing = document.activeElement === crossingInput || runner.typing;
    const recovery = !land && racing && !typing && recoveryHint(seat);
    if (typing) {
      hint = "Finish typing";
    } else if (land) {
      hint = landscapeHint(scene, seat, controls, touchScreen ? "Use" : keyHint("action"));
    } else if (runner.tether || runner.rising) {
      const line = runner.tether;
      const source = line
        ? line.tool.creator === seat
          ? line.tool.word
          : "Shared rope"
        : runner.rising?.item.word;
      hint = "Ascending" + (source ? " · " + source : "");
    } else if (recovery) {
      hint = recovery;
    } else if (runner.cargo && (runner.layer || onRoof) && runner.assists.size < required) {
      hint = "Drop cargo";
    } else if (path && height > 5 && !runner.layer && !craft) {
      const { shot, noKit, x } = ascentRoute(runner);
      const target = anchor(scene.terrain, position, 0);
      const ready = scene.launchReady(runner, position);
      const aligned =
        ready &&
        target &&
        Math.abs(target.x - position.x) < 32 &&
        runner.rested - target.y - 24 <= ascent;
      const link = runner.cargo?.item.binding;
      const knot = link?.first.body.isFixed() && anchorPosition(link.first);
      const tooShort =
        knot && target && Math.hypot(position.x - knot.x, target.y + 24 - knot.y) > link!.length;
      const action =
        runner.cargo && (runner.cargo.item.attachmentPoint !== "Multiple" || tooShort)
          ? "Drop cargo to launch"
          : noKit
            ? "Choose a flight kit"
            : "Stop + " +
              (touchScreen ? "Use" : keyHint("action")) +
              (shot ? " to fire" : " to launch");
      const step = galleryStep(scene, seat);
      if (
        scene.canRecover(runner, position) &&
        (Math.abs(position.x - path.creek.right) < 110 ||
          Math.abs(position.x - scene.terrain.far) < 110)
      )
        hint = "↑ Bank";
      else if (
        !runner.cargo &&
        ready &&
        scene.ropeAt(position, runner) &&
        (noKit || shot || position.y >= bank - 140)
      )
        hint = "Rope · " + (touchScreen ? "Use" : keyHint("action"));
      else if (step) {
        const distance = Math.round(Math.abs(step.delta));
        hint =
          step.steer && step.jump && step.direction
            ? "Jump " + (step.direction > 0 ? "→" : "←") + " · Balcony"
            : step.direction
              ? (step.direction > 0 ? "→ " : "← ") + distance + " · Balcony"
              : step.jump
                ? releaseHint(controls) || "↑ Hop · Balcony"
                : "Landing";
      } else if (!hint.includes("↑ Leap") && position.x > scene.terrain.mill - 50) {
        if (runner.liftTicks) hint = "Lifting";
        else if (
          position.y < bank - 140 &&
          (!ready || Math.abs(position.y + 24 - runner.rested) > 2)
        )
          hint = "Landing";
        else if (noKit || aligned) hint = action;
        else {
          const delta = x - position.x;
          hint = (delta > 0 ? "→ " : "← ") + Math.round(Math.abs(delta)) + " · Mill";
        }
      } else if ((!noKit || runner.cargo?.item.attachmentPoint === "Multiple") && aligned)
        hint = noKit ? action : hint + " · " + action;
    }
    if (runner.impactTicks) hint += " · " + runner.impact;
    if (!land && (craft?.flying || runner.liftTicks || runner.powered)) {
      const left = Math.max(0, Math.floor(ascent - runner.rested + position.y + 24));
      hint += left < 100 ? " · Stand on a ledge to recharge" : " · Lift left " + left;
    }
    if (runner.liftTicks) hint += " · Lift " + Math.ceil(runner.liftTicks / 120) + "s";
    // Keep course objectives separate from the personal creation requirement.
    // In particular, collecting a snack cannot make the flag ready at 1/3.
    if (land) {
      if (used < required)
        tasks.unshift(
          !active
            ? "Different builds for " + land.challenges.map((c) => c.kind).join(" → ")
            : "Next " + land.challenges.find((c) => !runner.solved.has(c.kind))!.kind,
        );
    } else if (!active) tasks.unshift("Use " + required + " of your own builds");
    else if (used < required) {
      if (!own.length && position.x < scene.terrain.far) tasks.unshift("Build your crossing");
      else if (own.length === used)
        tasks.unshift("Build & use " + (required - used) + (used ? " more" : " items"));
      else if (own.length < required)
        tasks.unshift("Build " + (required - own.length) + " more · Use " + required);
      else
        tasks.unshift("Use " + (required - used) + (used ? " more of yours" : " of your builds"));
    }
    const label = tasks.length ? tasks.join(" · ") : "Reach the red flag";
    if (player) {
      const count =
        "P" +
        (seat + 1) +
        " · Made " +
        own.length +
        " · Used " +
        Math.min(used, required) +
        "/" +
        required;
      progress.hidden = false;
      if (progress.textContent !== count) progress.textContent = count;
      if (progress.dataset.ready !== String(!tasks.length))
        progress.dataset.ready = String(!tasks.length);
      if (!personalBuilds.hidden) {
        const items = own.map(
          (item) =>
            ((land ? runner.solutions : runner.assists).has(item.useKey) ? "✓ " : "○ ") + item.word,
        );
        const controls = touchScreen
          ? "Drag on " + touch.side + " · Tap Jump"
          : raceKeys() + " · " + keyHint("cargo") + "/" + keyHint("device") + " cycle";
        const detail =
          (shareItems ? "Shared objects" : "Creator only") +
          " · Each item class once · " +
          (items.length ? "✓ Used · ○ Unused — " + items.join(" · ") : controls);
        if (personalBuilds.textContent !== detail) personalBuilds.textContent = detail;
      }
    }
    if (racing && runner.finished) crossingForm.hidden = true;
    const text = !active
      ? "Each player · " + label + " · then flag"
      : !player
        ? spectatorGoal(devices)
        : seats[seat].finish !== null
          ? "You finished " + placing(seat)
          : [label, location, racing && hint].filter(Boolean).join(" · ");
    if (goalText.textContent !== text) goalText.textContent = text;
    showAction(seat, devices);
    if (active) {
      const finished = seats.filter((s) => s.finish !== null).length;
      if (player && scores.textContent !== finished + "/6") {
        scores.textContent = finished + "/6";
        scores.setAttribute("aria-label", "Racers · " + finished + " of 6 finished");
      }
      const heading = waitingForHost
        ? "Waiting for P" + ((room?.authority ?? 0) + 1) + " to resume"
        : player
          ? "Round " + (roundIndex + 1) + "/6"
          : "Round " + (roundIndex + 1) + "/6 · " + finished + "/6 finished";
      const label = covered.size ? heading + " · CPU ×" + covered.size : heading;
      if (title.textContent !== label) title.textContent = label;
    }
  }
  function showAction(seat: number, devices: ReturnType<typeof scene.raceDevices>) {
    const runner = scene.racers[seat];
    const target =
      phase === "race" &&
      seats[seat].finish === null &&
      runner.deviceOptions.length > 1 &&
      runner.target;
    switchName.hidden = demo || !!room?.watching || !target;
    if (target) {
      const name =
        (devices.includes(target)
          ? String.fromCharCode(65 + devices.indexOf(target))
          : raceAction(target, !!runner.mode, seat)) +
        " · " +
        (target.issuedFrom ? target.name : target.word) +
        " ↻";
      if (switchName.textContent !== name) switchName.textContent = name;
    }
  }
  function raceAction(item: Prop | undefined, aboard: boolean, seat: number) {
    const runner = scene.racers[seat];
    if (!item) return runner.tieGround ? (runner.cargo?.item.binding ? "Tie end" : "Tie here") : "";
    const source = scene.fastener(runner);
    if (source) return attachmentLabel(source, item);
    if (scene.busy(item) && (aboard || !modeFor(item) || item.liftRate)) return "Wait";
    return actionLabel(item, aboard);
  }
  function cpuStatus(i: number) {
    const runner = scene.racers[i];
    const current =
      runner.rising?.item ?? (runner.activeTool && runner.tools.get(runner.activeTool));
    const name = (item: Prop) => (shareItems || item.creator === undefined ? item.word : "gear");
    const speed = runner.body.linvel();
    const action = runner.typing
      ? "Typing…"
      : runner.tether
        ? runner.tether.hit
          ? "Climbing rope"
          : "Firing " + name(runner.tether.tool)
        : current
          ? "Using " + name(current)
          : runner.mode
            ? runner.mode.kind + " · " + name(runner.mode.item)
            : runner.cargo
              ? "Holding " + name(runner.cargo.item)
              : speed.y < -16
                ? "Jumping"
                : speed.y > 16
                  ? "Falling"
                  : Math.abs(speed.x) > 5
                    ? "Running"
                    : "";
    if (action) {
      // Do not announce the previous build again after the action ends.
      seats[i].builtUntil = 0;
      return action;
    }
    const last = scene.buildsBySeat[i].at(-1);
    if (last && ticks < seats[i].builtUntil) return "Built " + name(last);
    return phase === "ready" ? "Ready" : last ? "Racing" : "Preparing";
  }
  function hud() {
    if (phase === "result") return;
    const devices = scene.raceDevices(room?.watching ? viewedSeat() : room?.seat);
    snackRule.hidden =
      phase !== "build" || !scene.snackCount() || seats[roundIndex].control === "CPU";
    if (!snackRule.hidden) {
      const label = scene.snackGoal
        ? "Collect " + scene.snackGoal + " of " + scene.snackCount()
        : "Require " + collectionName(scene);
      if (snackRule.textContent !== label) snackRule.textContent = label;
    }
    switchRule.hidden = phase !== "build" || !devices.length || seats[roundIndex].control === "CPU";
    if (!switchRule.hidden) {
      const label = scene.requireSwitch ? "Switch required" : "Require switch";
      if (switchRule.textContent !== label) {
        switchRule.textContent = label;
      }
      if (switchRule.getAttribute("aria-pressed") !== String(scene.requireSwitch))
        switchRule.setAttribute("aria-pressed", String(scene.requireSwitch));
    }
    if (room && sandbox) {
      showAction(room.seat, devices);
      const message = waitingForHost
        ? "Waiting for P" + ((room?.authority ?? 0) + 1) + " to resume"
        : "";
      if (goalText.textContent !== message) goalText.textContent = message;
      goalBar.hidden = !message && switchName.hidden;
    } else if (room) onlineGoal(viewedSeat(), devices);
    else if (phase === "race") {
      const finished = seats.filter((s) => s.finish !== null).length;
      const objectives = [];
      if (scene.snackGoal && scene.racers.some((r) => scene.snackCount(r) < scene.snackGoal))
        objectives.push("Collect " + scene.snackGoal + " of " + scene.snackCount());
      if (scene.requireSwitch) {
        const count = scene.racers.filter((r) => r.switched).length;
        if (count < 6) objectives.push("Switch " + count + "/6");
      }
      if (scene.parcel) {
        const count = scene.racers.filter((r) => r.collected).length;
        if (count < 6) objectives.push("Parcel " + count + "/6");
      }
      const goal = objectives.length ? objectives.join(" + ") + " then flag" : "Reach the flag!";
      const text = finished ? finished + "/6 finished · " + goal : goal;
      if (title.textContent !== text) title.textContent = text;
    }
    if (touchScreen && !room?.watching) {
      const r = scene.racers[viewedSeat()];
      const active = phase === "race" && !r.finished;
      const action = active ? raceAction(r.target, !!r.mode, room?.seat ?? 0) : "";
      const cargo = r.cargo ? "Drop" : r.nearby ? "Grab" : "";
      touch.update(
        active && r.mode
          ? "Exit"
          : action ||
              (active && (hasAscentKit(r) || r.fuel.length || scene.ropeAt(r.body.translation(), r))
                ? "Use"
                : ""),
        r.mode ? action : active ? cargo : "",
        r.cargoOptions.length,
        r.deviceOptions.length,
        !!r.mode && (r.mode.kind === "Climb" || !r.mode.item.riderJumpSpeed),
      );
    }
    seats.forEach(({ card, control: binding, i }) => {
      if (card.hidden) return;
      const control = touchScreen && binding === "WASD" ? "Touch" : binding;
      const target = scene.racers[i].target;
      const key =
        control === "Touch"
          ? ""
          : control === "WASD"
            ? room
              ? keyHint("action")
              : "E"
            : control === "Arrows"
              ? "Enter"
              : control === "CPU"
                ? "CPU"
                : "X";
      const { cargo, nearby, cargoOptions, deviceOptions, mode } = scene.racers[i];
      const cycleHint = (count: number, letter: string, arrowKey: string, pad: string) =>
        count > 1 && control !== "CPU" && control !== "Touch"
          ? " (" + (control === "WASD" ? letter : control === "Arrows" ? arrowKey : pad) + " next)"
          : "";
      const grabKey =
        control === "WASD"
          ? room
            ? keyHint("grab")
            : "F"
          : control === "Arrows"
            ? "RShift"
            : control === "CPU"
              ? "CPU"
              : "LT";
      // Use the same order as the numbered items and lettered devices on
      // the course. Keep showing the number when a runner picks up the item.
      const item = cargo?.item ?? nearby;
      const loose = scene.carryables(i);
      const number = item && loose.length > 1 ? " " + (loose.indexOf(item) + 1) : "";
      const device =
        target && devices.includes(target) ? String.fromCharCode(65 + devices.indexOf(target)) : "";
      const grab =
        phase === "race" && !mode && (cargo || nearby)
          ? (control === "Touch" ? "" : grabKey) +
            (cargo ? " Drop" : " Grab") +
            number +
            (item && pickupWeight(item) === "hard" ? " · Heavy" : "") +
            cycleHint(cargoOptions.length, room ? keyHint("cargo") : "Q", ",", "LB")
          : "";
      const support = scene.racers[i].standing;
      const riding =
        phase === "race" &&
        (support?.flying || support?.waterRide || support?.roadRide) &&
        !support.fixed &&
        support.friction;
      const actionKey = mode && control !== "Touch" ? grabKey : key;
      const prompt =
        phase === "race" && (target || scene.racers[i].tieGround)
          ? actionKey +
            " " +
            raceAction(target, !!mode, i) +
            (target && scene.fastener(scene.racers[i]) ? " " + target.word : "") +
            (device ? " " + device : "") +
            cycleHint(deviceOptions.length, room ? keyHint("device") : "R", ".", "RB")
          : grab || mode
            ? ""
            : riding
              ? control + " · Riding"
              : control;
      const itemLabel =
        shareItems && item && scene.crossings[i].includes(item) ? item.word : "item" + number;
      const remote =
        binding === "Online" && phase === "race"
          ? [
              cargo ? "Holding " + itemLabel : nearby ? "Near " + itemLabel : "",
              mode?.item.climbPath === "cable"
                ? "Zip"
                : mode?.slideSpeed
                  ? "Sliding"
                  : mode?.item.liftRate
                    ? "Lift"
                    : (mode?.kind ?? (device && "Target " + device)),
              riding && "Riding",
            ]
              .filter(Boolean)
              .join(" / ")
          : "";
      const { finish } = seats[i];
      const state =
        finish !== null
          ? placing(i)
          : binding === "CPU" && (phase === "race" || phase === "ready")
            ? cpuStatus(i)
            : binding === "Online"
              ? remote || (phase === "race" && !sandbox ? "Racing" : "Online")
              : seats[i].offline
                ? "Reconnect · Start"
                : [grab, prompt, mode && key + " Exit"].filter(Boolean).join(" / ");
      const racer = scene.racers[i];
      const tasks: string[] = [];
      if (!sandbox && phase !== "build" && finish === null) {
        const collected = scene.snackGoal && scene.snackCount(racer);
        if (collected < scene.snackGoal) tasks.push("◆ " + collected + "/" + scene.snackGoal);
        if (scene.requireSwitch && !racer.switched) {
          const objective =
            devices.length && devices.every((p) => p.doorway)
              ? "Gate"
              : devices.length && devices.every((p) => p.courseControl === "plate")
                ? "Plate"
                : "Switch";
          tasks.push(objective);
        }
        if (scene.parcel && !racer.collected) tasks.push("Parcel");
        if (room) {
          const used = scene.terrain.landscape ? racer.solved.size : racer.assists.size;
          if (!tasks.length && used >= required) tasks.push("Flag");
          tasks.unshift("Used " + used + (used > required ? "" : "/" + required));
        } else if (!tasks.length && (scene.snackGoal || scene.requireSwitch || scene.parcel))
          tasks.push("Flag");
      }
      const sprint = phase === "race" && finish === null && scene.racers[i].sprint > 0;
      const rising = phase === "race" && finish === null && scene.racers[i].liftTicks;
      const glide = phase === "race" && finish === null && scene.racers[i].glide;
      const fuel = phase === "race" && finish === null ? scene.racers[i].fuel.length : 0;
      const summary = sandbox
        ? `P${i + 1} · ${scene.buildsBySeat[i].length} made`
        : `P${i + 1}` +
          (covered.has(i) ? " · CPU" : "") +
          (tasks.length ? "<span>" + tasks.join(" · ") + "</span>" : "");
      const equipment =
        (fuel ? "Jet ×" + fuel + " · " : "") +
        (sprint ? "⚡ " : "") +
        (rising ? "Rising · " : glide ? (glide.open ? "Gliding · " : "Packed · ") : "");
      if (!scores.hidden && room?.seat === i) {
        const action =
          finish !== null ? "" : (equipment + (state === control ? "" : state)).replace(/ · $/, "");
        actionPrompt.hidden = !action;
        if (actionPrompt.textContent !== action) actionPrompt.textContent = action;
      }
      const label = `${summary}<small>${equipment}${state}</small>`;
      if (card.innerHTML !== label) card.innerHTML = label;
    });
    if (sandbox) return;
    const label =
      phase === "race" && room && !studio
        ? timer.label(ticks, scene.dt)
        : phase === "ready"
          ? "Ready " + Math.ceil(remaining)
          : phase === "build" && room
            ? "Studio"
            : remaining === Infinity
              ? "Untimed"
              : remaining > 0
                ? Math.ceil(remaining) + "s"
                : "";
    if (clock.textContent !== label) {
      clock.textContent = label;
      if (phase === "race" && remaining > 0 && remaining <= 3) sound("alarm");
    }
  }
  const copy = get<HTMLButtonElement>("#copyCourse");
  const manual = get<HTMLInputElement>("#manualCourse");
  const inspectTerrain = get<HTMLButtonElement>("#inspectTerrain");
  const terrainInspector = get<HTMLDialogElement>("#terrainInspector");
  attachDiagnostics(terrainInspector, () => {
    const connection = room?.connection() ?? "Local";
    const mode = sandbox
      ? "Sandbox"
      : studio
        ? "Studio"
        : demo
          ? "Demo"
          : room?.watching
            ? "Watch"
            : connection === "Local"
              ? "Solo race"
              : "Race";
    return { mode, connection, terrain: (display ?? scene).terrain };
  });
  const nextMapSeed = get("#nextMapSeed");
  let nextMap: ReturnType<typeof planNextMap> | undefined;
  function showNextSeed() {
    nextMapSeed.hidden = !nextMap;
    if (nextMap) nextMapSeed.textContent = "Next seed " + nextMap.preview();
  }
  const seedEditor = mapSeedControls(get("#terrainSeedControls"), showNextSeed);
  const copyMapSeed = get<HTMLButtonElement>("#copyMapSeed");
  const seedForCopying = get<HTMLInputElement>("#seedForCopying");
  const copyTerrain = get<HTMLButtonElement>("#copyTerrain");
  const reportForCopying = get<HTMLTextAreaElement>("#terrainReport");
  const fields = [
    "#terrainMapSeed",
    "#terrainId",
    "#terrainRiver",
    "#terrainCreek",
    "#terrainOffset",
  ].map((id) => get(id));
  let inspectorRevision = 0;
  const leaveRace = get<HTMLButtonElement>("#leaveRace");
  leaveRace.onclick = () => room?.leave();
  inspectTerrain.onclick = () => {
    leaveRace.hidden = !room?.live || studio || sandbox;
    const terrain = (display ?? scene).terrain;
    const report = terrainReport(terrain);
    inspectorRevision++;
    get("#demoSeedActions").hidden = !demo;
    const agreement = room?.invitation;
    const summary = get("#networkRules");
    summary.hidden = !agreement;
    if (agreement) {
      const policy = sandbox
        ? "Untimed Sandbox"
        : agreement.policy === "Locked"
          ? "Seed " + mapSeed + " locked for this match"
          : "New seed each round";
      summary.textContent = (shareItems ? "All players" : "Creator only") + " · " + policy;
    }
    get("#roundSeedRule").hidden = !!agreement || !room || !room.isAuthority || studio || sandbox;
    seedEditor.show(terrain.seed, !agreement && !sandbox && (!room || room.isAuthority));
    copyMapSeed.textContent = "Copy map seed";
    copyTerrain.textContent = "Copy terrain report";
    copyMapSeed.hidden = copyTerrain.hidden = sandbox;
    seedForCopying.hidden = reportForCopying.hidden = true;
    seedForCopying.value = String(terrain.seed);
    reportForCopying.value = sandbox
      ? ""
      : report.map(([label, value]) => `${label} · ${value}`).join("\n");
    report.forEach(([label, value], index) => {
      const field = fields[index];
      const term = field.closest("dd")?.previousElementSibling;
      if (term) term.textContent = label;
      field.textContent = value;
    });
    terrainInspector.showModal();
  };
  function bindCopy(button: HTMLButtonElement, field: HTMLInputElement | HTMLTextAreaElement) {
    const label = button.textContent;
    let attempt = 0;
    button.onclick = async () => {
      if (button.hidden || !field.value || !terrainInspector.open) return;
      button.textContent = label;
      const view = inspectorRevision;
      const request = ++attempt;
      const current = () =>
        terrainInspector.open && view === inspectorRevision && request === attempt;
      field.hidden = true;
      try {
        await navigator.clipboard.writeText(field.value);
        if (current()) button.textContent = "Copied";
      } catch {
        if (!current()) return;
        field.hidden = false;
        field.focus();
        field.select();
      }
    };
  }
  bindCopy(copyMapSeed, seedForCopying);
  bindCopy(copyTerrain, reportForCopying);
  let cpuBriefing = "";

  // Store each opening layout with the results awarded on that course.
  let opening = "";
  let studioOpening = "";
  const rounds: RoundRecord[] = [];
  const resume = get<HTMLButtonElement>("#resumeMatch");
  // Preserve explicit editor, word preview and course links.
  const studio = params.has("studio");
  const online =
    studio ||
    params.has("online") ||
    (!location.hash.startsWith("#race=") && !params.has("party") && !wordPreview);
  const saveSceneButton = document.createElement("button");
  saveSceneButton.textContent = "Save scene";
  saveSceneButton.hidden = true;
  const studioLibrary = get<HTMLDialogElement>("#studioLibrary");
  const studioSlots = get("#studioSlots");
  const savedScenes = studioLibrary.querySelector("ul")!;
  const openStudio = document.createElement("button");
  openStudio.textContent = "Saved scenes";
  openStudio.hidden = !studio;
  const pinDraft = document.createElement("button");
  pinDraft.textContent = "Pin word";
  pinDraft.hidden = true;
  const pinned = document.createElement("select");
  pinned.setAttribute("aria-label", "Pinned words");
  pinned.hidden = true;
  const rewindScene = document.createElement("button");
  rewindScene.textContent = "Rewind scene";
  rewindScene.hidden = true;
  const routeSupplies = document.createElement("select");
  routeSupplies.setAttribute("aria-label", "Atlas supplies");
  routeSupplies.hidden = true;
  copy.before(saveSceneButton, rewindScene, openStudio, routeSupplies, pinDraft, pinned);
  function listSavedScenes() {
    savedScenes.replaceChildren();
    const slots = sceneSlots();
    studioSlots.textContent = slots.filter(Boolean).length + " of " + slots.length + " slots used";
    slots.forEach((entry, index) => {
      if (!entry) return;
      const row = document.createElement("li");
      const title = entry.title || "Studio slot " + (index + 1);
      const open = document.createElement("a");
      open.href = "?studio" + entry.course;
      open.textContent = "Open " + title;
      open.onclick = (event) => {
        if (
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey &&
          open.href === location.href
        ) {
          event.preventDefault();
          location.reload();
        }
      };
      const clear = document.createElement("button");
      clear.textContent = "Clear";
      clear.setAttribute("aria-label", "Clear " + title);
      clear.onclick = () => {
        clearScene(index);
        listSavedScenes();
      };
      row.append(open, clear);
      savedScenes.append(row);
    });
  }
  openStudio.onclick = () => {
    listSavedScenes();
    studioLibrary.showModal();
  };
  saveSceneButton.onclick = () => {
    if (!saveSceneButton.hidden)
      status.textContent = saveScene(new URL(raceLink(display ?? scene)).hash);
  };
  rewindScene.onclick = () => {
    if (rewindScene.hidden) return;
    const url = new URL(location.href);
    url.hash = new URL(opening || studioOpening).hash;
    history.replaceState(null, "", url);
    location.reload();
  };
  function updatePins() {
    const words = pinnedWords();
    pinned.replaceChildren(
      new Option("Pinned words", ""),
      ...words.map((word) => new Option(word)),
    );
    pinned.hidden = !studio || phase !== "build" || !words.length;
    pinDraft.textContent = words.includes(input.value.trim()) ? "Unpin word" : "Pin word";
  }
  input.addEventListener("input", () => {
    if (studio)
      pinDraft.textContent = pinnedWords().includes(input.value.trim()) ? "Unpin word" : "Pin word";
  });
  pinDraft.onclick = () => {
    if (pinDraft.hidden) return;
    const phrase = input.value.trim();
    if (!coursePiece(phrase)) {
      status.textContent = "Type a valid course word to pin it.";
      return;
    }
    if (pinnedWords().includes(phrase)) unpinWord(phrase);
    else pinWord(phrase);
    updatePins();
  };
  pinned.onchange = () => {
    if (!pinned.value) return;
    input.value = pinned.value;
    input.dispatchEvent(new Event("input"));
    input.focus();
    pinned.selectedIndex = 0;
  };
  routeSupplies.onchange = () => {
    if (routeSupplies.hidden || !routeSupplies.value) return;
    input.value = routeSupplies.value;
    input.dispatchEvent(new Event("input"));
    input.focus();
    routeSupplies.selectedIndex = 0;
  };
  const saved = online ? undefined : readMatch();
  const addFeatureLink = () => {
    if (!productFeatureUrl) return;
    const link = document.createElement("a");
    link.href = productFeatureUrl;
    link.textContent = gameProduct + " features";
    get(".modes").append(link);
  };
  if (saved) {
    resume.textContent = "Resume after round " + saved.rounds.length;
    resume.hidden = false;
  }
  resume.onclick = () => {
    if (!saved || resume.hidden || phase !== "build") return;
    resume.hidden = true;
    cancelAim();
    deselect();
    closeEditor();
    parcelMode(false);
    pos = undefined;
    input.hidden =
      roster.hidden =
      parcel.hidden =
      undo.hidden =
      snackRule.hidden =
      switchRule.hidden =
        true;
    rounds.push(...saved.rounds);
    rematches = saved.rematches;
    roomSeed = saved.roomSeed ?? 0;
    roundIndex = rounds.length - 1;
    dual = saved.controls[1] === "Arrows";
    padFirst = saved.controls[0] !== "WASD";
    seats.forEach((seat, i) => {
      seat.control = saved.controls[i];
      seat.pad = seat.control.startsWith("Pad ") ? Number(seat.control.slice(4)) - 1 : -1;
    });
    reconnect();
    resultsScreen();
  };
  const review = get("#review"),
    courseName = get("#courseName");
  const prior = get<HTMLButtonElement>("#prior"),
    later = get<HTMLButtonElement>("#later");
  const remix = get<HTMLButtonElement>("#remix");
  let viewed = 0;
  let display: ReturnType<typeof river> | undefined;
  const dispatch = get("#dispatch");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function showCourse(index: number) {
    viewed = (index + rounds.length) % rounds.length;
    const round = rounds[viewed];
    const finished = round.finishes.filter((t) => t !== null).length;
    clock.textContent = finished + "/6 finished";
    const first = Math.min(...round.finishes.map((t) => t ?? Infinity));
    const front = names.map((_, i) => "P" + (i + 1)).filter((_, i) => round.finishes[i] === first);
    const headline = !finished
      ? "No finishes"
      : front.length === 6
        ? "Six-way tie at the flag"
        : front.length > 1
          ? front.join(", ") + " tie for first"
          : front[0] + " finishes first";
    dispatch.textContent = `Round ${viewed + 1} · ${headline}`;
    dispatch.hidden = false;
    seats.forEach(({ card }, i) => {
      const outcome = placing(i, round.finishes) || "Missed " + round.missed[i];
      card.innerHTML = `P${i + 1}<small>${outcome}</small>`;
    });
    manual.hidden = true;
    copy.textContent = "Copy course";
    review.hidden = false;
    prior.hidden = later.hidden = rounds.length === 1;
    display?.dispose();
    const hash = new URL(round.url).hash;
    display = courseRiver(replayProfile(hash) ?? viewed, replayGeneration(hash));
    display.lineUp();
    if (!openRace(display, hash)) {
      display.dispose();
      display = undefined;
      courseName.textContent = "Course unavailable";
      remix.hidden = copy.hidden = true;
      return;
    }
    view.fit(display);
    courseName.textContent =
      "Course " +
      (viewed + 1) +
      " of " +
      rounds.length +
      (display.requireSwitch ? " + switch" : "") +
      (display.parcel ? " + parcel" : "") +
      (display.snackGoal ? " · " + collectionGoal(display) : "");
    copy.hidden = false;
    const next = (roundIndex + 1) % 6;
    remix.hidden = !!room || seats[next].control === "CPU";
    remix.textContent = next ? "P" + (next + 1) + " remix" : "Remix in rematch";
  }
  prior.onclick = () => showCourse(viewed - 1);
  later.onclick = () => showCourse(viewed + 1);
  copy.onclick = async () => {
    const world = display ?? scene;
    const url = raceLink(world);
    try {
      await navigator.clipboard.writeText(url);
      if (world !== (display ?? scene) || copy.hidden) return;
      copy.textContent = "Copied!";
      window.setTimeout(() => (copy.textContent = "Copy course"), 1500);
    } catch {
      if (world !== (display ?? scene) || copy.hidden) return;
      manual.value = url;
      manual.hidden = false;
      manual.select();
    }
  };
  manual.onblur = () => (manual.hidden = true);
  const copyMatch = document.createElement("button");
  copyMatch.textContent = "Copy match";
  copyMatch.hidden = true;
  copy.before(copyMatch);
  const matchText = document.createElement("textarea");
  matchText.hidden = true;
  matchText.readOnly = true;
  matchText.setAttribute("aria-label", "Match results for manual copying");
  matchText.onblur = () => (matchText.hidden = true);
  copyMatch.after(matchText);
  copyMatch.onclick = async () => {
    if (!room?.settled || phase !== "result" || rounds.length !== 6) return;
    const match = rematches;
    // Only include public finish times. A course may contain private choices.
    const lines = [
      gameProduct + " " + productRevision.slice(0, 7) + " · Online · Finish times",
      "",
      "| Round | P1 | P2 | P3 | P4 | P5 | P6 |",
      "| --- | --- | --- | --- | --- | --- | --- |",
      ...rounds.map((round, index) => {
        const cells = round.finishes.map((tick, i) =>
          tick === null ? "Missed " + round.missed[i] : (tick * scene.dt).toFixed(3) + "s",
        );
        return "| " + (index + 1) + " | " + cells.join(" | ") + " |";
      }),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      if (match !== rematches) return;
      copyMatch.textContent = "Match copied";
      window.setTimeout(() => (copyMatch.textContent = "Copy match"), 1800);
    } catch {
      if (match !== rematches) return;
      matchText.value = lines;
      matchText.hidden = false;
      matchText.focus();
      matchText.select();
    }
  };
  let demo = false,
    shareItems = true,
    buildSeconds = buildingSeconds,
    raceSeconds = defaultRaceSeconds;
  const room = online
    ? raceRoom(
        receive,
        (humans, settings) => {
          const code = room!.sandboxCode;
          sandbox = !!code;
          shareItems = settings.shareItems;
          buildSeconds = 0;
          raceSeconds = Infinity;
          roomSeed = room!.seed;
          mapSeed = settings.mapSeed;
          if (!room!.isAuthority && !sandbox && !room!.watching) rememberRaceMap(mapSeed);
          demo = humans.length === 0;
          if (demo)
            get(".modes").insertAdjacentHTML("beforeend", '<a href="?online">Exit demo</a>');
          get("h1").textContent = studio
            ? gameProduct + " · Studio"
            : demo
              ? gameProduct + " · Demo"
              : room!.watching
                ? gameProduct + " · Watch"
                : gameProduct + " · P" + (room!.seat + 1);
          routeSupplies.replaceChildren(
            new Option("Atlas supplies", ""),
            ...(room!.route?.supplies ?? [])
              .filter((phrase) => coursePiece(phrase))
              .map((phrase) => new Option(phrase)),
          );
          if (code) startSandbox(code);
          else {
            seats.forEach((s) => {
              s.control = !humans.includes(s.i) ? "CPU" : s.i === room!.seat ? "WASD" : "Online";
              s.card.classList.toggle("mine", !demo && s.i === room!.seat);
            });
            build();
          }
          last = performance.now();
          requestAnimationFrame(frame);
        },
        changeSeat,
        {
          title: gameProduct,
          crew,
          home: location.pathname,
          routes: options.routes,
          eventFrame: () => ({
            round: turn(),
            phase,
            tick: ticks,
            seed: mapSeed,
            bounds: { ...courseBounds, ceiling, riverbed: scene.terrain.riverbed },
          }),
          onController: changeController,
          seatSummary: (id) => {
            const built = scene.buildsBySeat[id];
            const labels = built.slice(-5).map((piece) => piece.word);
            const gear = labels.length ? labels.join(", ") : "No builds yet";
            const state =
              phase === "result"
                ? placing(id) || "Missed the flag"
                : scene.racers[id].finished
                  ? "Finished"
                  : cpuStatus(id);
            const action =
              phase === "result"
                ? "Resume to play the next race."
                : "Resume to take control. The race continues while you decide.";
            return state + " · " + built.length + " made · " + gear + ". " + action;
          },
          onSettled: resultAgreement,
          onTransfer() {
            // Preserve the simulation and accepted words. No old key sample,
            // tap or unsent build gets replayed against the new authority.
            if (!room) return;
            keyboard.clear();
            pressed.clear();
            taps.clear();
            touch.clear();
            queued.clear();
            for (let i = 0; i < seats.length; i++) clearSeatInputs(i);
            offsets[room.authority] = 0;
            sent = -1;
            probe = lag = 0;
            waitingForHost = false;
            last = lastHostStep = performance.now();
            displayedTick = ticks;
            raceStart = last - ticks * scene.dt * 1000;
            for (let left = pendingBuilds.length; left > 0; left--) buildReply(false, "unsent");
            if (phase === "result") resultsScreen();
            else {
              const notice = document.createElement("span");
              notice.id = "authorityNotice";
              notice.textContent = "P" + (room.authority + 1) + " now hosts · CPU controls P1";
              status.replaceChildren(notice);
              expireNotice(5);
            }
          },
          stoppedRace(): HTMLElement {
            const settled = rounds.length - Number(phase === "result" && !room?.settled);
            const layout =
              opening && replayProfile(new URL(opening).hash) !== undefined ? opening : "";
            return recapPanel(
              recap(
                layout,
                rounds.map((round) => round.finishes),
                settled,
              ),
            );
          },
          releaseInputs,
        },
      )
    : undefined;
  const viewedSeat = () => (room?.watching ? roundIndex : (room?.seat ?? 0));
  const portrait = landscapePrompt(
    () => {
      view.clear();
      touch.clear();
      keyboard.clear();
      pressed.clear();
      taps.clear();
    },
    ".play-surface, #raceRoom",
    "#raceRoom button:not(#homeSettings), #go, canvas",
    // The upright race keyboard can dock beside the course on rotation.
    portraitTest ? !room || studio : !room || touchScreen,
    portraitTest,
  );
  // Each online player uses their own keyboard or touch controls.
  const switchControl = () =>
    room ? (touchScreen ? "Switch" : keyHint("action")) : "E, Enter or gamepad X";
  const grabControl = () => (room ? keyHint("grab") : "F, right Shift or gamepad LT");
  if (room) {
    const refreshCommands = () => {
      const device = keyHint("device");
      switchName.title = "Next action (" + device + ") · Previous action (Shift+Page Down)";
    };
    refreshCommands();
    document.addEventListener("controlSettingsApplied", () => {
      releaseInputs();
      refreshCommands();
    });
  }
  // Keep action targets outside the bit field so IDs cannot alias after 63.
  type Controls = [buttons: number, device: number, cargo: number];
  const neutral: Controls = [0, 0, 0];
  const masks = Array<Controls>(6).fill(neutral);
  // Six-player races use 120 ticks per second. Refresh held inputs every
  // eighth of a second, and stop after half a second without a fresh sample.
  const refreshTicks = 15;
  const covered = new Set<number>();
  // Keep the host's view of each seat for every tick still accepting input.
  // Bind E and F to the objects shown on that frame. In a mode E is
  // Exit and F is the nearby action.
  const targets = Array.from({ length: staleTicks }, () => Array<Controls>(6).fill(neutral));
  let openingPieces: Prop[] = [];

  // Shared IDs use host acceptance order, even if a body later disappears.
  function targetBuilds(seat: number) {
    return shareItems ? scene.sharedBuilds : scene.buildsBySeat[seat];
  }
  function pieceId(seat: number, item?: Prop) {
    if (!item) return 0;
    const shared = openingPieces.indexOf(item.issuedFrom ?? item);
    if (shared >= 0) return shared + 1;
    const own = targetBuilds(seat).indexOf(item);
    return own < 0 ? 0 : openingPieces.length + own + 1;
  }
  function actionPiece(seat: number, id: number) {
    if (id > openingPieces.length) return targetBuilds(seat)[id - openingPieces.length - 1];
    return openingPieces[id - 1];
  }
  let lastHostStep = 0,
    waitingForHost = false,
    displayedTick = 0,
    sentAt = 0;
  const queued = new Map<number, Map<number, Controls>>();
  const lastSample = Array<number>(6).fill(-1);
  // Estimate each browser's monotonic clock offset from the shortest
  // countdown round trip. The guest echoes immediately (RFC 5905, §8).
  let probe = 0;
  const bestTrip = Array<number>(6);
  const offsets = Array<number>(6);
  let raceStart = 0;
  const lastQueued = Array<number>(6);
  function schedule(seat: number, mask: number, sample: unknown, viewed: unknown, stamp: unknown) {
    if (
      typeof sample !== "number" ||
      !Number.isInteger(sample) ||
      sample < 0 ||
      sample > ticks ||
      typeof viewed !== "number" ||
      !Number.isInteger(viewed) ||
      viewed < 0 ||
      viewed > sample ||
      (mask !== 0 && ticks - viewed >= staleTicks) ||
      sample < lastSample[seat]
    )
      return false;
    lastSample[seat] = sample;
    // One render can span several physics steps. Place the event on the
    // host's fixed-step timeline, even if this frame hasn't advanced yet.
    let shared = sample;
    if (
      phase === "race" &&
      typeof stamp === "number" &&
      Number.isFinite(stamp) &&
      Number.isFinite(offsets[seat])
    ) {
      // A packet can arrive before the first frame after a suspension.
      const when = Math.min(performance.now(), last + 100, stamp + offsets[seat]);
      shared = Math.max(0, Math.floor((when - raceStart) / (scene.dt * 1000)));
    }
    // Host and guests share the lead used by the first-rise advice.
    // Late input takes the next open step, never rewinds an awarded finish.
    const at = Math.max(ticks, lastQueued[seat], shared + inputDelay);
    lastQueued[seat] = at;
    let changes = queued.get(at);
    if (!changes) {
      changes = new Map();
      queued.set(at, changes);
    }
    // A delayed press and release can arrive in one batch. Keep a one-step
    // pulse for jump, drop or interaction and restore the latest held state.
    const prior = changes.get(seat) ?? neutral;
    const pulse =
      phase === "race"
        ? prior[0] & ~masks[seat][0] & ~mask & (0xfc | previousDevice | jumpButton)
        : 0;
    const seen = targets[viewed % staleTicks][seat];
    const held: Controls = [mask, mask & 16 ? seen[1] : 0, mask & 32 ? seen[2] : 0];
    changes.set(seat, [
      mask | pulse,
      pulse & 16 ? prior[1] : held[1],
      pulse & 32 ? prior[2] : held[2],
    ]);
    if (pulse || queued.get(at + 1)?.has(seat)) {
      const next = queued.get(at + 1) ?? new Map<number, Controls>();
      next.set(seat, held);
      queued.set(at + 1, next);
    }
    return true;
  }
  let sent = -1;
  const turn = () => rematches * 6 + roundIndex;

  function startSandbox(code: string) {
    get("main").classList.add("sandbox");
    canvas.setAttribute("aria-label", "Shared sandbox playfield");
    clock.hidden = true;
    title.innerHTML =
      'Sandbox <span>code</span> <b id="sandboxCode"></b> <span id="sandboxCount"></span>';
    get("#sandboxCode").textContent = code;
    const exit = document.createElement("button");
    exit.id = "exitSandbox";
    exit.textContent = "Exit sandbox";
    exit.onclick = () => room!.leave();
    title.after(exit);
    get("nav").hidden = input.hidden = true;
    get("#crossing label span").textContent = "Create item";
    crossingInput.maxLength = input.maxLength;
    crossingInput.setAttribute("aria-label", "Create item");
    crossingInput.placeholder = "red crate, dog, bell…";
    get("#crossingWords").setAttribute("aria-label", "Items");
    sandboxPlacement();
    scene.dispose();
    scene = courseRiver(mapSeed);
    scene.lineUp();
    scene.startRace();
    view.startRace(scene);
    phase = "race";
    remaining = raceSeconds = Infinity;
    lastQueued.fill(0);
    offsets.fill(NaN);
    lastHostStep = raceStart = performance.now();
    // Every peer starts with only P1. Older seat assignments are part of
    // the timeline and must run before the new player takes over a slot.
    for (const seat of seats) setSandboxSeat(seat.i, seat.i === 0);
    if (room!.seat) {
      catchingUp = sandboxCatchUp();
      status.textContent = "Joining sandbox…";
    } else {
      historyLog = sandboxHistory();
      enableSandbox();
    }
  }
  function enableSandbox() {
    crossingForm.hidden = false;
    touch.show(portraitTest || touchScreen);
    status.textContent =
      touchScreen || portraitTest
        ? "Type an item. Tap the world to place it or Build to create nearby."
        : "Type an item. Click to place or press Enter to build nearby. · " + raceKeys();
  }
  function setSandboxSeat(i: number, active: boolean) {
    const seat = seats[i];
    scene.setSandboxSeat(i, active);
    seat.control = !active ? "" : i === room!.seat ? "WASD" : "Online";
    seat.card.hidden = !active;
    seat.card.classList.toggle("mine", i === room!.seat);
    seat.nextCargo =
      seat.nextDevice =
      seat.fly =
      seat.use =
      seat.take =
      seat.up =
      seat.down =
      seat.jumpButton =
        false;
    clearSeatInputs(i);
    get("#sandboxCount").textContent = seats.filter((s) => s.control).length + "/6";
  }
  function changeController(i: number, cpu: boolean) {
    clearSeatInputs(i);
    const seat = seats[i];
    seat.control = cpu ? "CPU" : i === room!.seat ? "WASD" : "Online";
    if (cpu) covered.add(i);
    else covered.delete(i);
    seat.nextCargo =
      seat.nextDevice =
      seat.fly =
      seat.use =
      seat.take =
      seat.up =
      seat.down =
      seat.jumpButton =
        false;
    drafts[i] = undefined;
    if (phase === "result") resultAgreement();
  }
  function clearSeatInputs(i: number) {
    masks[i] = neutral;
    lastQueued[i] = ticks;
    lastSample[i] = -1;
    offsets[i] = NaN;
    bestTrip[i] = Infinity;
    for (const changes of queued.values()) changes.delete(i);
    for (const row of targets) row[i] = neutral;
  }
  function broadcast(packet: unknown[]) {
    historyLog?.record(packet);
    room!.send(packet);
  }
  function changeSeat(i: number, active: boolean) {
    if (active) historyLog!.sendTo((packet) => room!.sendTo(i, packet));
    setSandboxSeat(i, active);
    broadcast(["presence", turn(), i, active]);
  }

  // Rebuild draft claims from surviving pieces so moves, Undo and Remove
  // stay editable. At race start keep the same claims for all six seats.
  function claimLayout(layout: readonly Idea[], claims = levelWords()) {
    for (const requested of makerWords(layout)) {
      if (!claims.claim(roundIndex, requested)) return wordConflict(claims, requested);
    }
    return "";
  }
  function loadLayout(hash: string, previewOnly = false) {
    const fresh = courseRiver(mapSeed, replayGeneration(hash));
    fresh.lineUp();
    if (!openRace(fresh, hash) || (studio && claimLayout(fresh.props, fresh.words))) {
      fresh.dispose();
      return false;
    }
    // Generated objectives spend no player words. A historical
    // opening keeps its own ground and goals, never an old coordinate
    // transplanted into a newly generated cliff.
    if (
      fresh.terrain.generation !== currentCourseGeneration &&
      fresh.terrain.generation !== scene.terrain.generation &&
      !(turn() === 0 && (hash === location.hash || (room && !room.isAuthority && roundIndex === 0)))
    ) {
      fresh.dispose();
      return false;
    }
    if (previewOnly) {
      fresh.dispose();
      return true;
    }
    scene.dispose();
    scene = fresh;
    if (input.hidden) view.fit(scene);
    return true;
  }
  function courseRejected() {
    input.hidden = false;
    get("nav").hidden = false;
    status.textContent = "This layout cannot be shared. Undo your last edit and race again.";
  }
  function startSharedCourse(hash: string) {
    if (!room) return;
    if (!loadLayout(hash)) {
      if (studio) courseRejected();
      else room.fail("Unable to open this course. Refresh and rejoin.");
      return;
    }
    if (room.isAuthority) room.send(["start", turn(), hash]);
    masks.fill(neutral);
    openingPieces = scene.props.slice();
    targets[0].fill(neutral);
    queued.clear();
    lastSample.fill(-1);
    lastQueued.fill(0);
    changedAt = undefined;
    probe = 0;
    bestTrip.fill(Infinity);
    offsets.fill(NaN);
    offsets[room?.authority ?? 0] = 0;
    displayedTick = 0;
    sent = -1;
    start();
  }
  function submitCourse() {
    if (!room) return start();
    if (studio && room.isAuthority && phase === "build")
      startSharedCourse(new URL(raceLink(scene)).hash);
  }
  const crossingForm = get<HTMLFormElement>("#crossing");
  const crossingInput = get<HTMLInputElement>("#crossing input");
  const resolveItem = (phrase: string) => (sandbox ? sandboxPiece(phrase) : crossingPiece(phrase));
  let draftId = 0;
  const pendingBuilds: { phrase: string; draft?: number }[] = [];
  if (portraitTest) itemKeyboard(get("main"), input, crossingInput, crossingForm);
  crossingInput.onfocus = () => {
    draftId++;
    if (!portraitTest) releaseInputs();
    crossingWords.show();
  };
  const crossingWords = courseWordMenu(
    crossingInput,
    get("#crossingWords"),
    status,
    () => undefined,
    resolveItem,
    conflictMessage,
  );
  let composingCrossing = false;
  crossingInput.addEventListener("compositionstart", () => {
    composingCrossing = true;
  });
  crossingInput.addEventListener("compositionend", () => {
    composingCrossing = false;
  });
  crossingInput.onkeydown = (event) => {
    if (event.key === "Enter" && event.repeat) event.preventDefault();
    if (event.isComposing) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (!crossingWords.open) crossingWords.show();
      if (crossingWords.cycle(event.key === "ArrowUp" ? -1 : 1)) event.preventDefault();
    }
  };
  // Keep the highlighted option through a pointer press. Enter and the
  // portrait keyboard submit the same form without moving focus.
  const buildButton = get<HTMLButtonElement>("#crossing [type=submit]");
  buildButton.onpointerdown = (event) => event.preventDefault();
  crossingForm.onsubmit = (event) => {
    event.preventDefault();
    // Some IMEs submit the form just before delivering compositionend.
    if (composingCrossing) return;
    crossingWords.choose();
    requestCrossing(crossingInput.value.trim());
  };
  for (const button of crossingForm.querySelectorAll<HTMLButtonElement>("[data-piece]"))
    button.onclick = () => requestCrossing(button.dataset.piece!);

  get<HTMLButtonElement>("#rig").onclick = () => {
    if (!room) return;
    if (sandbox) return requestCrossing("grappling gun");
    const options = scene.terrain.landscape
      ? [...preference(scene.terrain.seed, "face"), ...suitPlans(scene, "cliff"), "grappling gun"]
      : ["grappling gun", ...preference(scene.terrain.seed, "height")];
    const available = options.find(
      (name) => !scene.words.conflicts(creationWords(crossingPiece(name)!, name)).length,
    );
    if (available) requestCrossing(available);
    else showConflict("All flight kits have been claimed");
  };
  const tieHint = "Grab and tie here. Grab the free end from the pile, carry it up and tie again.";
  function buildHint(built: Idea) {
    if (built.handling === "carry" && built.attachmentPoint === "Multiple") return tieHint;
    if (built.handling === "carry" && built.attachmentPoint === "Single")
      return "Grab, then Activate near a solid object to attach.";
    if (scene.terrain.landscape && built.flame)
      return "Fire spreads between trees and buildings · Spray to put it out";
    if (scene.terrain.landscape && built.spray)
      return "Spray burning trees or buildings to save them";
    if (scene.terrain.landscape) {
      const control = touchScreen ? "Use" : keyHint("action");
      if (
        built.climbingChalk ||
        (built.fieldTool && gripTools.has(built.fieldTool)) ||
        (rigs.includes(built.name) && !firesLine(built.name))
      )
        return "No wall climbing · Choose a flight kit";
      if (built.fieldTool && highTools.has(built.fieldTool))
        return flightTools.has(built.fieldTool)
          ? "Hold " + control + " to fly · Release to coast"
          : "Press " + control + " on the ground to launch";
      if (firesLine(built.name)) return "Face a cliff · Stop and press " + control + " to fire";
    }
    if (built.climbingChalk || (built.fieldTool && gripTools.has(built.fieldTool)))
      return "Choose a flight kit to clear cliffs";
    if (built.fieldTool) {
      const usage = highTools.has(built.fieldTool)
        ? sandbox
          ? "Stop first"
          : "Stop first · One use"
        : built.fieldTool === "waterjet"
          ? "One use"
          : "Passive";
      return (
        (suits.get(built.fieldTool)?.hint ?? hints[built.fieldTool as keyof typeof hints]) +
        " · " +
        usage
      );
    }
    if (firesLine(built.name))
      return (
        "Stop + Use to fire" + (sandbox ? " · Shared rope" : " · One shot · One ride per racer")
      );
    if (rigs.includes(built.name)) return "Choose a flight kit to clear cliffs";

    if (built.hasMagnet)
      return built.switchedOff
        ? "Start nearby to pull metal"
        : "Pulls your loose metal · Stop to release";
    if (built.hasWind) {
      if (built.switchedOff) return "Move close and tap Start for wind";
      if (built.airflow) return "Blows " + built.outlet + " · Carries you and your loose builds";
    }
    if (built.climbPath === "cable" && !built.broken)
      return "Zip · Left to reverse · Down to brake · Exit to drop";
    if (built.slideRate && built.climbPath)
      return "Slide · Move right uphill · Release to slide down · Exit to step off";
    if (built.liftRate && built.trigger)
      return (
        (built.freight ? "Grab cargo first · " : "") +
        "Ride lift · " +
        (built.switchedOff ? "Start to move" : "Switch at a stop") +
        " · Exit to step off"
      );
    if (built.freight) return "Grab cargo before boarding · Exit to carry it off";
    if (built.liftRate) return "Ride lift · Reverse at either end · Exit to step off";
    if (isEscalator(built))
      return "Climb to board · " + (built.switchedOff ? "Start to move" : "Exit to step off");
    if (built.hasBelt) {
      if (!built.friction) return "Slippery belt · No grip";
      if (built.switchedOff) return "Move close and tap Start to run your belt";
      return (built.conveyor < 0 ? "Carries left" : "Carries right") + " · Stop or restart nearby";
    }
    if (built.fixed && (built.bouncy || built.launchSpeed)) return "Land on top to bounce";
    if (built.pickupOnly) {
      if (built.keyRing && built.rewards) return "Take the ring to use all its keys";
      if (built.keyType) return "Take the key, then use it at a matching gate, chest or safe";
      if (built.thrust) return actionLabel(built) + ", then Use on solid ground";
      if (built.balloonLift) return "Down releases lift · Watch for beams overhead";
      if (built.fallSpeed) return actionLabel(built) + ", then jump to glide. Down dives";
      return actionLabel(built) + (sandbox ? "" : " for speed");
    }
    if (built.art === "hearth") return "Light or put out your fire";
    if (manualSprayer(built))
      return shareItems ? "Spray a nearby fire" : "Spray when your own burning build is in reach";
    const mode = modeFor(built);
    if (mode === "Climb")
      return built.climbPath === "steps" && built.w - 20 >= built.h
        ? "Walk left or right on the steps"
        : "No wall climbing · Choose a flight kit";
    if (mode === "Drive" && built.respondsToFire && built.spray)
      return shareItems
        ? "Drive near a fire to put it out"
        : "Drive near your own burning builds to put them out";
    if (mode && built.roadRide && built.iceGrip)
      return (
        mode +
        " to steer on ice" +
        (built.riderJumpSpeed ? " · Up jumps" : "") +
        " · Exit to get off"
      );
    if (mode && built.roadRide && (built.round || mode === "Ride"))
      return mode + " to roll" + (built.riderJumpSpeed ? " · Up jumps" : "") + " · Exit to get off";
    if (mode && built.waterRide && built.roadRide)
      return "Drive on land and water · Keep steering to climb ashore";
    if (mode && built.waterRide && built.diving) return "Drive · Down dives · Up surfaces";
    if (mode && built.flying) return mode + " · Fly through gaps · Land before losing lift";
    if (mode)
      return (built.waterRide ? "At the quay · " : "") + mode + " to steer, Exit to get off";
    if (built.jumpSpeed && !built.fixed) return "Jumps on landing · Land on top to ride";
    if (built.handling === "carry" && built.placeOnWater)
      return "Floats on water. Move close to grab it.";
    if (pickupWeight(built) === "hard") return `Heavy · Carry at ${hardCarrySpeed * 100}% speed`;
    if (built.handling === "carry") return "Grab nearby · Drop to release";
    if (built.round && !built.fixed && !built.waterRide)
      return built.metal ? "Rolls on contact · Magnets pull it" : "Push it to roll";
    return "Up jumps back, Down drops forward";
  }
  function conflictMessage(idea: Idea, phrase?: string, claims = scene.words) {
    if (sandbox) {
      const request = sandboxRequest(idea);
      if (!request) return "";
      if (request.claims.repeated)
        return "Two items share a class. Keep one or choose a different item.";
      return wordConflict(claims, request.claims);
    }
    return wordConflict(claims, creationWords(idea, phrase));
  }
  function wordConflict(claims: ReturnType<typeof levelWords>, requested: Map<string, string>) {
    return claims
      .conflicts(requested)
      .map(({ seat, word, noun }) => {
        const label = word[0].toUpperCase() + word.slice(1);
        if (seat === null) return label + " can only be used once in this request.";
        const who = room && !sandbox ? "P" + (seat + 1) + " · " + names[seat] : names[seat];
        return who + (noun ? " has already created the " : " has already used ") + label + ".";
      })
      .join(" ");
  }
  // Remote boarding and switch notices can arrive in the same frame.
  // Give the player time to read every conflict or edit the draft.
  let blockedUntil = 0;
  function showConflict(message: string) {
    blockedUntil = performance.now() + 5000;
    status.textContent = message;
  }
  crossingInput.addEventListener("input", () => {
    blockedUntil = 0;
    if (
      sandbox &&
      crossingInput.value.trim() &&
      !crossingWords.open &&
      resolveItem(crossingInput.value)
    )
      status.textContent = "Choose a spot in the world or use Build to create nearby.";
  });
  function requestCrossing(phrase: string, at?: Point) {
    if (!room || crossingForm.hidden) return;
    if (room.watching || room.replaying || catchingUp) {
      showConflict("Wait for the course to catch up, then try again.");
      return;
    }
    blockedUntil = 0;
    const idea = resolveItem(phrase);
    // A known adjective may also make this combination unsuitable for
    // racing. Report its owner before the general placement error.
    let blocked = "";
    try {
      blocked = conflictMessage(idea ?? describeWord(phrase, undefined, true), phrase);
    } catch {
      // The word menu explains unknown words and offers corrections.
    }
    if (blocked) {
      rejected.add(phrase.trim().toLowerCase());
      showConflict(blocked);
      return;
    }
    if (!idea) {
      crossingWords.explain(true);
      return;
    }
    // Replies arrive in order. A refocused field belongs to the next draft,
    // even when the player chooses the same word again.
    const draft = crossingInput.value.trim() === phrase ? draftId : undefined;
    const last = pendingBuilds.at(-1);
    if (!sandbox && last?.phrase === phrase && last.draft === draft) return;
    crossingInput.blur();
    pendingBuilds.push({ phrase, draft });
    if (portraitTest && draft === draftId) crossingInput.value = "";
    const packet: unknown[] = ["buildCrossing", turn(), phrase];
    if (at) packet.push([at.x, at.y]);
    if (room.isAuthority) receive(room.seat, packet);
    else if (!room.send(packet)) buildReply(false, "unsent");
  }
  function buildReply(accepted: boolean, reason?: unknown) {
    // A CPU host has seat zero too. Only a live local submission owns
    // the field, error feedback and receipt. Replay has no pending draft.
    if (!room || demo || room.watching || room.replaying || catchingUp) return false;
    // A local failure happened before transmission. Earlier drafts still
    // have their own replies in flight on the ordered channel.
    const request = reason === "unsent" ? pendingBuilds.pop() : pendingBuilds.shift();
    if (!request) return false;
    if (!accepted && !reason) rejected.add(request.phrase.trim().toLowerCase());
    if (request.draft !== undefined) {
      if (request.draft !== draftId) return false;
      crossingInput.value = accepted ? "" : request.phrase;
    }
    if (!accepted) {
      if (reason) {
        showConflict(
          reason === "stale"
            ? "The course advanced. Try your word again."
            : reason === "invalid"
              ? "Check the word and placement, then try again."
              : "Build not received. Check the connection and try again.",
        );
        return false;
      }
      // Ordered delivery has already replayed the winner of a simultaneous request.
      const idea = resolveItem(request.phrase);
      const blocked = idea && conflictMessage(idea, request.phrase);
      if (blocked) showConflict(blocked);
      else if (idea && scene.blocksLastRoute(room.seat, idea, request.phrase))
        showConflict(
          "That would block the last route to the flag or a later round. Try another tool.",
        );
      else if (!sandbox && idea?.fixed && !idea.pickupOnly && idea.art !== "gust")
        showConflict(
          request.phrase +
            " · " +
            (idea.climbPath
              ? "Stand on solid ground with space for the climb."
              : "Find a clear patch of ground or a ledge to support this item."),
        );
      else showConflict("No room for " + request.phrase + ". Move or try a smaller item.");
    }
    return true;
  }

  let lastHeartbeat = 0;
  function updateControls() {
    if (!room || room.watching || room.replaying || demo || catchingUp) return;
    // A background tab keeps its focused draft. Drop the public typing
    // indicator on blur and resume it only when the player returns.
    const typing =
      document.activeElement === crossingInput && document.hasFocus() && !document.hidden;
    const mask = keys[0].reduce(
      (n, code, i) => n | (touch.held(code) || taps.has(code) ? 1 << i : 0),
      keyboard.sample() |
        (typing ? typingBit : 0) |
        (taps.has("PreviousDevice") ? previousDevice : 0) |
        (Math.abs(touch.x) << 21) |
        (Math.abs(touch.y) << 25) |
        (touch.held("TouchJump") || taps.has("TouchJump") ? jumpButton : 0),
    );
    taps.clear();
    const stamp = changedAt ?? performance.now();
    changedAt = undefined;
    // Use the displayed frame for targeting even when replay has advanced.
    const now = performance.now();
    const heartbeat =
      !room.isAuthority && !sandbox && phase === "race" && now - lastHeartbeat >= heartbeatMs;
    if (!heartbeat && sent === mask && (!mask || ticks - sentAt < refreshTicks)) return;
    lastHeartbeat = now;
    sentAt = ticks;
    sent = mask;
    if (room.isAuthority) schedule(room.seat, mask, ticks, displayedTick, stamp);
    else if (!room.send(["keys", turn(), mask, ticks, displayedTick, stamp])) sent = -1;
  }
  // The host sequences the same inputs for every deterministic physics step.
  // Only the host advances the race clock. Clients replay ordered frame batches.
  function receive(from: number, packet: unknown[]): boolean | void {
    if (!room?.live) return;
    if (catchingUp) catchingUp.enqueue(packet);
    else return applyPacket(from, packet);
  }
  function applyPacket(from: number, packet: unknown[]): boolean | void {
    if (!room?.live) return;
    const [kind, round, value, ...values] = packet;
    if (round !== turn()) return;
    const host = room.isAuthority;
    if (!sandbox && !host && kind === "controller" && typeof value === "number") {
      // The checkpoint has already validated the admitted seat and generation.
      changeController(value, values[0] === 0);
      return true;
    }
    if (
      sandbox &&
      !host &&
      kind === "presence" &&
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1 &&
      value < seats.length &&
      typeof values[0] === "boolean"
    ) {
      setSandboxSeat(value, values[0]);
      return;
    }
    // Only the host assigns the owner. Ordered delivery puts each construction
    // between the same two step packets on all six devices.
    if (!host && kind === "rejectCrossing" && value === room.seat) {
      buildReply(false, values[0]);
      return;
    }
    if (kind === "buildCrossing" && (phase === "ready" || phase === "race")) {
      const seat = host ? from : values[0];
      const point = values[host ? 0 : 1];
      const at =
        sandbox &&
        Array.isArray(point) &&
        point.length === 2 &&
        point.every(Number.isFinite) &&
        point[0] >= courseBounds.left &&
        point[0] <= courseBounds.right &&
        point[1] >= ceiling &&
        point[1] <= scene.terrain.riverbed
          ? { x: point[0], y: point[1] }
          : undefined;
      if (
        typeof seat !== "number" ||
        !Number.isInteger(seat) ||
        seat < 0 ||
        seat >= 6 ||
        typeof value !== "string" ||
        value.length > crossingInput.maxLength ||
        !scene.buildCrossing(seat, value, shareItems, at)
      ) {
        if (sandbox && !host) room.fail("Could not sync sandbox items. Rejoin with the same code.");
        else if (seat === room.seat) buildReply(false);
        else if (host) room.sendTo(from, ["rejectCrossing", turn(), from]);
        return false;
      }
      // One continuous notice per accepted build, never a fallback between tool uses.
      seats[seat].builtUntil = ticks + Math.ceil(1 / scene.dt);
      if (host) {
        const accepted: unknown[] = ["buildCrossing", turn(), value, seat];
        if (at) accepted.push([at.x, at.y]);
        broadcast(accepted);
      }
      if (seat === room.seat && !demo && !catchingUp) {
        const pieces = scene.buildsBySeat[seat];

        if (!buildReply(true)) return true;
        const built = pieces[pieces.length - 1];
        const layer = scene.objectLayer(built);
        const receipt = sandbox
          ? pieces.length + " created · All players"
          : shareItems
            ? "Shared"
            : "Yours only";
        status.textContent =
          value +
          " · " +
          scene.terrain.biome.layers[layer].name +
          " · " +
          receipt +
          " · " +
          buildHint(built);
        if (!sandbox) expireNotice(5);
      }
      return true;
    }
    if (phase === "ready" && typeof value === "number" && Number.isFinite(value)) {
      if (!host && kind === "sync") {
        room.send(["echo", turn(), value, performance.now(), performance.timeOrigin]);
        return;
      }
      if (host && kind === "echo" && from !== room.authority && probe && value === probe) {
        const trip = performance.now() - probe;
        const remote = values[0];
        if (typeof remote === "number" && Number.isFinite(remote) && trip < bestTrip[from]) {
          bestTrip[from] = trip;
          // Prefer aligned device clocks only when the echo falls inside
          // the measured trip. Halving an asymmetric trip otherwise gives
          // one seat a head start. Fall back to the midpoint for clock skew.
          const origin = values[1];
          const delta = typeof origin === "number" ? origin - performance.timeOrigin : NaN;
          const echo = remote + delta;
          offsets[from] = echo >= probe && echo <= probe + trip ? delta : probe + trip / 2 - remote;
        }
        return;
      }
    }
    if (
      kind === "keys" &&
      host &&
      from !== room.authority &&
      validMask(value) &&
      (phase === "ready" || phase === "race")
    ) {
      return schedule(from, value, values[0], values[1], values[2]);
    } else if (!host && kind === "start" && phase === "build" && typeof value === "string") {
      // Guests reconstruct the seeded course. A participant cannot insert
      // a build phase or supply a replacement layout.
      const generated = cpuCourse(scene.terrain).hash;
      if (value !== generated) return room.fail("Course does not match the shared seed.");
      startSharedCourse(generated);
      return room.live;
    } else if (!host && kind === "go" && phase === "ready") {
      launchRace();
      return true;
    } else if (
      !host &&
      kind === "step" &&
      phase === "race" &&
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 16 &&
      values.length === 6 &&
      values.every(
        (n, seat): n is Controls =>
          Array.isArray(n) &&
          n.length === 3 &&
          validMask(n[0]) &&
          n
            .slice(1)
            .every(
              (id) =>
                Number.isSafeInteger(id) &&
                id >= 0 &&
                id <= openingPieces.length + targetBuilds(seat).length,
            ),
      )
    ) {
      lastHostStep = performance.now();
      waitingForHost = false;
      const through = ticks + value;
      for (let i = 0; i < value && timeLeft() > 0; i++) tick(values);
      remaining = timeLeft();
      return ticks === through;
    } else if (!host && !sandbox && kind === "finish" && phase === "race") {
      // Ordered steps already captured each first valid finish. A result
      // packet cannot grant a finish that the creations and contacts did not.
      if (
        (remaining > 0 && !scene.racers.every((r) => r.finished)) ||
        !Array.isArray(value) ||
        value.length !== seats.length ||
        !seats.every((seat, i) => value[i] === seat.finish)
      ) {
        room.fail("Race results disagree with the course. Refresh to rejoin your seat.");
        return;
      }
      finish();
      return true;
    } else if (!host && kind === "next" && phase === "result") {
      if (!acceptsNext(room.invitation, mapSeed, value, from, room.authority))
        return room.fail("Invalid map seed. Refresh and rejoin.");
      advance(value);
      if (turn() !== round + 1 || mapSeed !== value) return false;
      if (!room.watching) rememberRaceMap(value);
      return true;
    }
  }
  function timeLeft() {
    if (!room || sandbox || studio) return raceSeconds - ticks * scene.dt;
    return timer.remaining(ticks) * scene.dt;
  }
  function launchRace() {
    lastHostStep = performance.now();
    waitingForHost = false;
    phase = "race";
    // Re-sample held controls if the final Ready packet arrived after Go.
    if (room && !room.isAuthority) sent = -1;
    if (room && status.textContent === briefing) status.textContent = "";
    remaining = raceSeconds;
    timer = roundClock();
    title.textContent = "Race!";
    scene.startRace();
    if (room && !room.replaying && !catchingUp) sound.startRace();
    for (const prop of scene.props) playInstrument(prop);
  }

  function build(reuse?: string) {
    nextMap = undefined;
    nextMapSeed.hidden = true;
    replaceOnFocus = true;
    dispatch.hidden = true;
    copyMatch.hidden = matchText.hidden = true;
    review.hidden = remix.hidden = true;
    display?.dispose();
    display = undefined;
    if (!roundIndex) {
      rounds.length = 0;
      inventory = room && !studio && !sandbox ? { remaining: 5 } : undefined;
    }
    cpuBriefing = "";
    terrainInspector.close();
    copy.hidden =
      manual.hidden =
      saveSceneButton.hidden =
      rewindScene.hidden =
      routeSupplies.hidden =
      pinDraft.hidden =
      pinned.hidden =
        true;
    scene.dispose();
    scene = courseRiver(mapSeed);
    scene.lineUp();
    edits.length = 0;
    placementQueue = [];
    parcelMode(false);
    seats.forEach((s) => {
      s.finish = null;
    });
    closeEditor();
    view.clear();
    view.reset(scene);
    phase = "build";
    remaining = 0;
    pos = undefined;
    if (!roundIndex && !room) assign();
    title.textContent = `Round ${roundIndex + 1}/6 · P${roundIndex + 1} builds`;
    go.textContent = "Start race";
    roster.hidden = !!room || roundIndex !== 0;
    go.hidden = false;
    get("nav").hidden = false;
    const source = reuse
      ? new URL(reuse).hash
      : turn() === 0 && location.hash.startsWith("#race=")
        ? location.hash
        : "";
    if (room && !studio) {
      goalBar.hidden = false;
      get("nav").hidden = true;
      go.hidden = input.hidden = true;
      title.textContent = "Round " + (roundIndex + 1) + "/6";
      if (room.isAuthority) {
        // Only a standalone Demo can explicitly replay a historic layout.
        // A shared race always uses the selected seed and generated goals.
        const replay = demo && source && loadLayout(source, true);
        startSharedCourse(replay ? source : cpuCourse(scene.terrain).hash);
        if (demo && source && !replay)
          status.textContent =
            "Saved layout does not fit. The original link is unchanged. Showing a generated course.";
      } else status.textContent = "Waiting for the shared start";
      return;
    }
    second.textContent = dual ? "Remove arrows" : "Add arrows";
    parcel.hidden = input.hidden = undo.hidden = false;
    copy.hidden = false;
    saveSceneButton.hidden = rewindScene.hidden = pinDraft.hidden = !studio;
    if (studio) {
      studioOpening = raceLink(scene);
      updatePins();
    }
    routeSupplies.hidden = routeSupplies.options.length < 2;
    if (source) {
      const replay = !room ? replayProfile(source) : undefined;
      const generation = replayGeneration(source);
      if (
        replay !== undefined &&
        (replay !== scene.terrain.seed || generation !== scene.terrain.generation)
      ) {
        scene.dispose();
        scene = courseRiver(replay, generation);
        scene.lineUp();
      }
      if (room ? loadLayout(source) : openRace(scene, source)) {
        if (studio) studioOpening = raceLink(scene);
        view.fit(scene);
        for (const p of scene.props) edits.push(() => scene.remove(p));
        if (scene.snackGoal) edits.push(() => (scene.snackGoal = 0));
        if (scene.requireSwitch) edits.push(() => (scene.requireSwitch = false));
        if (scene.parcel) edits.push(() => scene.setParcel());
        parcelMode(false);
        status.textContent = scene.snackGoal
          ? snackBriefing()
          : reuse
            ? "Remixing P" +
              (viewed + 1) +
              "'s course. Edit or undo before racing." +
              (scene.requireSwitch ? " Switch required." : "") +
              (scene.parcel ? " Collect the parcel." : "")
            : scene.requireSwitch
              ? "Shared course. Each runner must " +
                switchTask().toLowerCase() +
                (scene.parcel ? " and collect the parcel" : "") +
                " before the flag."
              : scene.parcel
                ? "Shared course. Touch the parcel before the flag. Join or edit before racing."
                : "Shared course. Join now, edit the course or race to the flag.";
        hud();
        return;
      }
      scene.dispose();
      scene = courseRiver(mapSeed);
      scene.lineUp();
    }
    if (seats[roundIndex].control === "CPU") {
      const course = cpuCourse(scene.terrain);
      parcel.hidden = input.hidden = undo.hidden = true;
      if (openRace(scene, course.hash)) {
        title.textContent = `Round ${roundIndex + 1}/6 · P${roundIndex + 1} ready`;
        cpuBriefing = course.briefing;
        status.textContent = cpuBriefing;
        hud();
        return;
      }
      scene.dispose();
      scene = courseRiver(mapSeed);
      scene.lineUp();
      status.textContent = "Build across the river to the red flag.";
    } else if (source)
      status.textContent =
        "This layout does not fit the current course. The original link is unchanged. Opening an empty course.";
    else
      status.textContent = touchScreen
        ? "Tap to place. Tap the map to travel. Pinch to zoom."
        : "Click to place. Click the map to travel. Drag to pan or move a piece. Scroll to zoom.";
    if (room && !source)
      status.textContent =
        "Explore the map · Use a different creation at each obstacle · " +
        (buildSeconds ? buildSeconds + "s on edit" : "Start when ready");
    hud();
  }
  second.onclick = () => {
    dual = !dual;
    second.textContent = dual ? "Remove arrows" : "Add arrows";
    assign();
  };
  removePiece.onclick = () => {
    if (!selected || phase !== "build" || input.hidden || drag) return;
    const item = selected;
    const parcelAttached = scene.parcelCarrier === item;
    const required = scene.requireSwitch;
    const goal = scene.snackGoal;
    const restore = scene.removeRacePiece(item);
    if (!restore) {
      status.textContent = "The flag needs open space. Keep the landing clear.";
      return;
    }
    edits.push(restore);
    deselect();
    closeEditor();
    pos = undefined;
    parcelMode(false);
    scene.refreshRaceWind();
    remaining ||= buildSeconds;
    status.textContent =
      "Removed " +
      item.name +
      "." +
      (parcelAttached ? " Parcel stays here." : "") +
      (required && !scene.requireSwitch ? " Switch requirement cleared." : "") +
      (goal !== scene.snackGoal ? " Updated collection goal " + scene.snackGoal + "." : "") +
      " Undo to restore.";
  };
  undo.onclick = () => {
    if (selected) {
      deselect();
      status.textContent = "Kept the original piece.";
      return;
    }
    if (aiming) {
      parcelMode(false);
      status.textContent = "Parcel placement canceled.";
      return;
    }
    const last = edits.pop();
    if (last) {
      if (piece()?.climbingChalk || scene.props.some((p) => p.climbingChalk)) pos = undefined;
      last();
      parcelMode(false);
      status.textContent =
        placementQueue.length && placementQueue[0].name === input.value
          ? placementHint()
          : scene.snackGoal
            ? snackBriefing()
            : scene.requireSwitch
              ? switchTask() + " before finishing."
              : scene.parcel
                ? "Touch the parcel, then reach the flag."
                : "Reach the red flag.";
      scene.refreshRaceWind();
      remaining ||= buildSeconds;
    }
  };
  input.onfocus = () => {
    if (aiming) parcelMode(false);
    if (writing) closeEditor();
    if (!portraitTest || replaceOnFocus) input.select();
    replaceOnFocus = false;
    words.show();
  };
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Escape" && words.open) {
      e.preventDefault();
      e.stopPropagation();
      words.clear();
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!words.open) words.show();
      if (words.cycle(e.key === "ArrowUp" ? -1 : 1)) e.preventDefault();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      words.choose();
      if (!piece()) {
        words.explain(true);
        return;
      }
      input.blur();
      if (selected) {
        place(selected.body.translation());
        return;
      }
      status.textContent = touchScreen
        ? "Hold to aim, release to place " + input.value + "."
        : "Click the course to place " + input.value + ".";
    }
  };
  const locate = (event: PointerEvent) => view.world(view.screen(event));
  // Both the canvas and the thumbstick capture pointers. Only a stationary
  // tap with a draft places it. Panning, steering and pinching never build.
  function sandboxPlacement() {
    const field = get(".field");
    let tap: { id: number; x: number; y: number; at: Point; phrase: string } | undefined;
    field.addEventListener("pointerdown", (event) => {
      tap = undefined;
      if (!event.isPrimary || event.button !== 0 || crossingForm.hidden) return;
      if (
        event.target !== canvas &&
        !(event.target instanceof Element && event.target.closest(".touch-move"))
      )
        return;
      const phrase = crossingInput.value.trim();
      if (!phrase) return;
      const at = locate(event);
      at.x = Math.max(courseBounds.left, Math.min(courseBounds.right, at.x));
      at.y = Math.max(ceiling, Math.min(scene.terrain.riverbed, at.y));
      tap = { id: event.pointerId, x: event.clientX, y: event.clientY, at, phrase };
    });
    field.addEventListener("pointermove", (event) => {
      if (
        tap?.id === event.pointerId &&
        Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 5
      )
        tap = undefined;
    });
    field.addEventListener("pointercancel", () => {
      tap = undefined;
    });
    field.addEventListener("pointerup", (event) => {
      if (tap?.id === event.pointerId && tap.phrase === crossingInput.value.trim())
        requestCrossing(tap.phrase, tap.at);
      tap = undefined;
    });
  }
  let inspectPoint: Point | undefined;
  function inspectAt(event: PointerEvent) {
    if (event.isPrimary) inspectPoint = locate(event);
  }
  function destination(at: Point) {
    return drag ? { x: at.x + drag.offset.x, y: at.y + drag.offset.y } : at;
  }
  canvas.onpointermove = (e) => {
    inspectAt(e);
    if (view.drag(e)) return;
    if (input.hidden || !e.isPrimary || (drag && drag.id !== e.pointerId)) return;
    if (e.pointerType === "touch" && touchAim !== e.pointerId) return;
    aim.hidden = true;
    pos = destination(locate(e));
  };
  const hudEdge = () =>
    (!placement.hidden
      ? placement
      : goalBar.hidden
        ? dispatch.hidden
          ? get("section")
          : dispatch
        : goalBar
    ).getBoundingClientRect().bottom;
  canvas.onpointerdown = (e) => {
    inspectAt(e);
    if (!input.hidden && e.isPrimary && e.button === 0 && view.navigate(e, hudEdge())) return;
    if (view.down(e, !!input.hidden || !scene.carrierAt(locate(e)))) return;
    if (input.hidden || !e.isPrimary || e.button !== 0 || drag) return;
    placementPointer = e.pointerId;
    const at = locate(e);
    if (e.pointerType === "touch") {
      touchAim = e.pointerId;
      aim.hidden = true;
      pos = destination(at);
    }
    const item = !aiming && !selected ? scene.carrierAt(at) : undefined;
    if (!item) return;
    selectPiece(item);
    const center = item.body.translation();
    drag = { id: e.pointerId, start: at, offset: { x: center.x - at.x, y: center.y - at.y } };
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e: PointerEvent) => {
    view.up(e);
    if (placementPointer === e.pointerId) placementPointer = undefined;
    if (e.pointerId === touchAim) cancelAim();
    if (drag?.id === e.pointerId) deselect();
  };
  canvas.onpointerup = (e) => {
    if (view.up(e)) return;
    if (input.hidden || !e.isPrimary || e.button !== 0) return;
    // A canceled drag must not place the previous draft on release.
    if (placementPointer !== e.pointerId) return;
    placementPointer = undefined;
    const at = locate(e);
    if (e.pointerType === "touch") {
      if (touchAim !== e.pointerId) return;
      const bounds = canvas.getBoundingClientRect();
      if (
        e.clientX < bounds.left ||
        e.clientX > bounds.right ||
        e.clientY < bounds.top ||
        e.clientY > bounds.bottom
      ) {
        cancelAim();
        return;
      }
      touchAim = undefined;
      lens();
    }
    if (drag) {
      if (e.pointerId !== drag.id) return;
      const moved = Math.hypot(at.x - drag.start.x, at.y - drag.start.y) >= 9;
      const to = destination(at);
      drag = undefined;
      if (moved) place(to);
      return;
    }
    place(destination(at));
  };
  canvas.onpointerleave = () => {
    inspectPoint = undefined;
    // A touch release also fires pointerleave. Keep the refused position
    // until a new edit or cancellation replaces it.
    if (placementAdvice()?.denied) return;
    pos = undefined;
  };
  function freeParcelAllowed(at: Point) {
    return (
      at.x >= courseBounds.left + 20 &&
      at.x <= courseBounds.right - 20 &&
      at.y >= ceiling + 28 &&
      at.y <= 296 &&
      parcelClear(scene, at)
    );
  }
  function aimAllowed(at: Point) {
    if (aiming) {
      const carrier = scene.carrierAt(at);
      return carrier ? canCarryParcel(carrier) : freeParcelAllowed(at);
    }
    return !!fits(at);
  }
  function fits(at: Point) {
    const idea = piece();
    return idea && !boundaryHint(at, idea) && scene.fits(idea, at, selected) ? idea : undefined;
  }
  function placementAdvice() {
    if (scene.terrain.landscape || phase !== "build" || input.hidden || aiming || sandbox) return;
    const idea = piece();
    if (!idea?.climbingChalk && !scene.props.some((p) => p.climbingChalk)) return;
    if (!idea && selected) return chalkPlacement(scene, undefined, true, true);
    if (!pos || !idea) return chalkPlacement(scene, undefined, idea?.climbingChalk);
    if (!selected && !idea.climbingChalk && pos.x < scene.terrain.mill)
      return chalkPlacement(scene);
    const denied =
      !fits(pos) ||
      !!claimLayout(editedLayout(idea)) ||
      (!!selected && scene.parcelCarrier === selected && !canCarryParcel(idea));
    return chalkPlacement(scene, { idea, at: pos, selected }, idea.climbingChalk, denied);
  }
  function editedLayout(idea: Idea) {
    const layout: Idea[] = scene.props.map((other) =>
      other === selected ? (other.name === idea.name ? other : idea) : other,
    );
    if (!selected) layout.push(idea);
    return layout;
  }
  function place(at: Point) {
    if (room?.replaying) return;
    pos = at;
    if (aiming) {
      const carrier = scene.carrierAt(pos);
      if (carrier && !canCarryParcel(carrier)) {
        status.textContent =
          "These copies move separately. Place the parcel nearby or on a fixed route.";
        return;
      }
      if (!carrier && !freeParcelAllowed(pos)) {
        status.textContent = "Keep the parcel above ground and inside the course.";
        return;
      }
      scene.setParcel(pos, carrier);
      edits.push(() => scene.setParcel());
      remaining ||= buildSeconds;
      parcelMode(false);
      status.textContent =
        (carrier?.perRacer
          ? "Parcel attached to the shared " + carrier.word + ". "
          : carrier
            ? "Parcel attached to " + carrier.name + ". "
            : "") + "Each player must touch the parcel before finishing. Splashes keep credit.";
      return;
    }
    const fit = fits(pos);
    const group =
      !selected && placementQueue[0]?.name === input.value && placementQueue[0].placementGroup;
    const idea = fit && group ? { ...fit, placementGroup: group } : fit;
    if (!idea) {
      const surface = piece();
      if (!surface) {
        words.explain(seats[roundIndex].pad < 0);
        return;
      }
      status.textContent =
        boundaryHint(at, surface) ??
        (surface.climbPath === "cable"
          ? "Place both zip line posts over solid ground with room for riders."
          : !surface.round &&
              at.y + surface.h / 2 > bank &&
              (at.x - surface.w / 2 < scene.terrain.near ||
                at.x + surface.w / 2 > scene.terrain.far)
            ? "Move the piece higher so it clears the bank."
            : "Leave the banks, start, flag and other pieces clear.");
      return;
    }
    const blocked = claimLayout(editedLayout(idea));
    if (blocked) {
      status.textContent = blocked;
      return;
    }
    if (selected) {
      const item = selected;
      if (scene.parcelCarrier === item && !canCarryParcel(idea)) {
        status.textContent =
          "Remove the shared parcel before giving racers separate moving objects.";
        return;
      }
      const original = {
        ...(coursePiece(item.name) ?? describeWord(item.name)),
        placementGroup: item.placementGroup,
      };
      const from = item.body.translation();
      if (!scene.edit(item, idea, pos)) {
        status.textContent = "Leave room for the whole piece or cancel to keep the original.";
        return;
      }
      if (original.name !== idea.name) item.placementGroup = idea.placementGroup;
      const required = scene.requireSwitch;
      const priorGoal = scene.snackGoal;
      scene.snackGoal = priorGoal;
      if (!scene.raceDevices().length) scene.requireSwitch = false;
      edits.push(() => {
        scene.edit(item, original, from);
        scene.requireSwitch = required;
        scene.snackGoal = priorGoal;
      });
      deselect();
      scene.refreshRaceWind();
      remaining ||= buildSeconds;
      status.textContent =
        priorGoal !== scene.snackGoal
          ? "Updated collection goal " + scene.snackGoal + "."
          : required && !scene.requireSwitch
            ? "Last device removed. Switch requirement cleared."
            : "Updated " +
              item.name +
              (scene.parcelCarrier === item ? ". Parcel still attached." : ".");
      return;
    }
    const previous = input.value;
    const pending = placementQueue[0]?.name === previous ? placementQueue : [];
    let remainingParts =
      idea.nextBuilds?.map((name, i) => ({
        name,
        placementGroup: idea.placementGroup && { ...idea.placementGroup, index: i + 1 },
      })) ?? pending.slice(1);
    if (idea.nextBuilds?.length === 1) {
      const partner = coursePiece(idea.nextBuilds[0]);
      if (
        partner &&
        scene.props.some(
          (other) =>
            other.word === partner.word &&
            (idea.courseControl ? scene.controls(idea, other) : scene.controls(other, idea)),
        )
      )
        remainingParts = [];
    }
    scene.drop(idea, pos);
    if (scene.props.some((p) => p.climbingChalk)) pos = undefined;
    replaceOnFocus = true;
    const placed = scene.props.at(-1)!;
    placementQueue = remainingParts;
    edits.push(() => {
      scene.remove(placed);
      if (
        (pending.length || idea.nextBuilds) &&
        input.value === (remainingParts[0]?.name ?? previous)
      ) {
        input.value = previous;
        placementQueue = pending;
      }
    });
    scene.refreshRaceWind();
    remaining ||= buildSeconds;
    if (placementQueue.length) {
      input.value = placementQueue[0].name;
      status.textContent = placementHint();
    } else if (idea.perRacer) {
      status.textContent = "One shared " + idea.word + " for all six racers.";
    } else if (idea.doorway && idea.climbPath && !scene.remotelyControlled(placed)) {
      const entry = idea.locked ? "Use " + lockHint(idea) : "Open the door";
      status.textContent =
        (idea.passage ? "Tap " : entry + ", then tap ") +
        (idea.liftRate ? "Ride lift" : "Climb") +
        ". Use the gate control beside Exit to close it.";
    } else if (idea.doorway && idea.locked && !scene.remotelyControlled(placed))
      status.textContent = "Use " + lockHint(idea) + " at the gate, or add a matching control.";
    else if (idea.lootKind === "card")
      status.textContent = "Run through the card or tap Collect. Each racer gets one copy.";
    else if (idea.lootKind)
      status.textContent =
        "Run through it or tap Collect. Each racer gets one. Add “loose” to make cargo.";
    else if (idea.keyRing && idea.rewards)
      status.textContent =
        "Each racer can take " + idea.rewards.map((key) => key.name).join(" + ") + " together.";
    else if (idea.rewards)
      status.textContent =
        (idea.locked ? "Use " + lockHint(idea) : "Open it") +
        " to collect " +
        idea.rewards
          // Food can be anchored on the course. Inside a chest, only the
          // player's description matters, including caffeine and color.
          .map((reward) => reward.name.replace(/\bfixed /, ""))
          .join(" + ") +
        ". One equipment set. Everyone can collect keys and checkpoint credit.";
    else if (idea.lootContainer)
      status.textContent = idea.locked
        ? "Each racer needs " + lockHint(idea) + " to collect this treasure."
        : "Open nearby to collect treasure once per racer.";
    else if (idea.keyType)
      status.textContent =
        "Each racer can take a key here. Use it at a matching gate, chest or safe.";
    else if (idea.art === "drawbridge" && !scene.remotelyControlled(placed))
      status.textContent = "Raise opens a gap. Lower restores the crossing once everyone is clear.";
    else if (idea.doorway && !scene.remotelyControlled(placed))
      status.textContent = "Open or close nearby. A gate waits for everyone to clear the opening.";
    else if (idea.normallyOpen && scene.remotelyControlled(placed))
      status.textContent =
        idea.art === "drawbridge"
          ? "Turn on a matching control to lower the bridge. Turn them all off to raise it."
          : "Turn on a matching control to close the gate. Turn them all off to reopen it.";
    else if (idea.normallyOn && scene.remotelyControlled(placed))
      status.textContent =
        "Turn on a matching control to stop it. Turn them all off to restart it.";
    else if (idea.linked)
      status.textContent = scene.remotelyControlled(placed)
        ? "Linked. Any matching switch or plate can run this machine."
        : "Add a " +
          (idea.motorTint
            ? idea.motorTint.name + " "
            : idea.sampleColor
              ? idea.sampleColor + " "
              : "") +
          "lever or pressure plate to control it from afar. Until then, use it up close.";
    else if (idea.courseControl && scene.props.some((machine) => scene.controls(placed, machine)))
      status.textContent =
        (idea.courseControl === "plate" ? "Land on the plate" : "Use this switch") +
        " to run matching linked machines for everyone.";
    else if (idea.art === "hearth")
      status.textContent =
        "Light or put out the fire. Require switch gives each racer credit for their own action.";
    else if (manualSprayer(idea))
      status.textContent =
        "Place a burning piece within clear reach of the nozzle to enable Spray.";
    else if (idea.respondsToFire && idea.spray && modeFor(idea) === "Drive")
      status.textContent =
        "Drive near a burning course piece. The hose sprays automatically with a clear path.";
    else if (idea.waterRide && idea.roadRide && modeFor(idea))
      status.textContent =
        "Drive on land and water. Steer into the bank at the surface to climb ashore.";
    else if (idea.waterRide && idea.diving && modeFor(idea))
      status.textContent =
        "Place over water. Drive to dive with Down and surface with Up. Exit at the bank.";
    else if (idea.climbPath === "cable" && !idea.broken)
      status.textContent =
        "Tap Zip to glide right. Hold Left to reverse, Down to brake or tap Exit to drop.";
    else if (idea.slideRate && modeFor(idea) === "Climb")
      status.textContent =
        "Tap Slide. Move right uphill and release to slide down. Tap Exit to step off.";
    else if (idea.liftRate && idea.trigger)
      status.textContent =
        "Ride lift to board. Start or Stop controls all platforms. Reverse only at an end stop.";
    else if (idea.freight)
      status.textContent = idea.liftRate
        ? "Grab a load, then ride with it beside the shaft. Exit before dropping it."
        : "Grab cargo before boarding. Exit to unload, then tap Drop.";
    else if (idea.liftRate)
      status.textContent =
        "Ride lift to travel automatically. Reverse only at an end stop. Exit to step off.";
    else if (isEscalator(idea))
      status.textContent =
        "Climb to board. Use Start or Stop while riding to switch the motor. Exit to step off.";
    else if (modeFor(idea) === "Climb") status.textContent = buildHint(idea);
    else if (idea.riderJumpSpeed && (modeFor(idea) === "Ride" || modeFor(idea) === "Drive"))
      status.textContent =
        "Activate to steer. Tap Jump or press Up to leap. Activate again to exit.";
    else if (modeFor(idea))
      status.textContent =
        modeFor(idea) === "Ride"
          ? "Activate nearby to ride. Steer and activate again to dismount."
          : modeFor(idea) === "Drive"
            ? "Activate nearby to drive. Steer with movement. Activate again to exit."
            : "Activate nearby to climb. Move up or down. Activate again to let go.";
    else if (idea.jumpSpeed && !idea.fixed && !idea.unrideable)
      status.textContent = "Hops on landing. Add rideable to steer and choose when to jump.";
    else if (idea.pickupOnly && idea.thrust)
      status.textContent =
        "Collect a rocket and press Use on solid ground. Each racer gets one charge.";
    else if (idea.handling === "carry" && idea.attachmentPoint !== "Held")
      status.textContent =
        idea.attachmentPoint === "Single"
          ? "Grab, then Activate to attach to a solid surface."
          : tieHint;
    else if (pickupWeight(idea) === "hard")
      status.textContent = `Heavy. Grab to carry at ${hardCarrySpeed * 100}% speed. Drop to regain full speed.`;
    else if (idea.waterRide && idea.heavy)
      status.textContent = "Heavy rides sit lower in the water. Everyone can board.";
    else if (idea.waterRide)
      status.textContent = idea.speed
        ? "Place over water. Ride to the far bank and jump ashore. Everyone can board."
        : "Drifts with the current. Add swimming to move between banks.";
    else if (idea.flying && !idea.fixed && !idea.mood)
      status.textContent = idea.speed
        ? "Jump aboard and release left or right to ride. Everyone can share the flight."
        : "Hovers in place. Try fast or slow to make it fly across the river.";
    else if ((idea.animal || idea.flying) && !idea.fixed) status.textContent = animalHint(idea);
    else if (idea.modifiers.some((m) => communityAdjectives.has(m))) {
      const word = idea.modifiers.find((m) => communityAdjectives.has(m))!;
      status.textContent =
        word + " " + idea.word + " · " + communityAdjectives.get(word)!.join(" + ");
    } else if (idea.objectSpec)
      status.textContent =
        idea.word +
        " · " +
        idea.objectSpec.rules
          .map(([when, signal, effect]) => when + " → " + signal + " + " + effect)
          .join(" · ");
    else if (idea.pickupOnly && idea.balloonLift)
      status.textContent =
        "One lift for the first racer. Down releases early. Try giant for more height.";
    else if (idea.pickupOnly && idea.fallSpeed)
      status.textContent = "First racer glides until landing. Hold Down to dive.";
    else if (idea.drinkable && idea.pickupOnly)
      status.textContent = idea.caffeinated
        ? "Touch for a longer sprint. Decaf gives the regular boost."
        : "Each runner can drink once to sprint. Thirsty animals follow drinks.";
    else if (idea.climbingChalk) status.textContent = buildHint(idea);
    else if (idea.pickupOnly)
      status.textContent =
        "Run through the snack for a speed boost. Each player gets one per snack.";
    else if (idea.heavy && !idea.fixed && idea.handling === "push")
      status.textContent = "Too heavy to grab. Push together, or add fixed to anchor it.";
    else if (idea.handling === "carry" && idea.trigger === "device")
      status.textContent = touchScreen
        ? "Grab to carry. Tap Play or Stop to use the instrument."
        : "F to carry or drop. Anyone in reach can press E to switch the sound. Only those who press get credit.";
    else if (idea.handling === "carry")
      status.textContent = touchScreen
        ? "Tap Grab near this item. Closest wins a contested grab."
        : "Grab or drop with " + grabControl() + ". Closest wins a contested grab.";
    else if (idea.courseControl === "plate")
      status.textContent =
        "Jump onto the plate or drive over it at road level. Choose Require switch for a checkpoint.";
    else if (idea.courseControl)
      status.textContent = "Choose Require switch to make each racer operate a switch in reach.";
    else if (idea.soundRange && idea.switchedOff)
      status.textContent =
        "Switch on to wake sleepers inside the dotted circle, even with sound muted.";
    else if (idea.noise)
      status.textContent =
        "The dotted circle shows who wakes. Add triggered to let runners start the sound.";
    else if (idea.switchedOff)
      status.textContent = touchScreen
        ? "Starts off. Move closer and tap Start to turn it on for everyone."
        : "Starts off. Run close and press " + switchControl() + " to switch it for everyone.";
    else if (idea.bouncy && idea.trigger === "device")
      status.textContent = touchScreen
        ? "Land on top to bounce. Add firm for steady ground, or tap Stop nearby."
        : "Land on top to bounce. Add firm for a steady surface, or switch the bounce with " +
          switchControl() +
          ".";
    else if (idea.magnetic)
      status.textContent =
        "Pulls loose metal. Try a steel ball or light metal crate. Grab it to break the pull.";
    else if (idea.edible || idea.drinkable)
      status.textContent =
        "Touch this piece for a speed boost. Each player gets one boost from it.";
    else if (idea.coating === "muddy")
      status.textContent = "Mud slows everyone on foot. Jump over it to keep your speed.";
    else if (idea.friction === 0 && idea.hasBelt)
      status.textContent = "The belt has no grip. Try a clean sticky conveyor for traction.";
    else
      status.textContent =
        "Placed " +
        idea.name +
        " on the " +
        scene.terrain.biome.layers[scene.objectLayer(placed)].name +
        " layer. Up jumps back, Down drops forward.";
  }
  function makerControls(dt: number) {
    const owner = seats[phase === "result" ? (roundIndex + 1) % 6 : roundIndex];
    const seat = owner.control === "CPU" ? seats[0] : owner;
    if (seat.pad < 0) return;
    const pad = makerPad.poll(seat.pad);
    help.hidden = false;
    if (!pad) {
      closeEditor();
      help.hidden = false;
      help.textContent = seat.control + " disconnected or inactive. Reconnect it or use the mouse.";
      return;
    }
    const { pressed: edge } = pad;
    if (phase === "result") {
      help.textContent =
        seat.control +
        (rounds.length > 1 ? " · LB/RB browse" : "") +
        (remix.hidden ? "" : " · Y remix") +
        (roundIndex === 5 ? " · Start rematch" : " · Start next round");
      if (edge[4]) prior.click();
      if (edge[5]) later.click();
      if (edge[3] && !remix.hidden) remix.click();
      else if (edge[9]) go.click();
      return;
    }
    if (owner.control === "CPU") {
      help.textContent = seat.control + " · Start to race";
      if (edge[9]) go.click();
      return;
    }
    if (writing) {
      if (edge[6] || edge[7]) words.cycle(edge[6] ? -1 : 1);
      if (edge[8] || edge[9]) {
        if (edge[9]) {
          words.choose();
          if (!piece()) {
            words.explain(false);
            return;
          }
        }
        words.clear();
        writing = false;
        makerPad.close();
        status.textContent = piece()
          ? "Aim and place " + input.value + "."
          : "Choose a course piece or edit the word.";
      } else {
        help.textContent =
          "Stick + face type · LB erase · RB space · LT/RT match · Start accept · Back close";
        makerPad.write(pad);
      }
      return;
    }
    help.textContent =
      seat.control +
      " · Left aim / right pan / D-pad up-down zoom · LB/RB piece · A edit/place · B undo · X parcel · Y type · Start race" +
      (snackRule.hidden ? "" : " · R3 collection goal") +
      (switchRule.hidden ? "" : " · RT switch rule") +
      (selected ? " · LT remove" : "");
    if (!resume.hidden) {
      help.textContent += " \u00b7 L3 resume";
      if (edge[10]) {
        resume.click();
        return;
      }
    }
    if (edge[9]) {
      go.click();
      return;
    }
    if (edge[3]) {
      input.blur();
      writing = true;
      aim.hidden = true;
      parcelMode(false);
      input.setSelectionRange(0, input.value.length);
      words.show();
      return;
    }
    if (edge.some(Boolean)) words.clear();
    if (edge[6] && selected) {
      removePiece.click();
      return;
    }
    if (edge[1]) undo.click();
    if (edge[2]) parcel.click();
    if (edge[11]) snackRule.click();
    if (edge[7]) switchRule.click();
    if (edge[4] || edge[5]) {
      const i = pieces.indexOf(input.value);
      input.value = pieces[(Math.max(0, i) + (edge[5] ? 1 : -1) + pieces.length) % pieces.length];
      parcelMode(false);
      status.textContent = "Selected " + input.value + ".";
    }
    const axis = (v: number) => (Math.abs(v) > 0.2 ? v : 0);
    const vx = axis(pad.x),
      vy = axis(pad.y);
    if (cursor && aim.hidden && !vx && !vy && !edge.some(Boolean)) return;
    if (!cursor) cursor = { x: 500, y: 267 };
    cursor.x = Math.max(0, Math.min(1000, cursor.x + vx * dt * 440));
    cursor.y = Math.max(0, Math.min(480, cursor.y + vy * dt * 440));
    pos = view.world(cursor);
    aim.hidden = false;
    aim.style.left = cursor.x / 10 + "%";
    aim.style.top = cursor.y / 4.8 + "%";
    if (edge[0]) {
      const item = !aiming && !selected ? scene.carrierAt(pos) : undefined;
      if (item) {
        selectPiece(item);
        cursor = view.project(item.body.translation());
      } else place(pos);
    }
  }
  function start() {
    cancelAim();
    if (!roundIndex && !resume.hidden) {
      resume.hidden = true;
      checkpoint([], [], rematches, roomSeed);
    }
    opening = raceLink(scene);
    terrainInspector.close();
    copy.hidden =
      manual.hidden =
      saveSceneButton.hidden =
      routeSupplies.hidden =
      rewindScene.hidden =
      pinDraft.hidden =
      pinned.hidden =
        true;
    deselect();
    closeEditor();
    view.clear();
    view.startRace(scene);
    phase = "ready";
    if (room) raceHud(true);
    crossingInput.value = "";
    crossingWords.clear();
    pendingBuilds.length = 0;
    blockedUntil = 0;
    nextBuild.fill(0);
    millRoutes = seats.map(millRoute);
    rejected.clear();
    for (const seat of seats) seat.builtUntil = 0;
    noticeUntil = 0;
    drafts.fill(undefined);
    summitChecked.fill(false);
    failed.forEach((set) => {
      set.clear();
    });
    if (roundIndex === 0 || !speeds.length) {
      const roll = randomRoll((roomSeed + rematches) ^ 0x5495ab);
      speeds = seats.map(() => typingSpeed(roll));
    }
    crossingForm.hidden = !room || demo || room.watching || room.replaying;
    if (!room) for (const seat of seats) scene.buildCrossing(seat.i, spans[seat.i]);
    input.blur();
    const onScreen =
      (portraitTest || touchScreen) && !room?.watching && seats[viewedSeat()].control === "WASD";
    const cargoCount = scene.props.filter((p) => p.handling === "carry").length;
    const controls = scene.raceDevices();
    const deviceCount = controls.filter((item) => item.courseControl !== "plate").length;
    touch.show(onScreen && !room?.replaying);
    keyboard.clear();
    pressed.clear();
    taps.clear();
    remaining = 2;
    ticks = lag = 0;
    seats.forEach((s) => {
      s.nextCargo = s.nextDevice = s.take = s.use = s.fly = s.up = s.jumpButton = s.down = false;
      s.direction = 0;
    });
    const first = scene.openingGoal();
    title.textContent = first.x < scene.startPoint.x ? "← Start left!" : "Start right! →";
    parcelMode(false);
    parcel.hidden = input.hidden = undo.hidden = go.hidden = roster.hidden = true;
    if (room) {
      briefing = room.watching
        ? "Watching the race"
        : demo
          ? "Demo · Six CPU racers"
          : touchScreen
            ? "Drag on " + touch.side + " to move · Tap Jump · One use per class for all six"
            : raceKeys() + " · One use per class for all six";
      status.textContent = briefing;
      return;
    }
    status.textContent = scene.requireSwitch
      ? "Each runner must " +
        switchTask(controls).toLowerCase() +
        (scene.parcel ? " and collect the parcel" : "") +
        " before the flag."
      : scene.props.some((p) => p.handling === "carry")
        ? "Grab / drop with F, right Shift or LT. Switch with E, Enter or X. Up jumps, Down drops through."
        : controls.length
          ? switchTask(controls) + ". Up jumps, Down drops through."
          : scene.props.some((p) => p.pickupOnly && p.thrust)
            ? "Collect a jet, then press Use on solid ground."
            : scene.props.some((p) => p.pickupOnly && p.balloonLift)
              ? "Touch a balloon to rise. Steer across, then press Down to drop early."
              : scene.props.some((p) => p.pickupOnly && p.fallSpeed)
                ? "Jump into a canopy to glide. Hold Down to dive, release to reopen before landing."
                : scene.props.some((p) => p.edible || p.drinkable)
                  ? "Touch food or drinks to sprint. Your dot disappears after one boost. Jump with Up, W or gamepad A."
                  : scene.props.some((p) => p.waterRide || p.roadRide)
                    ? "Jump aboard with W, Up or gamepad A. Release left or right to ride, then jump off."
                    : scene.props.some((p) => p.flying && !p.fixed)
                      ? "Jump aboard with W, Up or gamepad A. Release left or right to ride."
                      : "Left / Right to run · Up to jump · Down to drop through · Gamepad stick or D-pad and A";
    if (cpuBriefing) status.textContent = cpuBriefing;
    else if (onScreen)
      status.textContent =
        "One use per item class for everyone · Drag left to move · Tap Jump on the right";
    else if (scene.props.some(modeFor))
      status.textContent = [
        "Each noun and adjective is available once per round",
        "WASD or arrows · Up jumps · Down drops through",
        "E activate / exit",
        scene.props.some(modeFor) && (deviceCount || scene.props.some((p) => p.pickupOnly))
          ? "F use while climbing or riding"
          : "",
        cargoCount && "F grab / drop",
        cargoCount > 1 && "Q next item",
        (deviceCount > 1 || scene.props.some(modeFor)) && "R next action",
      ]
        .filter(Boolean)
        .join(" | ");
    else if (scene.snackGoal) status.textContent = snackBriefing();
  }
  function advance(seed: number, reuse?: string) {
    if (phase !== "result") return;
    beginTurn((roundIndex + 1) % seats.length, seed, reuse);
  }
  function beginTurn(index: number, seed: number, reuse?: string) {
    mapSeed = seed;
    roundIndex = index;
    if (!roundIndex) {
      rematches++;
      if (!room) checkpoint([], [], rematches, roomSeed);
    }
    build(reuse);
  }
  get("#restartDemo").onclick = () => {
    if (!demo || !terrainInspector.open || !seedEditor.save(true)) return;
    // A deliberate fresh start supersedes an imported opening. Retain the
    // chosen sharing rules, even when browser storage is blocked.
    if (location.hash.startsWith("#race=")) room?.replaceUrl(location.pathname + location.search);
    beginTurn(0, takeMapSeed());
  };
  remix.onclick = () => {
    if (remix.hidden || phase !== "result") return;
    const url = rounds[viewed].url;
    advance(takeMapSeed({ replay: replayProfile(new URL(url).hash) }), url);
  };
  go.onclick = () => {
    if (phase === "build") submitCourse();
    else if (phase === "result") {
      const seed = authorizeNext(room, turn(), () => (nextMap ? nextMap.take() : takeMapSeed()));
      if (seed !== undefined) advance(seed);
    }
  };
  window.onkeydown = (e) => {
    if (
      e.key === "Escape" &&
      !e.isComposing &&
      !e.repeat &&
      room?.live &&
      !studio &&
      personalBuilds.hidden &&
      !document.querySelector("dialog[open]") &&
      e.target !== crossingInput
    ) {
      e.preventDefault();
      room.leave();
      return;
    }
    if (room?.watching || room?.replaying) return;
    if (!personalBuilds.hidden && e.key === "Escape") {
      showScores(false);
      scores.blur();
      return;
    }
    if (e.target === scores && (e.code === "Space" || e.key === "Enter")) return;
    if (e.target === buildButton && e.code === "Space") return;
    if (
      e.target instanceof Element &&
      e.target.closest("#raceRoom, #exitSandbox, #studioLibrary, #terrainInspector")
    )
      return;
    if (catchingUp) return;
    if (e.target === crossingInput) {
      if (e.key === "Escape") crossingInput.blur();
      return;
    }
    if (room && (phase === "race" || phase === "ready")) {
      if (
        e.isComposing ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,select,[contenteditable],dialog[open]"))
      )
        return;
      if (portrait() || (e.key === " " && e.target instanceof HTMLButtonElement)) return;
      if (preferences.original.shortcuts && view.key(e)) return;
      if (keyboard.down(e, preferences.original, phase === "race")) {
        e.preventDefault();
        controlChanged(e);
      } else if (e.repeat && keyboard.owns(e.code)) e.preventDefault();
      return;
    }
    if (portrait() || view.key(e)) return;
    if (e.key === "Delete" && selected && e.target !== input && !e.repeat && !writing) {
      e.preventDefault();
      removePiece.click();
      return;
    }
    if (phase === "build" && e.key === "Escape" && !input.hidden && !e.isComposing) {
      placementPointer = undefined;
      if (aiming || selected) undo.click();
      else if (room) {
        input.value = "";
        input.placeholder = "Type an object";
        input.blur();
        words.clear();
        status.textContent = "Placement canceled. Type an object or select a piece to edit.";
      }
      cancelAim();
      return;
    }
    if (
      (phase === "race" || phase === "ready") &&
      !room &&
      keys.some((codes) => codes.includes(e.code))
    ) {
      e.preventDefault();
      if (!e.repeat) controlChanged(e);
      pressed.add(e.code);
      if (phase === "race" && !e.repeat) taps.add(e.code);
    }
  };
  window.onkeyup = (e) => {
    if (keyboard.up(e.code) || pressed.delete(e.code)) controlChanged(e);
  };
  function releaseInputs() {
    keyboard.clear();
    pressed.clear();
    taps.clear();
    if (!room?.live) return;
    touch.clear();
    // A hidden tab may never get another animation frame to send key-up.
    if (phase === "ready" || phase === "race") updateControls();
  }
  window.onblur = () => {
    view.clear();
    releaseInputs();
  };
  if (room) {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) releaseInputs();
    });
    document.addEventListener("freeze", releaseInputs);
    window.addEventListener("pagehide", releaseInputs);
  }
  function endRound() {
    room?.send(["finish", turn(), seats.map((s) => s.finish)]);
    finish();
  }
  function finish() {
    const missed = scene.racers.map((r, seat) => {
      const pending = [];

      if (scene.requireSwitch && !r.switched) pending.push("switch");
      if (scene.parcel && !r.collected) pending.push("parcel");
      const collected = scene.snackCount(r);
      if (collected < scene.snackGoal)
        pending.push(room ? collectionProgress(collected) : collectionName(scene));
      if (room && scene.terrain.landscape && r.solved.size < required)
        pending.push("obstacles " + r.solved.size + "/" + required);
      else if (room && r.assists.size < required)
        pending.push("items " + r.assists.size + "/" + required);
      return pending.join(" + ") || "flag";
    });
    // Replaying ordered builds and the same result reconstructs ownership
    // on guests, reconnecting seats and a successor host without a new packet.
    if (inventory)
      inventory = { prior: scene.words.nextCourse(), remaining: Math.max(0, 4 - roundIndex) };
    rounds.push({ url: opening, finishes: seats.map((s) => s.finish), missed });
    if (!room)
      checkpoint(
        rounds,
        seats.map((s) => s.control),
        rematches,
        roomSeed,
      );
    resultsScreen();
  }
  function resultAgreement() {
    if (phase !== "result") return;
    const pending = !!room && !room.settled;
    go.disabled = pending;
    copyMatch.hidden = !room || rounds.length !== 6 || pending;
    if (pending) {
      status.textContent = "Provisional · Waiting for players to confirm the result.";
      return;
    }
    const label = room?.invitation ? "Settled · " : "";
    const result = roundIndex === 5 ? "Six rounds complete" : "Finish times · Ties share a place";
    status.textContent =
      label +
      result +
      (room && !room.isAuthority ? ". P" + (room.authority + 1) + " advances the match." : "");
    if (room?.authority) {
      const notice = document.createElement("span");
      notice.id = "authorityNotice";
      notice.textContent = " · P" + (room.authority + 1) + " hosts · CPU controls P1";
      status.append(notice);
    }
  }
  function resultsScreen() {
    phase = "result";
    if (room) raceHud(false);
    crossingForm.hidden = true;
    goalBar.hidden = true;
    touch.show(false);
    remaining = 0;
    title.textContent = "Round " + (roundIndex + 1) + " complete";
    resultAgreement();
    get("nav").hidden = false;
    go.hidden = (!!room && !room.isAuthority) || studio;
    saveSceneButton.hidden = rewindScene.hidden = !studio;
    showCourse(roundIndex);
    if (room?.isAuthority && !studio && !sandbox) {
      nextMap = planNextMap(
        room.invitation
          ? { locked: room.invitation.policy === "Locked", seed: mapSeed }
          : undefined,
      );
      showNextSeed();
    }
    go.textContent = roundIndex === 5 ? "Rematch" : "Next round";
    if (demo && roundIndex < 5) {
      const round = turn();
      setTimeout(() => {
        // Give the viewer time to finish entering a seed. A restart
        // changes the turn, so an older timeout cannot advance its race.
        const next = () => {
          if (phase === "result" && round === turn()) go.click();
        };
        if (terrainInspector.open) terrainInspector.addEventListener("close", next, { once: true });
        else next();
      }, 4000);
    }
  }
  // CPU seats submit a normal word request after GO. Only the host does
  // this, between step packets. Only their planning has a build budget.
  function cpuTarget(seat: number) {
    const r = scene.racers[seat],
      p = r.body.translation();
    const device = scene.requireSwitch && !r.switched ? scene.nearestDevice(p, r) : undefined;
    const collectible = scene.nextCollectible(p, r);
    const target = collectible ?? (r.collected ? undefined : scene.parcel);
    const lock = (device ?? collectible)?.buildKey;
    const route = (seat + scene.terrain.seed + Math.floor(scene.terrain.seed / 6)) % 6;
    const goal = device ?? target ?? scene.flag;
    let aim = goal.x;
    if (!scene.terrain.landscape && goal === scene.flag && r.rested > scene.terrain.base + 5) {
      const { x } = ascentRoute(r);
      // Aim under the actual deck. A shot needs an open arch, while
      // unbound takeoffs can spread out across the supported span.
      aim = r.rig
        ? x
        : r.rested < bank
          ? scene.terrain.mill + scene.terrain.upperOffset + 218 + (route - 2) * 26
          : x + (route - 2) * 26;
      const log = scene.terrain.path?.solids.find((p) => p.kind === "log");
      if (log) aim = Math.max(aim, log.x + log.width + 22);
    }
    return { device, target, lock, goal, aim, route };
  }
  type Draft = { phrase: string; words: Map<string, string>; due: number; recovery?: boolean };
  const drafts: (Draft | undefined)[] = Array(6);
  const summitChecked = seats.map(() => false);
  const failed = seats.map(() => new Set<string>());
  let speeds: number[] = [];
  const nextBuild = Array(6).fill(0);
  function buildForCPUs() {
    // Rotate priority for same-tick requests without delaying anyone's start.
    const seed = scene.terrain.seed;
    const first = (seed + Math.floor(seed / 6) + Math.floor(seed / 13) + ticks / 6) % seats.length;
    for (let offset = 0; offset < seats.length; offset++) {
      const s = seats[(seats.length + offset - first) % seats.length];
      if (s.control !== "CPU") continue;
      const runner = scene.racers[s.i];
      const own = scene.buildsBySeat[s.i];
      const draft = drafts[s.i];
      if (draft) {
        if (ticks < draft.due && !runner.finished) continue;
        drafts[s.i] = undefined;
        masks[s.i] = neutral;
        if (!runner.finished && own.length < cpuBuildLimit) {
          if (draft.recovery) {
            const site = recoverySite(scene, s.i, millRoutes[s.i]);
            if (
              !site?.stable ||
              site.item ||
              site.airborne ||
              !recoveryChoices(scene, s.i).includes(draft.phrase)
            )
              continue;
          }
          const count = own.length;
          receive(s.i, ["buildCrossing", turn(), draft.phrase]);
          if (own.length === count) failed[s.i].add(draft.phrase);
          nextBuild[s.i] = ticks + 24;
        }
        continue;
      }
      if (
        runner.finished ||
        runner.mode ||
        runner.rising ||
        runner.tether ||
        runner.liftTicks ||
        own.length >= cpuBuildLimit
      )
        continue;
      // Finish the jump or fall before starting a new word.
      if (!runner.grace || Math.abs(runner.body.linvel().y) > 16) continue;
      const { goal, lock, route } = cpuTarget(s.i);
      if (ticks < nextBuild[s.i]) continue;
      nextBuild[s.i] = ticks + 18;
      const p = runner.body.translation();
      function choose(options: string[], recovery?: Draft["recovery"]) {
        for (const phrase of options) {
          const idea = crossingPiece(phrase);
          if (!idea || failed[s.i].has(phrase)) continue;
          const words = creationWords(idea, phrase);
          if (
            scene.words.conflicts(words).length ||
            drafts.some((other) => other && [...words.keys()].some((key) => other.words.has(key)))
          )
            continue;
          const timing = typingTime(phrase, speeds[s.i], randomRoll(seed * 97 + ticks * 13 + s.i));
          drafts[s.i] = { phrase, words, due: ticks + Math.ceil(timing.seconds / scene.dt) };
          if (recovery) drafts[s.i]!.recovery = recovery;
          masks[s.i] = [typingBit, 0, 0];
          return true;
        }
      }
      if (scene.terrain.landscape) {
        const key = lock && availableKey(s.i, lock);
        if (key) choose([key]);
        else for (const options of landscapePlans(scene, s.i)) if (choose(options)) break;
        continue;
      }
      const state = millRoutes[s.i];
      const site = recoverySite(scene, s.i, state);
      // Keep ordinary land choices and typing schedules on the ascent,
      // including a first placement at the summit if no worn tool works.
      // The host tracks that one draft opportunity separately from motion.
      const summit = site && runner.layer === scene.terrain.ledges.length;
      const finalDraft = summit && !summitChecked[s.i] && !site.item && !site.airborne;
      if (summit) summitChecked[s.i] = true;
      if (site && (state.recovering || summit) && !finalDraft) {
        if (site.airborne || !site.stable || site.item || s.direction || s.down || s.up) continue;
        choose(recoveryChoices(scene, s.i), true);
        continue;
      }
      // Once everyone has secured a first ascent, a spare family may
      // save a bay of jumps. Pay the normal typing time while on a deck.
      if (
        runner.firstAscent &&
        runner.rested < bank &&
        runner.rested > scene.terrain.base &&
        !hasAscentKit(runner) &&
        scene.terrain.shelves.some((f) => f.kind === "viaduct" && f.y === runner.rested) &&
        scene.racers.every((r) => r.finished || r.firstAscent || hasAscentKit(r))
      ) {
        const tools = preference(seed, "height").filter((word) => word.startsWith("equip "));
        const spare = tools.filter((word) => (word.length * 12) / speeds[s.i] < 3);
        if (choose(spare)) continue;
      }
      if (own.length && lock) {
        const phrase = availableKey(s.i, lock);
        if (phrase) choose([phrase]);
        continue;
      }
      if (own.length && goal !== scene.flag && p.y - goal.y <= 96) continue;
      for (const options of buildPriorities(scene, s.i, route, offset === 0))
        if (choose(options)) break;
    }
  }
  function tick(inputs?: Controls[]) {
    const devices = gamepads();
    const priorCargo = scene.racers.map((r) => r.cargo);
    const { events, notices } = scene.race(
      seats.map((s) => {
        let direction = 0,
          take = false,
          nextCargo = false,
          nextDevice = false,
          use = false,
          fly = false,
          up = false,
          down = false;
        const racer = scene.racers[s.i];
        racer.typing = !!(inputs && inputs[s.i][0] & typingBit);
        const mill = millRoutes[s.i];
        if (room && !sandbox && !scene.terrain.landscape)
          advanceMillRoute(scene, s.i, mill, s, s.control === "CPU");
        const cpuTyping = s.control === "CPU" && racer.typing;
        if (inputs && s.control !== "CPU") {
          const mask = inputs[s.i][0];
          direction = Number(!!(mask & 2)) - (mask & 1);
          up = !!(mask & 4);
          down = !!(mask & 8) && !(mask & jumpButton);
          use = !!(mask & 16);
          fly = flightInput(
            use,
            s,
            !racer.mode && (!racer.target || !!(racer.switched && racer.target.instrument)),
          );
          take = !!(mask & 32);
          nextCargo = !!(mask & 64);
          nextDevice = !!(mask & (128 | previousDevice));
        } else if (cpuTyping) {
          // Keep controls neutral until the draft is submitted.
        } else if (s.control === "CPU" && scene.terrain.landscape) {
          ({ direction, up, down, use, fly, take, nextDevice } = landscapeMove(
            scene,
            s.i,
            s,
            ticks,
          ));
        } else if (s.control === "CPU" && mill.phase) {
          down = mill.phase === "drop";
          direction = mill.direction;
        } else if (s.control === "CPU") {
          const r = scene.racers[s.i],
            p = r.body.translation();
          const started = scene.buildsBySeat[s.i].length > 0;
          const { target, device, goal, aim, route } = cpuTarget(s.i);
          const needsSwitch = scene.requireSwitch && !r.switched;
          if (goal !== scene.flag) {
            if (r.liftTicks && p.y <= goal.y + 5) down = true;
            else if (r.grace && p.y < goal.y - 65 && Math.abs(p.x - goal.x) < 90) down = true;
          }
          const forward = goal.x < p.x ? scene.bounds.right - p.x : p.x;
          if (started)
            direction = Math.abs(aim - p.x) < 8 && !device && !target ? 0 : Math.sign(aim - p.x);
          take = !!r.nearby && Math.abs(r.body.linvel().x) < 10 && forward > 270;
          use = needsSwitch
            ? started &&
              !s.use &&
              ticks % 12 === route * 2 &&
              (!!r.target?.keyType ||
                r.target?.trigger === "device" ||
                r.target?.trigger === "switch")
            : !!r.target?.switchedOff && Math.abs(r.body.linvel().x) < 10;
          if (
            started &&
            (r.target?.lootContainer || r.target?.lootKind || r.target?.keyType) &&
            scene.snackCount(r) < scene.snackGoal
          )
            use = !s.use;
          if (
            needsSwitch &&
            r.target &&
            r.target.creator !== undefined &&
            r.deviceOptions.length > 1
          )
            nextDevice = !s.nextDevice;
          if (r.mode && isEscalator(r.mode.item)) {
            take = needsSwitch && r.target === r.mode.item;
            use = !needsSwitch && r.mode.progress >= 1;
            direction = 1;
          }
          up =
            started &&
            !down &&
            r.grace > 0 &&
            ((device?.plate && device.y < p.y + 24 && Math.abs(device.x - p.x) < 100) ||
              scene.terrain.jumpAhead(p.x, p.y + 24, direction) ||
              (goal.y < p.y - (target ? 30 : 48) &&
                Math.abs(goal.x - p.x) < 98 &&
                Math.abs(r.body.linvel().y) < 10) ||
              // A grounded obstacle can stop us before the first bank.
              // Wait for departure so a fresh start is not mistaken for a wall.
              (direction !== 0 &&
                Math.abs(r.body.linvel().x) < 10 &&
                (forward > 270 || Math.abs(p.x - scene.startPoint.x) > 16)));
          // Sprinters stay grounded for the food bonus. Gliders launch at the bank.
          const creekEdge = scene.terrain.path?.creek.left;
          if (
            creekEdge &&
            r.grace &&
            route === scene.terrain.seed % 2 &&
            (r.glide || r.fuel.length) &&
            p.x > creekEdge - 65 &&
            p.x < creekEdge
          ) {
            fly = !!r.fuel.length;
            up = !fly;
          }
          if (!r.mode && (goal === scene.flag || p.y - goal.y > 96)) {
            const creek = scene.terrain.path?.creek;
            // Once above the river, walk to the next launch point before
            // casting. A premature leap would pull every racer to one cap.
            if (goal === scene.flag && p.y < bank - 140 && r.rested > scene.terrain.base + 5)
              up = false;
            if (
              r.target?.creator === s.i &&
              !r.assists.has(r.target.useKey) &&
              (r.target.climbPath === "cable" || r.target.waterRide)
            ) {
              use = true;
              up = take = false;
            } else if (r.tether || r.rising) {
              up = false;
              direction = 0;
              if (
                r.rising &&
                ["flap", "lift", "vault", "fan", "rotor", "drone"].includes(r.rising.tool)
              ) {
                // Steer toward the next takeoff in the air.
                const level = Math.round((bank - r.rested) / pitch) + 1;
                const lane = (route + ((scene.terrain.seed >> (level % 8)) % 6)) % 6;
                const deck = scene.terrain.shelves.find((shelf) => shelf.kind === "viaduct");
                if (deck) {
                  const dx = deck.x + 29 + (lane * (deck.width - 58)) / 5 - p.x;
                  if (Math.abs(dx) > 12) direction = Math.sign(dx);
                }
              }
            } else if (p.y < scene.terrain.base && r.rested > scene.terrain.base + 5) {
              // Wait for the final cap to catch us before turning toward the flag.
              up = false;
              direction = 0;
            } else if (
              creek &&
              p.y > bank &&
              (Math.abs(p.x - creek.right) < 90 || Math.abs(p.x - scene.terrain.far) < 90)
            )
              up = !s.up && (!!r.grace || r.body.linvel().y >= -1);
            else if (Math.abs(aim - p.x) < 10 && r.grace) {
              direction = 0;
              fly = hasAscentKit(r) && scene.launchReady(r, p);
              up = !fly && !s.up && scene.launchReady(r, p);
            }
          }
          if (
            p.y > bank &&
            (r.grace || r.body.linvel().y >= -1) &&
            Math.abs(scene.terrain.far - p.x) < 120
          )
            up = !s.up;
          if (r.mode && (r.mode.item.climbPath === "cable" || r.mode.item.waterRide)) {
            const ride = r.mode;
            take = up = down = false;
            direction = 1;
            const dock = scene.dockedBank(ride.item);
            use =
              !s.use &&
              (ride.item.waterRide
                ? dock === scene.terrain.far || dock === scene.terrain.path?.creek.right
                : ride.progress >= 1);
          }
          if (room && !sandbox && started && goal === scene.flag && !use && !take) {
            const step = galleryStep(scene, s.i, mill);
            if (step) {
              direction = step.direction;
              up = step.jump && !s.up;
              down = false;
            }
          }
        } else if (s.pad >= 0) {
          const pad = devices[s.pad];
          if (pad?.mapping === "standard") {
            const button = (n: number) => pad.buttons[n]?.pressed;
            direction =
              Number(button(15) || pad.axes[0] > 0.4) - Number(button(14) || pad.axes[0] < -0.4);
            nextCargo = !!button(4);
            nextDevice = !!button(5);
            take = !!button(6);
            use = !!(button(2) || button(11));
            up = button(0) || button(12) || pad.axes[1] < -0.5;
            down = button(13) || pad.axes[1] > 0.5;
          }
        } else {
          const [left, right, jump, drop, action, grab, cargoKey, deviceKey] = keys[s.i];
          // Only keys still held at the gun count during the countdown, like pads.
          const actionPressed = (code: string) => taps.has(code) || (ticks === 0 && held(code));
          nextCargo = actionPressed(cargoKey);
          nextDevice = actionPressed(deviceKey);
          take = actionPressed(grab);
          use = actionPressed(action);
          direction = Number(held(right)) - Number(held(left));
          up = held(jump) || taps.has(jump);
          down = held(drop) || taps.has(drop);
        }
        if (!inputs && s.control !== "CPU") fly = flightInput(use, s, !racer.mode && !racer.target);
        // Reach is first known after physics tick one. Carry opening presses to
        // the first target list, then use normal rising edges for every seat.
        const actionEdge = (now: boolean, prior: boolean) =>
          ticks === 0 ? false : ticks === 1 ? now || prior : now && !prior;
        const mask = inputs?.[s.i][0] ?? 0;
        const stick = !inputs && s.control === "WASD";
        direction *= strength(stick ? Math.abs(touch.x) : (mask >> 21) & 15);
        const vertical =
          (Number(down) - Number(up)) * strength(stick ? Math.abs(touch.y) : (mask >> 25) & 15);
        const button = !!(mask & jumpButton);
        const move = {
          cpuTyping,
          fly,
          vertical,
          nextCargo: actionEdge(nextCargo, s.nextCargo),
          nextDevice: actionEdge(nextDevice, s.nextDevice),
          reverseDevice: !!(inputs && inputs[s.i][0] & previousDevice),
          requestedDevice: inputs && actionPiece(s.i, inputs[s.i][1]),
          requestedItem: inputs && actionPiece(s.i, inputs[s.i][2]),
          take: actionEdge(take, s.take),
          use: actionEdge(use, s.use),
          direction,
          jump: (up && !s.up) || (button && !s.jumpButton),
          down,
          dropPressed: down && !s.down,
        };
        s.nextCargo = nextCargo;
        s.nextDevice = nextDevice;
        s.take = take;
        s.use = use;
        s.fly = fly;
        s.jumpButton = button;
        s.up = up;
        s.down = down;
        s.direction = direction;
        return move;
      }),
    );
    // A guest can replay host steps between a quick tap and the next frame.
    // Only updateControls consumes that guest's pending input.
    if (!inputs) taps.clear();
    if (catchingUp) {
      ticks++;
      return;
    }
    if (!room?.replaying && scene.racers.some((r, i) => r.cargo && !priorCargo[i]) && remaining > 3)
      sound("drum", "fabric");
    for (const { device } of events) playInstrument(device);
    if (noticeUntil && ticks >= noticeUntil) {
      noticeUntil = 0;
      if (status.textContent === timedNotice) status.textContent = "";
    }
    const announce = !blockedUntil || performance.now() >= blockedUntil;
    if (announce && events.length) {
      const devices = scene.raceDevices();
      status.textContent =
        events
          .map(
            ({ device, users }) =>
              "P" +
              users.join(" + P") +
              (device.doorway ? " used gate " : " switched ") +
              (!sandbox && device.creator === undefined
                ? String.fromCharCode(65 + devices.indexOf(device))
                : device.word) +
              (device.doorway ? "" : device.switchedOff ? " off" : " on"),
          )
          .join(" / ") +
        (room || (touchScreen && seats[0].control === "WASD")
          ? ""
          : "   ·   E / Enter / gamepad X");
    }
    if (announce && notices.length)
      status.textContent = notices.join(" / ") + (events.length ? " / " + status.textContent : "");
    if (room && !sandbox && announce && (events.length || notices.length)) expireNotice(3);
    ticks++;
    scene.racers.forEach((r, i) => {
      if (room?.isAuthority)
        targets[ticks % staleTicks][i] = [
          0,
          pieceId(i, r.mode?.item ?? r.target),
          pieceId(i, r.mode ? r.target : (r.cargo?.item ?? r.nearby)),
        ];
      if (!sandbox && r.finished && seats[i].finish === null) {
        seats[i].finish = ticks;
        if (room && !studio) timer.finish(ticks);
      }
      if (studio && i === 0 && seats[i].finish === ticks) options.onStudioFinish?.(opening, ticks);
    });
  }
  let last = performance.now();
  function frame(now: number) {
    if (room && now - last >= staleTicks * scene.dt * 1000) releaseInputs();
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    // Match the simulation's 100 ms cap after a suspended frame.
    if (phase === "race" && now - last > 100) raceStart += now - last - 100;
    last = now;
    if (room && !room.live) {
      if (room.recovering) requestAnimationFrame(frame);
      return;
    }
    if (room?.replaying) {
      if (room.catchUp()) {
        requestAnimationFrame(frame);
        return;
      }
      displayedTick = ticks;
      if (!room.live) return;
      if (!room.watching && (phase === "race" || phase === "ready")) {
        crossingForm.hidden = scene.racers[room.seat].finished;
        touch.show(portraitTest || touchScreen);
        sent = -1;
      }
    }
    if (catchingUp) {
      if (!catchingUp.advance((packet) => applyPacket(0, packet))) {
        requestAnimationFrame(frame);
        return;
      }
      catchingUp = undefined;
      displayedTick = ticks;
      enableSandbox();
    }
    room?.checkGuests();
    if (!room && portrait()) {
      requestAnimationFrame(frame);
      return;
    }
    if (!writing) {
      const racing = phase === "race" || phase === "ready";
      const pad =
        !room && !racing && seats[roundIndex].pad >= 0
          ? (gamepads()[seats[roundIndex].pad] ?? undefined)
          : pads()[0];
      if (view.pad(pad, dt, racing) && !drag) pos = undefined;
    }
    if (!room) {
      if (phase === "build" && roundIndex === 0) assign();
      else reconnect();
      if (phase === "result" || phase === "build") makerControls(dt);
    }
    if (
      room &&
      !room.isAuthority &&
      phase === "race" &&
      now - lastHostStep >= staleTicks * scene.dt * 1000
    ) {
      waitingForHost = true;
      releaseInputs();
    } else if (room && (phase === "race" || phase === "ready")) updateControls();
    if (phase === "build") {
      if (!room && remaining > 0) {
        remaining -= dt;
        if (remaining <= 0) submitCourse();
      }
    } else if (phase === "ready") {
      if (room && room.isAuthority && (!probe || now - probe >= 250)) {
        probe = performance.now();
        room.send(["sync", turn(), probe]);
      }
      remaining = Math.max(0, remaining - dt);
      if (!remaining && (!room || room.isAuthority)) {
        room?.send(["go", turn()]);
        raceStart = now;
        launchRace();
      }
    } else if (phase === "race" && (!room || room.isAuthority)) {
      lag += dt;
      while (lag >= scene.dt && timeLeft() > 0) {
        if (room && !sandbox && ticks % 6 === 0) buildForCPUs();
        const before = ticks;
        const changes = queued.get(ticks);
        if (changes) {
          for (const [seat, mask] of changes) masks[seat] = mask;
          queued.delete(ticks);
        }
        // Even an abrupt suspension with no blur event must release the
        // runner. Broadcast the neutral controls in the normal step stream.
        if (room) {
          for (let i = 0; i < masks.length; i++) {
            if (seats[i].control !== "CPU" && ticks - lastSample[i] >= staleTicks)
              masks[i] = neutral;
          }
        }
        // A render frame can straddle an input change. Split the packet
        // at that physics step so even a short jump survives replay.
        do {
          tick(room ? masks : undefined);
          lag -= scene.dt;
        } while (
          lag >= scene.dt &&
          timeLeft() > 0 &&
          !queued.has(ticks) &&
          (!room || ticks % 6 !== 0)
        );
        if (room) broadcast(["step", turn(), ticks - before, ...masks]);
      }
      remaining = timeLeft();
      if (remaining <= 0 || scene.racers.every((r) => r.finished)) {
        endRound();
      }
    }
    displayedTick = ticks;
    hud();
    const chalkEdit = placementAdvice();
    placement.hidden = !chalkEdit;
    if (placement.textContent !== (chalkEdit?.label ?? ""))
      placement.textContent = chalkEdit?.label ?? "";
    const following = phase === "ready" || phase === "race";
    const seedLabel =
      (following && room && !sandbox ? "Seed " : "Map seed ") + (display ?? scene).terrain.seed;
    if (inspectTerrain.textContent !== seedLabel) inspectTerrain.textContent = seedLabel;
    const focus =
      demo || room?.watching
        ? scene.racers.reduce(
            (a, r, i) => (r.solved.size > scene.racers[a].solved.size ? i : a),
            roundIndex,
          )
        : viewedSeat();
    const density = frameWorld();
    const raceSpace = following && room && !sandbox ? hudSpace.getBoundingClientRect() : undefined;
    const demoSpace = demo ? raceSpace : undefined;
    if (demo) {
      const framed = demoSpace ? view.followDemo(scene, demoSpace, dt) : undefined;
      for (const { card, i } of seats) {
        const visible = framed?.includes(i) ?? false;
        if (visible === card.hasAttribute("data-camera")) continue;
        card.toggleAttribute("data-camera", visible);
        if (visible) card.title = "Camera · P" + (i + 1) + " · " + names[i];
        else card.removeAttribute("title");
      }
    } else if (following) view.follow(scene.racers[viewedSeat()].body.translation(), raceSpace);
    // In portrait the status message sits above the race. Keep badges and the map below it.
    const hudBottom = raceSpace?.top ?? hudEdge();
    const mapScale = view.overviewScale() * density;
    context.save();
    view.apply(context);
    // The HUD is in screen pixels. Place badges in this seat's camera coordinates.
    const camera = context.getTransform();
    const tagTop = (hudBottom * density + view.overviewBottom * mapScale - camera.f) / camera.d;
    draw(
      display ?? scene,
      now,
      !aiming && !input.hidden && pos ? fits(pos) : undefined,
      pos,
      selected,
      aiming ? { parcel: true } : undefined,
      undefined,
      0,
      {
        seat: scene.terrain.landscape ? focus : demo || room?.watching ? roundIndex : room?.seat,
        maker: display ? viewed : roundIndex,
        reduced: reduced.matches,
        tagTop,
        identify: inspectPoint,
        chalkEdit,
        chalk: undefined,
        pixel: density / camera.a,
        pierDirection: 0,
      },
    );
    context.restore();
    context.save();
    context.setTransform(
      mapScale,
      0,
      0,
      mapScale,
      raceSpace
        ? (view.mapLeft(raceSpace) - canvas.getBoundingClientRect().left) * density
        : canvas.width / 2 - 500 * mapScale,
      hudBottom * density,
    );
    view.overview(
      context,
      display ?? scene,
      chalkEdit?.center,
      following ? seatColors : undefined,
      focus,
    );
    context.restore();
    if (touchAim !== undefined && pos && phase === "build")
      lens(view.project(pos), !chalkEdit?.denied && aimAllowed(pos));
    requestAnimationFrame(frame);
  }
  if (room) {
    // Paint the lobby backdrop until the match starts its animation loop.
    const lobby = new ResizeObserver(() => {
      if (room.live) return;
      frameWorld();
      draw(scene, 0, undefined, undefined, undefined, undefined, undefined, 0, {
        maker: 0,
        reduced: true,
      });
    });
    lobby.observe(canvas);
    get(".modes")
      .querySelectorAll("a")
      .forEach((a) => {
        a.remove();
      });
    roster.hidden = true;
    addFeatureLink();
    if (studio) room.startStudio();
  } else {
    addFeatureLink();
    if (!wordPreview) mapSeed = takeMapSeed({ replay: replayProfile(location.hash) });
    build();
    requestAnimationFrame(frame);
  }
}
