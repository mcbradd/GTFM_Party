import { landscapePrompt } from "./landscape";

// Preserve module initialization order.

import { instruments } from "../../audio/instruments";
import { drawPaths } from "./paths";
import { localTurns } from "./turns";

// Preserve module initialization order.

import { controller } from "./controller";
import { meanings, suggestions, UnknownWord } from "./words";

// Preserve module initialization order.

import R from "@dimforge/rapier2d-deterministic-compat";
import { painter } from "./draw";
import {
  flagTask,
  type Idea,
  lockHint,
  type Point,
  type Prop,
  describe as parse,
  river,
} from "./river";

// Preserve module initialization order.

import "./crossing.css";

declare const __BUILD__: { sha: string };
function placementHint(idea: Idea) {
  if (idea.broken) return "Repair by touch. Try a mechanic, wrench, duct tape or repairing ball.";
  if (idea.interest === "broken creations" && idea.repairs && !idea.mood && !idea.fixed)
    return "Seeks broken creations and repairs them on contact.";
  if (idea.repairs)
    return idea.applies
      ? "Repairs by touch and leaves a sticky coating."
      : "Repairs broken creations on contact.";
  if (idea.passage) return "Open passage. The courier and cargo can pass through.";
  if (idea.doorway) return "Touch with " + lockHint(idea) + " to clear the way.";
  if (idea.locked) return "Touch with " + lockHint(idea) + " to unlock.";
  if (flagTask(idea) === "Hatch")
    return "Hatches into " + idea.hatchesTo + " near a nest, hen or warm object. Leave space.";
  if (idea.broodRange) return "Warms eggs and cocoons nearby. Try a duck egg or dragon egg.";
  if (idea.unlocks)
    return idea.keyType === "master"
      ? "Opens any lock by touch."
      : "Opens plain locks and matching colors. Try painting it.";
  if (flagTask(idea) === "Hydrate")
    return "Offer a loose drink by touch. Try water, lemonade or a drinkable ball.";
  if (idea.switchedOff) return "Starts off. Move close and press E or tap Activate.";
  if (flagTask(idea) === "Raise")
    return "Offer " + idea.meal + " and leave room to grow. Adult form · " + idea.maturesTo;
  if (idea.diet && idea.hungry && flagTask(idea) === "Feed")
    return "Only eats " + idea.meal + ". Offer it loose food by touch.";
  if (idea.hungry && flagTask(idea) === "Feed")
    return "Eats one loose item of food on contact. Try kibble, fruit or an edible ball.";
  if (idea.fed) return "Full. Edit with hungry to offer another meal.";
  if (idea.colorChanging && !idea.paint)
    return "Matches a colored object on contact. Try a purple ball. Colorfast stops copying.";
  if (idea.painted && !idea.paint) return "A sponge lifts paint and reveals the original finish.";
  if (idea.paint)
    return "Paints by touch. Try a blue brush or red paint. Waterproof objects resist it.";
  if (idea.unpainted && !idea.waterproof)
    return "Drop paint on it or touch it with a colored brush.";
  if (idea.windPowered)
    return idea.sensing
      ? "Aim a fan at it to power it and nearby wired objects. Walls block wind."
      : "Wind switch off. Remove stopped or insulated to use wind.";
  if (idea.solar && !idea.sensing)
    return "Solar switch off. Remove stopped or insulated to use light.";
  if (idea.solar) return "Aim a beam at it or add a sun to power it and nearby wired objects.";
  if (idea.wet) return "Waters seeds and puts out flames by touch. A stove dries it.";
  if (idea.smoky) return "The plume blocks beams. Wash it away with rain or water.";
  if (idea.opacity === 0) return "Hidden. Place a lamp or glowing object nearby to reveal it.";
  if (idea.beam)
    return "Reveals hidden creations in the beam. Aim with Q or E. Glass lets light through.";
  if (idea.shaped && !idea.fixed)
    return idea.round
      ? "Rolls on a slope. Edit with square to give it flat sides."
      : "Flat sides resist rolling. Edit with round to roll.";
  if (idea.propelled && idea.speed && !idea.fixed)
    return "Drives itself. Use left, right or stopped to change direction or park.";
  if (idea.thrust && !idea.fixed)
    return "Use up, down, left, right or tilt to aim the jets. Stopped cuts thrust.";
  if (idea.winged && idea.lift && !idea.fixed)
    return "Can fly with light cargo below. Heavy wings stay grounded.";
  if (idea.launchSpeed) return "Launches cargo from the top. Tilt it to aim.";
  if (idea.jumpSpeed && !idea.fixed) return "Jumps on landing. Heavy jumpers leap lower.";
  if (idea.fishing && idea.lift)
    return "Place over the river. Reels in fish below. Edit with sleeping to release.";
  if (idea.diving && !idea.flying)
    return "Dives under the surface. Edit with floating to bring it up.";
  if (idea.swimming && !idea.flying) return "Moves in water. Try diving to swim deeper.";
  if (idea.spin && idea.fixed)
    return "Rotates around its center. Try slow, counterclockwise or stopped.";
  if (idea.returns) return "Turns back at the edges. Try fast or playful.";
  if (idea.spin) return "Spins freely. Add fixed to hold the center in place.";
  if (idea.interest && !idea.mood && !idea.sleeping && idea.speed && !idea.fixed) {
    if (idea.interest === "seeds") return "Looks for seeds and waters them. Try a fixed acorn.";
    if (idea.interest === "sleeping creations")
      return "Seeks sleeping creations and wakes them with a chime.";
    if (idea.interest === "messes") return "Finds and cleans oily, muddy and gluey creations.";
    return `Follows ${idea.interest}. Try playful to chase toys instead.`;
  }
  if (idea.cleaner) return "Touch a creation to remove paint, oil, mud or glue.";
  if (idea.applies)
    return `Coats what it touches. Try dropping it onto a bridge to make it ${idea.applies}.`;
  if (idea.coating) return "Use a sponge or edit with clean to restore its surface.";
  if (idea.sensing) {
    if (idea.sensor === "sundial")
      return "A lamp or a directed beam powers this dial. Try a wired bell beside it.";
    if (idea.sensor === "abacus")
      return "Two loads side by side on top supply power. You count as one.";
    return "Stand on top or drop a load to power nearby wired creations.";
  }
  if (idea.powerSource)
    return "Powers wired creations nearby. Bridge gaps with wire or metal objects.";
  if (idea.needsPower && !idea.acceptsPower)
    return "Power is blocked. Try conductive and wired to reconnect.";
  if (idea.needsPower)
    return "Connect a battery directly or through metal. Look for a yellow bolt.";
  if (idea.electrical === "switch")
    return "Edit with insulated to break the circuit, conductive to reconnect.";
  if (idea.conductive && idea.electrical === "cable")
    return "Runs power between a battery and a wired creation. Leave only a small gap.";
  if (idea.caffeinated) return "Wakes sleeping creations on contact. Edit with decaf to stop it.";
  if (idea.vessel === "kettle" && idea.cooksTo)
    return "Set it near a stove to make it whistle and wake sleeping creations.";
  if (idea.cooksTo) return `Makes ${idea.cooksTo} near a stove, chef or open flame.`;
  if (idea.cookRange) return "Cooks nearby ingredients. Try bread, pizza dough or a corn kernel.";
  if (idea.noise)
    return "Sound wakes sleeping creations inside the waves. Edit with silent to stop it.";
  if (idea.glow) return "This light reveals nearby hidden objects. Try an invisible bridge.";
  if (idea.hasBelt && !idea.friction) return "The belt has no grip. Make it sticky to carry cargo.";
  if (idea.hasBelt && !idea.conveyor) return "The belt is stopped. Try fast or slow to restart it.";
  if (idea.conveyor) return "Ride on top or drop cargo. Try left, right, fast or stopped.";
  if (idea.cuts)
    return `Cuts ${new Intl.ListFormat("en").format(idea.cuts)} on contact. Reinforced objects resist it.`;
  if (idea.flame) return "Fire spreads to wood. Try rain, water or ice to put it out.";
  if (idea.spray && idea.respondsToFire && (!idea.speed || idea.fixed))
    return "Sprays nearby fires. Walls block the water.";
  if (idea.spray && idea.respondsToFire)
    return "Follows fires and sprays them when in reach. Walls block the water.";
  if (idea.spray) return "Sprays nearby fires and seeds. Keep the path clear.";
  if (idea.grows) return "Drop it into the river or add rain above it. Leave room to grow.";
  if (idea.rain || idea.waterDrop) return "Water grows seeds, washes off mud and puts out fires.";
  if (idea.airflow)
    return "Wind pushes you and loose objects. Aim with left, right, up or down. Walls block it.";
  if (idea.sleeping) return "Put a bell nearby or select it and write awake.";
  if (idea.scary) return "Scares nearby creatures away. Make one brave to resist it.";
  if (idea.fixed) return;
  if (idea.wheels && !idea.mood)
    return "Wheels need a road with grip. Try a bridge, or edit with left or stopped.";
  if (idea.mood)
    return {
      loyal: "Follows you. Try leading it onto a bridge.",
      shy: "Backs away from you. Walk toward it to steer it.",
      angry: "Charges toward you. Jump to dodge it.",
      curious: "Follows nearby moving objects.",
      thirsty: "Follows drinks. Try water or lemonade.",
      hungry: "Follows food. Try an apple, cheese or a fish.",
      playful: "Follows toys. Try a tennis ball.",
    }[idea.mood];
  if (idea.seeks) {
    const lure = {
      toy: "a tennis ball",
      fish: "a salmon",
      produce: "an apple",
      meat: "a steak",
      cheese: "cheese",
    }[idea.seeks];
    return `Try ${lure} to lead the ${idea.word}, or make any object irresistible.`;
  }
  if (idea.fallSpeed && idea.lift)
    return "Catches light cargo below. Try a glider to carry it sideways.";
  if (idea.fallSpeed) return "Falls slowly. Try parachuting on a fragile object.";
  if (idea.lift) return "Birds pick up light objects as they fly over them. Try a light crate.";
}

export async function play() {
  await R.init();
  const scene = river(
    (carrier, cargo) => {
      if (!selected && !input.value && !writing) {
        if (carrier.fallSpeed || carrier.fishing)
          say(`The ${carrier.name} caught the ${cargo.name}.`);
        else
          say(`The ${carrier.name} lifted the ${cargo.name}. Edit the cargo to change its weight.`);
      }
    },
    (source, target) => {
      playNote(source);
      if (!selected && !input.value && !writing) say(`The ${source.word} woke the ${target.word}.`);
    },
    playNote,
  );
  document.body.innerHTML = `
    <main>
      <header><h1>GTFM_Party</h1><strong>Reach the red flag!</strong>
      <button id="advance" hidden></button><a href="?party">6-player race</a><button id="mode">2 players</button><button id="reset">↻ Reset</button></header>
      <div class="instructions"><div id="objective" aria-live="polite" aria-atomic="true" hidden></div><button id="trial" hidden disabled>Try challenge</button><button id="motion" hidden>Pause motion</button><button id="practice" hidden>Practice round</button><button id="paths" aria-pressed="false" hidden>Compare paths</button></div>
      <div class="stage">
        <canvas width="1000" height="480" aria-label="Cross the river to the red flag. Click to drop a creation."></canvas>
        <div id="aim" hidden></div>
        <button id="again" hidden>Delivered! Try another way ↻</button>
        <div class="pad" hidden>
          <button data-key="arrowup" aria-label="Up - jump or step up">&#9650;</button>
          <button data-key="arrowleft" aria-label="Left">&#9664;</button>
          <button data-key="arrowright" aria-label="Right">&#9654;</button>
          <button data-key="arrowdown" aria-label="Down - drop through or step down">&#9660;</button>
        </div>
        <div id="actions" hidden>
          <button type="button" id="nearby" aria-keyshortcuts="R Shift+R" title="Cycle nearby objects with R or left stick click" disabled></button>
          <button id="take" aria-keyshortcuts="F">Pick up</button>
          <button id="use" aria-keyshortcuts="E">Activate</button>
        </div>
      </div>
      <section>
        <div id="handoff" hidden><div id="recap" role="group" aria-label="Review a challenge" hidden></div><strong></strong><span></span><button id="inspect" hidden>Inspect</button><button id="next"></button><button id="remix" hidden></button></div>
        <fieldset><form>
          <input role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="matches" aria-label="Create an object" placeholder="Try a giant red balloon…" maxlength="64" autocomplete="off" spellcheck="false">
          <button id="make">Create</button><button type="button" id="undo" disabled>Undo</button><button type="button" id="redo" hidden>Redo</button>
        </form>
        <label id="tilt" hidden>Angle <input type="range" id="angle" min="-180" max="180" value="0" aria-label="Placement angle in degrees"><output for="angle"></output> Q / E</label>
        <div id="modifiers" role="group" aria-label="Edit creation"></div>
        <div id="matches" role="listbox" aria-label="Matching phrases"></div>
        <div id="examples"><span id="starters" role="group" aria-label="Start a task challenge" hidden></span><button id="makeTask" aria-pressed="false" hidden></button><button id="route">Set start &amp; flag</button><button id="parcel">Add parcel</button><button id="zone">No-build zone</button><button id="limit" aria-pressed="false">One at a time</button><span id="recent" role="group" aria-label="Reuse a creation"></span>Try <button>plank</button><button>fast raft</button><button>bouncy crate</button><button>eagle</button><button>magnet</button><button>fire</button><button>ice</button></div>
        </fieldset><p role="status"></p>
        <input id="manualLink" hidden readonly aria-label="Challenge link">
      </section>
      <footer><span>GTFM_Party · Proof of concept · ${__BUILD__.sha.slice(0, 7)}</span><button id="sound" aria-pressed="false">Sound off</button><button id="copy" hidden>Copy challenge link</button><button id="feedback" hidden>Round feedback</button><a href="?classic">Play Classic ↗</a></footer>
    </main>
    <dialog id="notes" aria-labelledby="notesTitle">
      <button id="closeNotes">Back to game</button>
      <h2 id="notesTitle">Round feedback</h2>
      <label for="draft">Which creation changed the other player’s plan? What surprised you? Would you play again?</label>
      <textarea id="draft" rows="10" autofocus></textarea>
      <button id="includeLink">Add challenge link</button>
      <button id="copyNotes">Copy draft</button>
      <div role="status"></div>
      Copy before a reload or rematch. Remove private details before pasting into a <a target="_blank" rel="noopener noreferrer" href="https://github.com/mcbradd/GTFM_Party/issues/new?template=play-feedback.md">public GitHub issue ↗</a> to share it. Nothing is sent automatically.
    </dialog>`;
  document.body.hidden = false;
  const sound = instruments(document.querySelector<HTMLButtonElement>("#sound")!);
  function playNote(o: Idea) {
    if (o.noise) sound(o.instrument ?? "speaker", o.material);
  }
  const canvas = document.querySelector("canvas")!;
  const context = canvas.getContext("2d")!;
  const draw = painter(context);
  const input = document.querySelector("input")!;
  const padControl = controller(canvas.parentElement!, input);
  const aim = document.getElementById("aim")!;
  const padHint = "Left stick moves or jumps · LT carry · R3 activate · Right stick aims";
  let writing = false;
  function dismissWheel() {
    writing = false;
    stickReady = false;
    padControl.close();
  }
  window.addEventListener(
    "pointerdown",
    () => {
      dismissWheel();
      aim.hidden = true;
    },
    true,
  );
  window.addEventListener(
    "keydown",
    () => {
      dismissWheel();
      aim.hidden = true;
    },
    true,
  );
  const matches = document.getElementById("matches")!;
  let highlighted: HTMLButtonElement | undefined;
  let stickReady = false;
  function clearMatches() {
    input.removeAttribute("aria-invalid");
    matches.replaceChildren();
    highlighted = undefined;
    input.removeAttribute("aria-activedescendant");
    input.setAttribute("aria-expanded", "false");
  }
  function moveHighlight(direction: number) {
    const choices = Array.from(matches.querySelectorAll("button"));
    if (!choices.length) return;
    const current = highlighted ? choices.indexOf(highlighted) : direction > 0 ? -1 : 0;
    highlighted?.setAttribute("aria-selected", "false");
    highlighted = choices[(current + direction + choices.length) % choices.length];
    highlighted.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", highlighted.id);
  }
  const status = document.querySelector("p")!;
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const keys = new Set<string>();
  let idea: Idea | undefined, pos: Point | undefined;
  let planned: Point | undefined;
  let asTask = false;
  const tilt = document.getElementById("tilt")!;
  const slider = document.getElementById("angle") as HTMLInputElement;
  const degrees = tilt.querySelector("output")!;
  let angle = 0;
  let rotated = false;
  let draftAngle: number | undefined;
  function setAngle(value: number) {
    angle = value;
    slider.value = String(Math.round((value * 180) / Math.PI));
    degrees.textContent = slider.value + "°";
  }
  function rotate(value: number) {
    if (!idea) return;
    setAngle((value * Math.PI) / 180);
    rotated = true;
    pos ??= selected?.body.translation() ?? { x: 500, y: 200 };
    if (planned) plan(planned);
    else if (selected) say("Apply to turn in place or click an open spot to move it. Esc cancels.");
    else say("Pick an open spot for the tilted creation. Fixed objects keep this angle.");
  }
  slider.oninput = () => rotate(slider.valueAsNumber);
  function nudge(sign: number) {
    const value = slider.valueAsNumber + sign * 15;
    rotate(value > 180 ? value - 360 : value < -180 ? value + 360 : value);
  }
  function unpin() {
    if (planned) button("next").textContent = "Start · 20s";
    planned = undefined;
  }
  const zoneHint =
    "Place or edit entirely outside the stripes. Moving creations can travel through.";
  function plan(at: Point) {
    if (!idea) return;
    unpin();
    if (scene.blocked(idea, at, angle)) return say(zoneHint);
    if (!scene.fits(idea, at, undefined, angle)) {
      say("Needs open space. Choose another spot or start and place it during the run.");
      return;
    }
    planned = at;
    aim.hidden = true;
    button("next").textContent = "Drop & start · 20s";
    say(
      `Your ${idea.name} will drop at the start. Pick another spot to move it or press Esc to clear.`,
    );
  }
  let selected: Prop | undefined;
  let route: { start?: Point; parcel?: boolean; zone?: boolean } | undefined;
  let jump = 0,
    dropPressed = false,
    stickDown = false,
    stickUp = false;
  let focusObject: Prop | undefined;
  const padButtons = document.querySelector<HTMLElement>(".pad")!;
  const actions = document.getElementById("actions")!;
  const nearby = button("nearby");
  const take = button("take"),
    use = button("use");
  const controls = "Arrows or WASD · Up jumps · Down drops · F carry · E use";
  const hint = `${controls} · Click a creation to edit.`;
  const editing =
    "Type an adjective or replace the whole phrase · Enter applies · Click moves · Esc cancels";
  const say = (text: string) => {
    if (status.textContent !== text) status.textContent = text;
  };
  say(`${controls} · Enter to write · Click to drop or edit.`);
  const recent = document.getElementById("recent")!;
  const phrases: string[] = [];
  function recall(index: number) {
    const name = phrases[index];
    if (!name || !button("again").hidden) return;
    clearDraft();
    input.value = name;
    prepare();
  }
  function remember(name: string) {
    turns.tried(name);
    const previous = phrases.indexOf(name);
    if (previous === 0) return;
    if (previous > 0) phrases.splice(previous, 1);
    phrases.unshift(name);
    if (phrases.length > 3) phrases.pop();
    showRecent();
  }
  function showRecent() {
    recent.replaceChildren();
    for (const [index, phrase] of phrases.entries()) {
      const reuse = document.createElement("button");
      reuse.type = "button";
      reuse.textContent = `${index + 1} · ${phrase}`;
      reuse.title = `Reuse ${phrase} (key ${index + 1} or cycle with shoulder buttons)`;
      reuse.setAttribute("aria-keyshortcuts", String(index + 1));
      reuse.onclick = () => recall(index);
      recent.append(reuse);
    }
  }
  const modifiers = document.getElementById("modifiers")!;
  function showModifiers(prop: Prop) {
    modifiers.replaceChildren();
    const move = document.createElement("button");
    move.type = "button";
    move.textContent = "Move";
    move.onclick = () => {
      if (selected !== prop) return;
      prepare();
      if (!idea) return;
      move.textContent = "Moving";
      move.setAttribute("aria-pressed", "true");
      pos = prop.body.translation();
      say("Choose an open spot to move this object. Esc cancels.");
    };
    modifiers.append(move);
    if (turns.building) {
      const protect = document.createElement("button");
      protect.type = "button";
      protect.textContent =
        scene.protectedObject === prop
          ? "Stop protecting"
          : scene.protectedObject
            ? "Protect this instead"
            : "Protect this";
      protect.onclick = () => {
        if (selected !== prop) return;
        recordEdit();
        scene.protectedObject = scene.protectedObject === prop ? undefined : prop;
        clearDraft(
          scene.protectedObject
            ? `Keep the ${prop.name} intact. Losing it forces a retry while the clock runs.`
            : "Protection removed.",
        );
      };
      modifiers.append(protect);
      if (prop.handling === "carry" && prop !== scene.flagCarrier) {
        const carry = document.createElement("button");
        carry.type = "button";
        carry.textContent =
          scene.requiredCargo === prop
            ? "Remove carry rule"
            : scene.requiredCargo
              ? "Carry this instead"
              : "Carry to finish";
        carry.onclick = () => {
          if (selected !== prop || prop.handling !== "carry") return;
          recordEdit();
          scene.requiredCargo = scene.requiredCargo === prop ? undefined : prop;
          if (scene.requiredCargo) turns.stopMotion(true);
          clearDraft(
            scene.requiredCargo
              ? `Both players must finish holding this ${prop.word}. Move near it and press F to pick it up.`
              : "Carry rule removed.",
          );
        };
        modifiers.append(carry);
      }
    }
    const task = flagTask(prop);
    if (turns.building && task) {
      const lock = document.createElement("button");
      lock.type = "button";
      lock.textContent =
        scene.flagSwitch === prop
          ? "Unlink flag"
          : task === "Activate"
            ? "Lock flag to this switch"
            : task + " to unlock flag";
      lock.onclick = () => {
        if (selected !== prop || flagTask(prop) !== task) return;
        recordEdit();
        scene.flagSwitch = !scene.secondTask && scene.flagSwitch === prop ? undefined : prop;
        if (scene.flagSwitch) turns.stopMotion(true);
        clearDraft(
          scene.flagSwitch
            ? `${task} the marked ${prop.word} to unlock the flag. ${scene.protectedObject === prop ? "Keep it intact." : "Breaking it also works."}`
            : "Flag unlocked.",
        );
      };
      const finish = document.createElement("button");
      finish.type = "button";
      finish.textContent =
        scene.taskFinish && scene.flagSwitch === prop ? "Restore flag finish" : "Finish on task";
      finish.onclick = () => {
        if (selected !== prop || flagTask(prop) !== task) return;
        const enable = !!scene.secondTask || !scene.taskFinish || scene.flagSwitch !== prop;
        recordEdit();
        scene.flagSwitch = prop;
        scene.taskFinish = enable;
        turns.stopMotion(true);
        clearDraft(
          enable
            ? `${task} the ${prop.word}${scene.parcel ? " and collect the parcel" : ""} to win. Destroying it first forces a retry.`
            : "Complete the task, then reach the flag.",
        );
      };
      if (scene.taskFinish && !scene.pending(prop) && !scene.secondTask) {
        const add = document.createElement("button");
        add.type = "button";
        add.textContent = "Add second goal";
        add.onclick = () => {
          if (selected !== prop || flagTask(prop) !== task) return;
          recordEdit();
          scene.secondTask = prop;
          turns.stopMotion(true);
          clearDraft("Complete both tasks in either order.");
        };
        modifiers.append(add);
      }
      if (scene.secondTask) {
        lock.textContent = "Replace both goals with flag challenge";
        finish.textContent = "Use only this task";
      }
      modifiers.append(lock, finish);
    }
    if (!prop.modifiers.length) return;
    modifiers.append("Remove an adjective");
    for (const word of prop.modifiers) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", "Remove adjective " + word);
      remove.textContent = word + " ×";
      remove.onclick = () => {
        if (selected !== prop || !prop.modifiers.includes(word)) return;
        const rest = prop.modifiers.filter((w) => w !== word);
        // An article keeps dual-use nouns like "light" from becoming an adjective edit.
        input.value = rest.length ? [...rest, prop.word].join(" ") : "a " + prop.word;
        modifiers.replaceChildren();
        clearMatches();
        input.form!.requestSubmit();
      };
      modifiers.append(remove);
    }
  }
  function clearDraft(message?: string) {
    asTask = false;
    focusObject = undefined;
    modifiers.replaceChildren();
    unpin();
    dismissWheel();
    aim.hidden = true;
    clearMatches();
    route = undefined;
    selected = undefined;
    rotated = false;
    draftAngle = undefined;
    setAngle(0);
    idea = undefined;
    input.value = "";
    input.blur();
    button("make").textContent = input.closest(".planning") ? "Prepare" : "Create";
    button("undo").textContent = "Undo";
    say(
      message ??
        (turns.building
          ? "Type another creation or lock in your challenge. You’ll try it first."
          : hint),
    );
  }
  function beginRun(): boolean {
    if (input.value.trim()) {
      prepare();
      if (!idea) return false;
    }
    const opening = idea;
    const at = planned;
    const openingAngle = angle;
    if (opening && at && scene.blocked(opening, at, openingAngle)) {
      unpin();
      say(zoneHint);
      return false;
    }
    if (opening && at && !scene.fits(opening, at, undefined, openingAngle)) {
      unpin();
      say("Choose an open spot for your creation.");
      return false;
    }
    keys.clear();
    jump = 0;
    clearDraft(
      opening ? `Place your ${opening.name}. Esc cancels.` : `${controls} · Enter to write`,
    );
    button("make").textContent = "Create";
    if (opening && at) {
      scene.drop(opening, at, openingAngle);
      playNote(opening);
      remember(opening.name);
      say(placementHint(opening) ?? controls);
    } else if (opening) {
      draftAngle = opening.initialAngle;
      setAngle(openingAngle);
      idea = opening;
      input.value = opening.name;
    }
    return true;
  }
  // Only makers can rewind the scene. The turn deadline lives outside these snapshots.
  type Restore = { layout: ReturnType<typeof scene.freeze>; paused?: boolean };
  const undo: Restore[] = [],
    redo: Restore[] = [];
  function snapshot() {
    return turns.building ? { layout: scene.freeze() } : undefined;
  }
  function recordEdit(previous: Restore | undefined = snapshot()) {
    if (!previous) return;
    undo.push(previous);
    if (undo.length > 32) undo.shift();
    redo.length = 0;
    button("redo").hidden = true;
  }
  function rewind(back: boolean) {
    if (!turns.building) return;
    const restore = (back ? undo : redo).pop();
    if (!restore) return;
    const motion = restore.paused !== undefined;
    (back ? redo : undo).push({
      layout: scene.freeze(),
      paused: motion ? turns.motionStopped : undefined,
    });
    restore.layout();
    if (restore.paused !== undefined) {
      turns.stopMotion(restore.paused);
      clearDraft(back ? "Back to the paused setup." : "Restored the result of the motion.");
      return;
    }
    clearDraft(back ? "Undid your last change." : "Restored your change.");
  }
  const turns = localTurns(
    scene,
    (message, preserveEdits, picks = []) => {
      keys.clear();
      dropPressed = false;
      jump = 0;
      if (!preserveEdits) {
        undo.length = 0;
        redo.length = 0;
        phrases.splice(0, phrases.length, ...picks);
        showRecent();
      }
      clearDraft(message);
    },
    beginRun,
    () => recordEdit({ layout: scene.freeze(), paused: true }),
    () => recordEdit(),
  );
  button("limit").onclick = () => {
    recordEdit();
    scene.singleCreation = !scene.singleCreation;
    clearDraft(
      scene.singleCreation
        ? "Each runner can keep one creation in play. Edit it or remove it to try another."
        : "Both runners can combine multiple creations.",
    );
  };
  button("zone").onclick = () => {
    if (route?.zone) return clearDraft();
    if (scene.zoneLeft !== undefined) {
      recordEdit();
      scene.zoneLeft = undefined;
      return clearDraft("No-build zone removed.");
    }
    clearDraft("Click to center the stripes. Both runners must create and edit outside them.");
    route = { zone: true };
  };
  button("parcel").onclick = () => {
    if (route?.parcel) return clearDraft();
    if (scene.parcel) {
      recordEdit();
      scene.setParcel();
      return clearDraft("Parcel removed. The other objectives still apply.");
    }
    clearDraft(
      "Tap a creation to carry the parcel, or place it in open space. Both players must collect it.",
    );
    route = { parcel: true };
  };
  button("route").onclick = () => {
    if (route) return clearDraft();
    clearDraft(
      scene.secondTask
        ? "Setting a flag replaces the second goal. Place the courier above either bank. Esc cancels."
        : "Place the courier above either bank. Placing a flag sets a flag finish. Esc cancels.",
    );
    route = {};
  };
  function prepare() {
    route = undefined;
    if ((turns.paused && !turns.inspecting) || !button("again").hidden) return;
    try {
      if (!highlighted && matches.querySelector(".meaning")) {
        idea = undefined;
        input.focus();
        moveHighlight(1);
        say("Choose a meaning. Use ↑ or ↓ and Enter, or tap a picture.");
        return;
      }
      if (highlighted) {
        input.value = highlighted.value;
        if (input.value.endsWith(" ")) {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
          input.dispatchEvent(new Event("input"));
          say("Add another adjective or type a noun.");
          return;
        }
      }
      idea = parse(input.value, selected);
      // Preparation can repeat on placement and handoff. Only a changed preset
      // should override a manual tilt or a moving body's actual orientation.
      if (idea.initialAngle !== draftAngle) {
        draftAngle = idea.initialAngle;
        setAngle(draftAngle ?? 0);
        rotated = true;
      }
      clearMatches();
      input.blur();
      pos = undefined;
      if (turns.inspecting) {
        say(
          idea.cuts
            ? `${idea.name} ready. Inspect objects to check what it can cut, then tap a drop point.`
            : `${idea.name} ready. Tap a spot to drop it at the start, or place it during the run.`,
        );
        button("next").focus({ preventScroll: true });
        return;
      }
      say(
        selected
          ? editing
          : idea.plural
            ? `One object per drop. Click to place one of your ${idea.name}. Esc cancels.`
            : `Click to drop your ${idea.name}. Esc cancels.`,
      );
    } catch (e) {
      idea = undefined;
      input.focus();
      if (e instanceof UnknownWord) {
        input.setSelectionRange(e.start, e.end);
        input.setAttribute("aria-invalid", "true");
        say(
          matches.childElementCount
            ? `${e.message} Type a replacement or pick a suggestion with ↑ / ↓ and Enter.`
            : `${e.message} Type over the selection to try another word.`,
        );
      } else say((e as Error).message);
    }
  }
  document.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault();
    prepare();
    if (selected && idea) {
      if (scene.classTaken(idea, selected))
        return say("Item class already used. Choose a different item.");
      const previous = snapshot();
      if (
        scene.blocked(idea, selected.body.translation(), rotated ? angle : selected.body.rotation())
      )
        return say(zoneHint);
      const changed = rotated || selected.name !== idea.name;
      const updated = idea.name;
      const carrier = scene.props.find((p) => p.grip?.cargo === selected?.body.handle);
      if (
        scene.edit(
          selected,
          idea,
          rotated ? selected.body.translation() : undefined,
          rotated ? angle : undefined,
        )
      ) {
        if (changed) recordEdit(previous);
        playNote(idea);
        remember(updated);
        clearDraft(
          carrier && !carrier.grip
            ? `The ${carrier.name} let go of the ${updated}.`
            : `Now a ${updated}. Click to edit again.`,
        );
      } else {
        say("Not enough room. Change the words or click an open space.");
        input.focus();
      }
    }
  };
  input.oninput = () => {
    asTask = false;
    focusObject = undefined;
    modifiers.replaceChildren();
    unpin();
    idea = undefined;
    if (input.hasAttribute("aria-invalid"))
      say(
        turns.inspecting
          ? "Prepare your first creation or start when ready."
          : "Press Enter to try your phrase.",
      );
    clearMatches();
    const senses = meanings(input.value, selected);
    const choices = senses.length
      ? senses.map((s) => s.idea.name)
      : suggestions(input.value, !!selected);
    for (const [index, name] of choices.entries()) {
      const choice = document.createElement("button");
      choice.type = "button";
      choice.tabIndex = -1;
      choice.id = "match-" + matches.childElementCount;
      choice.setAttribute("role", "option");
      choice.setAttribute("aria-selected", "false");
      choice.value = senses.length && selected && name === "glass" ? "a glass" : name;
      choice.textContent = name.endsWith(" ") ? name + "…" : name;
      const sense = senses[index];
      if (sense) {
        const icon = document.createElement("canvas");
        icon.width = icon.height = 88;
        painter(icon.getContext("2d")!).icon(sense.idea);
        const picture = document.createElement("img");
        picture.alt = "";
        picture.src = icon.toDataURL();
        choice.className = "meaning";
        choice.textContent = name + " · " + sense.label;
        choice.prepend(picture);
      }
      choice.onclick = () => {
        highlighted = choice;
        input.value = choice.value;
        input.form!.requestSubmit();
      };
      matches.append(choice);
    }
    if (matches.childElementCount) input.setAttribute("aria-expanded", "true");
    if (selected) say(editing);
  };
  input.onfocus = () => {
    route = undefined;
    keys.clear();
    jump = 0;
    input.select();
  };
  for (const example of document.querySelectorAll<HTMLButtonElement>(
    "#examples button:not(#route):not(#parcel):not(#limit):not(#zone):not(#makeTask)",
  )) {
    example.onclick = () => {
      clearDraft();
      input.value = example.textContent;
      prepare();
    };
  }
  const starters = document.getElementById("starters")!;
  const starterPrompt = document.createElement("span");
  starters.append(starterPrompt);
  function canPair() {
    return scene.taskFinish && !!scene.flagSwitch && !scene.secondTask;
  }
  function chooseTask(enable: boolean) {
    if (!turns.building || !idea || selected) return;
    const task = flagTask(idea);
    if (!task) return;
    asTask = enable;
    say(
      enable
        ? `Place your ${idea.name}. Both players must ${task.toLowerCase()} the ${idea.word}. Esc cancels.`
        : `Place your ${idea.name} without changing the goal.`,
    );
  }
  const makeTask = button("makeTask");
  makeTask.onclick = () => chooseTask(!asTask);
  for (const [label, phrase] of [
    ["Wake a dog", "fixed sleeping dog"],
    ["Feed a cat", "fixed hungry cat"],
    ["Grow an oak", "fixed acorn"],
    ["Cook bread", "fixed bread"],
    ["Paint a crate", "fixed unpainted crate"],
    ["Load an abacus", "abacus"],
  ]) {
    const start = document.createElement("button");
    start.type = "button";
    start.textContent = label;
    start.title = "Place " + phrase + " as the goal";
    start.onclick = () => {
      clearDraft();
      input.value = phrase;
      prepare();
      chooseTask(true);
    };
    starters.append(start);
  }
  function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (1000 * (e.clientX - rect.left)) / rect.width,
      y: (480 * (e.clientY - rect.top)) / rect.height,
    };
  }
  let drag: { id: number; start: Point; object: Prop } | undefined;
  canvas.onpointermove = (e) => {
    pos = point(e);
  };
  canvas.onpointercancel = () => {
    drag = undefined;
  };
  canvas.onpointerup = (e) => {
    const active = drag;
    if (!active || active.id !== e.pointerId) return;
    drag = undefined;
    const at = point(e);
    if (
      turns.paused ||
      active.object !== selected ||
      !scene.props.includes(active.object) ||
      Math.hypot(at.x - active.start.x, at.y - active.start.y) < 9
    )
      return;
    interact(at);
  };
  canvas.onpointerleave = () => {
    pos = undefined;
  };
  canvas.onpointerdown = (e) => {
    if (turns.inspecting) {
      e.preventDefault();
      const at = point(e);
      if (idea) return plan(at);
      const prop = scene.props.find((p) => p.body.collider(0).containsPoint(at));
      if (prop) turns.inspect(prop);
      return;
    }
    if (turns.paused || !button("again").hidden) return;
    // Keep the canvas from taking focus back after we select the words for editing.
    e.preventDefault();
    const start = point(e);
    const picking = !selected && !idea && !route && !input.value.trim();
    interact(start);
    if (picking && selected) {
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, start, object: selected };
    }
  };
  function interact(at: Point) {
    if (route?.zone) {
      recordEdit();
      scene.zoneLeft = scene.zoneStart(at.x);
      return clearDraft(
        "Runners must create outside the stripes. Try rolling or blowing objects in.",
      );
    }
    if (route?.parcel) {
      const carrier = scene.carrierAt(at);
      if (!carrier && (at.x < 20 || at.x > 980 || at.y < 28 || at.y > 296))
        return say("Place the parcel above ground and inside the scene.");
      recordEdit();
      scene.setParcel(at, carrier);
      if (carrier)
        return clearDraft(
          `The ${carrier.name} carries the parcel. Catch it to complete the delivery.`,
        );
      return clearDraft("Both players must collect the parcel to win. Add a creation or lock in.");
    }
    if (route) {
      const carrier = route.start ? scene.carrierAt(at) : undefined;
      if (carrier && carrier === scene.requiredCargo)
        return say("Choose a separate flag or remove the carry rule.");
      const marker = carrier ? scene.flagSpot(carrier) : at;
      const error = scene.routeError(marker, route.start, carrier);
      if (error) return say(error);
      if (!route.start) {
        route.start = at;
        say("Place the flag in open space or tap a creation to carry it.");
      } else {
        const blocked = scene.routeError(route.start);
        if (blocked) {
          route.start = undefined;
          return say("The start is blocked. Choose a new start.");
        }
        recordEdit();
        scene.setRoute(route.start, marker, carrier);
        clearDraft(
          carrier
            ? `The flag follows the ${carrier.name}. If it disappears, the flag returns here.`
            : "Route set. Add creations for both players to face.",
        );
      }
      return;
    }
    if (selected) {
      prepare();
      if (!idea) return;
      if (scene.classTaken(idea, selected))
        return say("Item class already used. Choose a different item.");
      const previous = snapshot();
      if (scene.blocked(idea, at, angle)) return say(zoneHint);
      if (!scene.edit(selected, idea, at, angle))
        return say("Needs open space. Esc keeps the original.");
      recordEdit(previous);
      playNote(idea);
      remember(idea.name);
      clearDraft();
      return;
    }
    if (!idea && input.value.trim()) prepare();
    pos = at;
    if (idea) {
      if (scene.classTaken(idea)) return say("Item class already used. Choose a different item.");
      if (turns.atLimit)
        return say("One at a time. Undo removes your creation. Esc lets you select and edit it.");
      if (scene.blocked(idea, pos, angle)) return say(zoneHint);
      if (!scene.fits(idea, pos, undefined, angle))
        return say("Needs open space. Try dropping it from higher up.");
      if (turns.building && scene.props.length >= 12)
        return say("12 maker objects in play. Leave room for both players to invent.");
      if (scene.props.length >= 20) return say("20 objects in play. Undo or reset to make room.");
      recordEdit();
      scene.drop(idea, pos, angle);
      playNote(idea);
      remember(idea.name);
      const task = turns.building && asTask && flagTask(idea);
      if (task) {
        if (canPair()) {
          scene.secondTask = scene.props.at(-1);
          turns.stopMotion(true);
          return clearDraft(
            "Complete both tasks in either order. Try the challenge or lock it in.",
          );
        }
        scene.flagSwitch = scene.props.at(-1);
        scene.taskFinish = true;
        turns.stopMotion(true);
        return clearDraft(
          `${task} the ${idea.word}${scene.parcel ? " and collect the parcel" : ""} to win. Add obstacles, try the challenge or lock it in.`,
        );
      }
      const revealed =
        idea.opacity && idea.beam
          ? scene.traceBeam(scene.props.at(-1)!, pos, angle).revealed
          : undefined;
      clearDraft(
        revealed?.size
          ? "Revealed " + new Intl.ListFormat("en").format([...revealed].map((p) => p.name)) + "."
          : turns.building && flagTask(idea)
            ? "Select it to set a task. " + (placementHint(idea) ?? "")
            : placementHint(idea),
      );
    } else if (!input.value.trim()) {
      selected = scene.props.find((item) => item.body.collider(0).containsPoint(pos!));
      if (!selected) return clearDraft();
      if (!turns.editable(selected) || scene.held() === selected) {
        const target = selected;
        clearDraft(
          scene.reachable(target)
            ? objectHint(target)
            : "Move closer to interact with the " + target.word + ".",
        );
        focusObject = target;
        return;
      }
      input.value = selected.name;
      showModifiers(selected);
      draftAngle = selected.initialAngle;
      setAngle(selected.body.rotation());
      idea = selected;
      pos = undefined;
      button("make").textContent = "Apply";
      button("undo").textContent = "Remove";
      input.focus();
      say(editing);
    }
  }
  button("undo").onclick = () => {
    if (turns.building && !selected) return rewind(true);
    const replacing = turns.atLimit && !selected && idea;
    const last = selected ?? scene.props.findLast(turns.editable);
    if (last) {
      recordEdit();
      scene.remove(last);
      if (replacing) return say(`Place your ${replacing.name}. Esc cancels.`);
    }
    clearDraft();
  };
  button("redo").onclick = () => rewind(false);
  button("again").onclick = button("reset").onclick = () => {
    recordEdit();
    turns.retry();
    keys.clear();
    jump = 0;
    button("again").hidden = true;
    clearDraft(`${controls} · Try long, floating, heavy or bouncy.`);
  };
  function objectHint(item: Prop) {
    const move =
      item.handling === "anchored"
        ? "Anchored"
        : item.handling === "push"
          ? "Push by walking into it"
          : "F to pick up";
    return item.name + " - " + move + (item.trigger ? " - E to toggle" : "");
  }
  // Keep the target on the same object while it remains in reach. The held
  // object always owns Drop, independently of the selected activation target.
  let actionTarget: Prop | undefined;
  let choices: Prop[] = [];
  function cycleTarget(step: number) {
    if (!canAct() || selected || choices.length < 2) return;
    const index = choices.indexOf(actionTarget!);
    focusObject = choices[(index + step + choices.length) % choices.length];
    showActions();
  }
  nearby.onclick = () => cycleTarget(1);
  function nearbyObjects(carried?: Prop) {
    const objects = scene.props.filter(
      (item) =>
        (item === carried || item.trigger || (!carried && item.handling === "carry")) &&
        scene.reachable(item),
    );
    if (focusObject && !objects.includes(focusObject)) focusObject = undefined;
    return objects;
  }
  function preferred(objects: Prop[], carried?: Prop) {
    if (selected || focusObject) return selected ?? focusObject;
    if (carried?.trigger) return carried;
    if (!carried && scene.requiredCargo && objects.includes(scene.requiredCargo))
      return scene.requiredCargo;
    const p = scene.hero.translation();
    let closest: Prop | undefined,
      best = Infinity;
    for (const item of objects) {
      if (item === carried) continue;
      const at = item.body.translation(),
        distance = Math.hypot(at.x - p.x, at.y - p.y);
      if (distance < best) {
        closest = item;
        best = distance;
      }
    }
    return closest ?? carried;
  }
  function canAct() {
    return !turns.paused && !turns.building && !scene.lostObject && button("again").hidden;
  }
  function showActions() {
    const visible = canAct();
    padButtons.hidden = actions.hidden = !visible;
    if (!visible) {
      choices = [];
      actionTarget = undefined;
      return;
    }
    const carried = scene.held();
    choices = nearbyObjects(carried);
    const target = preferred(choices, carried);
    actionTarget = target;
    const close = target && (choices.includes(target) || scene.reachable(target));
    const switching = !selected && choices.length > 1;
    const label = target
      ? (target === carried ? "Holding " : "") +
        (target === scene.requiredCargo ? (target === carried ? "marked " : "Marked ") : "") +
        target.word +
        (close ? "" : " - move closer") +
        (switching ? ` · ${choices.indexOf(target) + 1}/${choices.length} · Next (R)` : "")
      : scene.standing
        ? "On " + scene.standing.word + " · Down to drop"
        : "Move near an object";
    if (nearby.disabled === switching) nearby.disabled = !switching;
    if (nearby.textContent !== label) nearby.textContent = label;
    const takeLabel = carried ? "Drop " + carried.word : "Pick up";
    if (take.textContent !== takeLabel) take.textContent = takeLabel;
    take.disabled =
      !carried && !(close && target.handling === "carry" && !target.burning && !target.grip);
    use.disabled = !close || !target?.trigger || !!target?.locked;
    const useLabel = target?.locked
      ? "Locked"
      : !target?.trigger || target.switchedOff
        ? "Activate"
        : "Turn off";
    if (use.textContent !== useLabel) use.textContent = useLabel;
  }
  take.onclick = () => {
    if (!canAct()) return;
    const carried = scene.held(),
      item = actionTarget;
    if (carried) {
      turns.action("Dropped " + carried.word);
      scene.letGo();
      clearDraft("Dropped " + carried.name + ".");
    } else if (item && scene.pickUp(item)) {
      turns.action("Picked up " + item.word);
      clearDraft("Carrying " + item.name + ". Walk or jump, then press F to drop.");
    } else say("Stand beside a loose, light object with room to lift it.");
  };
  use.onclick = () => {
    const item = actionTarget;
    if (!canAct() || !item) return;
    try {
      if (!scene.activate(item)) return say("Stand closer to a device to activate it.");
      turns.action((item.switchedOff ? "Switched off " : "Activated ") + item.word);
      playNote(item);
      clearDraft(
        item.word +
          (item.switchedOff
            ? " switched off."
            : item.needsPower && !item.energized
              ? " switched on. Needs power."
              : " activated."),
      );
      focusObject = item;
    } catch (error) {
      say((error as Error).message);
    }
  };
  function press(key: string) {
    if (key === " " || key === "w" || key === "arrowup") jump = 14;
    if (key === "s" || key === "arrowdown") {
      dropPressed = true;
      jump = 0;
    }
    keys.add(key);
  }
  const notes = document.querySelector<HTMLDialogElement>("#notes")!;
  window.onkeydown = (e) => {
    if (
      notes.open ||
      (e.target instanceof Node && modifiers.contains(e.target) && e.key !== "Escape")
    )
      return;
    if (e.isComposing || e.target === document.getElementById("manualLink")) return;
    if (e.target === slider && e.key.startsWith("Arrow")) return;
    if (
      turns.building &&
      e.target !== input &&
      (e.ctrlKey || e.metaKey) &&
      !e.altKey &&
      /^[zy]$/i.test(e.key)
    ) {
      e.preventDefault();
      if (!e.repeat) rewind(e.key.toLowerCase() === "z" && !e.shiftKey);
      return;
    }
    if (
      idea &&
      e.target !== input &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey &&
      /^[qe]$/i.test(e.key)
    ) {
      e.preventDefault();
      nudge(e.key.toLowerCase() === "q" ? -1 : 1);
      return;
    }
    if (
      e.target === input &&
      matches.childElementCount &&
      (e.key === "ArrowDown" || e.key === "ArrowUp")
    ) {
      e.preventDefault();
      moveHighlight(e.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (turns.paused) {
      if (turns.inspecting && e.key === "Escape") {
        clearDraft("Opening phrase cleared. Start when ready.");
        button("next").focus({ preventScroll: true });
      }
      if (e.target !== input && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        turns.cycle(e.key === "ArrowLeft" ? -1 : 1);
      }
      return;
    }
    if (e.key === "Escape") {
      clearDraft();
      return;
    }
    if (e.target === input || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^[123]$/.test(e.key) && !e.repeat) {
      recall(Number(e.key) - 1);
      return;
    }
    if (e.key === "Enter" && e.target === document.body && button("again").hidden) {
      e.preventDefault();
      input.focus();
      return;
    }
    const k = e.key.toLowerCase();
    if (!e.repeat && k === "r" && canAct()) {
      cycleTarget(e.shiftKey ? -1 : 1);
      return;
    }
    if (!e.repeat && (k === "f" || k === "e") && canAct()) {
      (k === "f" ? take : use).click();
      return;
    }
    if (["a", "d", "w", "s", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      e.preventDefault();
      if (!e.repeat) press(k);
    }
  };
  window.onkeyup = (e) => {
    keys.delete(e.key.toLowerCase());
  };
  window.onblur = () => {
    dropPressed = false;
    keys.clear();
    jump = 0;
  };
  for (const pad of document.querySelectorAll<HTMLButtonElement>("[data-key]")) {
    pad.onpointerdown = (e) => {
      e.preventDefault();
      input.blur();
      pad.setPointerCapture(e.pointerId);
      press(pad.dataset.key!);
    };
    pad.onlostpointercapture = () => keys.delete(pad.dataset.key!);
  }
  function showAim(at: Point) {
    pos = at;
    aim.style.left = at.x / 10 + "%";
    aim.style.top = at.y / 4.8 + "%";
    aim.hidden = false;
  }
  function gamepad(dt: number) {
    const pad = padControl.poll();
    if (notes.open) {
      if (pad?.pressed[1]) notes.close();
      return 0;
    }
    if (!pad) {
      stickDown = stickUp = false;
      if (writing) {
        dismissWheel();
        say("Continue typing or press Esc to cancel.");
      }
      aim.hidden = true;
      return 0;
    }
    const { pressed, x, y, rx, ry, dx } = pad;
    if (idea && !writing && (pressed[10] || pressed[11])) {
      nudge(pressed[10] ? -1 : 1);
      if (pos && !planned) showAim(pos);
      return 0;
    }
    if (turns.paused && !writing) {
      if (turns.inspecting && idea) {
        if (pressed[1]) {
          clearDraft("Opening cleared. Start when ready.");
          return 0;
        }
        if (rx || ry) {
          const from = planned ?? pos ?? { x: 500, y: 220 };
          unpin();
          showAim({
            x: Math.max(0, Math.min(1000, from.x + rx * dt * 510)),
            y: Math.max(0, Math.min(480, from.y + ry * dt * 510)),
          });
          say("Bottom button sets the drop point. Right cancels.");
        }
        if (pressed[0] && !aim.hidden && pos) {
          plan(pos);
          if (planned) say("Bottom button starts with your creation. Right cancels.");
          return 0;
        }
      }
      if (pressed[0]) {
        button("next").click();
        if (!turns.paused && idea) showAim({ x: 500, y: 220 });
        if (turns.inspecting && document.activeElement === input) writing = true;
      } else if (turns.inspecting && (pressed[15] || pressed[3])) {
        writing = true;
        input.focus();
        say("Shoulders erase / space · Right stick picks a word · Start confirms · Select cancels");
      } else if (pressed[4] || pressed[5]) turns.cycle(pressed[4] ? -1 : 1);
      else if (pressed[14] || pressed[15]) turns.toggleEnding(pressed[14] ? 0 : 1);
      else if (pressed[1] && !button("practice").hidden) button("practice").click();
      else if (pressed[3] && !button("paths").hidden) button("paths").click();
      else if (pressed[2] && !button("remix").hidden) button("remix").click();
      return 0;
    }
    if (!button("again").hidden) {
      if (pressed[0]) button("again").click();
      else if (pressed[7] && !button("advance").hidden) button("advance").click();
      return 0;
    }
    if (writing) {
      if (Math.abs(rx) < 0.25) stickReady = true;
      else if (stickReady && Math.abs(rx) > 0.6) {
        stickReady = false;
        moveHighlight(Math.sign(rx));
      }
      if (pressed[6] && selected) {
        button("undo").click();
        return 0;
      }
      if (pressed[7] && selected) {
        const at = selected.body.translation();
        prepare();
        if (idea) {
          dismissWheel();
          showAim(at);
          say("Right stick moves · Bottom places · Right cancels");
        }
        return 0;
      }
      if (pressed[8]) clearDraft(padHint);
      else if (pressed[9]) {
        dismissWheel();
        if (selected) input.form!.requestSubmit();
        else prepare();
        if (idea && turns.inspecting) {
          say("Right stick aims a starting drop. Bottom button starts without a drop.");
        } else if (idea) {
          showAim({ x: 500, y: 220 });
          say("Right stick aims · Bottom places · Right cancels");
        } else if (document.activeElement === input) writing = true;
      } else padControl.write(pad);
      return 0;
    }
    if (canAct()) {
      if (pressed[10]) cycleTarget(1);
      if (pressed[6]) take.click();
      if (pressed[11]) use.click();
      if (pressed[12] || (y < -0.65 && !stickUp)) jump = 14;
      if ((pressed[13] || y > 0.65) && !stickDown) dropPressed = true;
      stickUp = y < -0.65;
      stickDown = y > 0.65 || pad.dy > 0;
    }
    if (pressed[8]) {
      button("mode").click();
      return 0;
    }
    if (pressed[7] && !button("advance").hidden) {
      button("advance").click();
      return 0;
    }
    if (pressed[1]) {
      clearDraft(padHint);
      return 0;
    }
    if (turns.building && pressed[11] && !idea) {
      button("limit").click();
      return 0;
    }
    if (turns.building && pressed[13]) {
      button("motion").click();
      return 0;
    }
    if (turns.building && pressed[14]) {
      button("parcel").click();
      if (route) showAim({ x: 500, y: 145 });
      return 0;
    }
    if (turns.building && pressed[12]) {
      button("route").click();
      if (route) showAim({ x: 135, y: 260 });
      return 0;
    }
    if (pressed[15] || pressed[3]) {
      writing = true;
      input.focus();
      aim.hidden = true;
      say("Shoulders erase / space · Right stick picks a word · Start confirms · Select cancels");
      return 0;
    }
    if (document.activeElement === input) return 0;
    if (phrases.length && (pressed[4] || pressed[5])) {
      const current = phrases.indexOf(input.value);
      const index =
        current < 0 ? 0 : (current + (pressed[4] ? -1 : 1) + phrases.length) % phrases.length;
      const at = pos ?? { x: 500, y: 220 };
      recall(index);
      showAim(at);
      say(`${input.value} ready. Shoulders cycle recent creations. Bottom button places.`);
      return 0;
    }
    if (turns.building && pressed[6]) {
      rewind(false);
      return 0;
    }
    if (pressed[2]) {
      button("undo").click();
      return 0;
    }
    if (pressed[9]) {
      button("reset").click();
      return 0;
    }
    if (rx || ry) {
      const from = pos ?? { x: 500, y: 220 };
      showAim({
        x: Math.max(0, Math.min(1000, from.x + rx * dt * 510)),
        y: Math.max(0, Math.min(480, from.y + ry * dt * 510)),
      });
      if (!route) say("Bottom button places or edits · Right cancels · Left undoes");
    }
    if (pressed[0]) {
      if (!aim.hidden && pos) {
        interact(pos);
        if (selected) {
          writing = true;
          aim.hidden = true;
          say("Start applies · Left trigger removes · Right trigger moves · Select cancels");
        }
      } else jump = 14;
    }
    if (aim.hidden && (pressed[0] || Math.abs(x) > 0.4)) say(padHint);
    return dx || (Math.abs(x) > 0.4 ? Math.sign(x) : 0);
  }
  let last = performance.now(),
    banked = 0;
  const portrait = landscapePrompt(() => {
    keys.clear();
    jump = 0;
    dropPressed = false;
  });
  function animate(time: number) {
    if (portrait()) {
      turns.deferClock(Math.max(0, time - last));
      last = time;
      requestAnimationFrame(animate);
      return;
    }
    const dt = Math.min(0.05, (time - last) / 1000);
    turns.tick(time);
    const stick = gamepad(dt);
    banked = turns.paused || turns.motionStopped || scene.lostObject ? 0 : banked + dt;
    last = time;
    const direction =
      stick ||
      Number(keys.has("d") || keys.has("arrowright")) -
        Number(keys.has("a") || keys.has("arrowleft"));
    while (banked >= scene.dt) {
      const event = scene.step(
        direction,
        jump > 0,
        keys.has("s") || keys.has("arrowdown") || stickDown || dropPressed,
        dropPressed,
      );
      dropPressed = false;
      if (scene.stepping) jump = 0;
      if (scene.lostObject) {
        banked = 0;
        clearDraft(`Lost the ${scene.lostObject}. Try a different approach.`);
        turns.protectionFailed();
        break;
      }
      turns.track(event);
      if (selected && !scene.props.includes(selected))
        clearDraft("That creation is gone. Try another.");
      if (jump > 0) jump--;
      banked -= scene.dt;
      if (event === "burned") say("Too hot! Jump over the fire or cool it with ice.");
      if (typeof event === "object")
        say(`The ${event.tool} broke through the ${event.target} (${event.material}).`);
      if (event === "shattered") say("It shattered! Place it gently or make it sturdy.");
      if (event === "coated") say("Surface changed! Touch it with a sponge to clean it.");
      if (event === "cleared") say("The smoke cleared. Beams can pass again.");
      if (event === "dried") say("Dried out! The droplets are gone.");
      if (event === "washed") say("Clean again! The original surface is back.");
      if (event === "boiled")
        say("Ready! A whistling kettle wakes sleepers. Coffee wakes them by touch.");
      if (event === "matched")
        say("Color copied! It keeps the shade until it touches another color.");
      if (event === "painted") say("Paint transferred! Select the creation to see its new color.");
      if (event === "hatched") say("Hatched! The new creature keeps the original adjectives.");
      if (event === "crowded") say("Ready to hatch! Clear space around the shell.");
      if (event === "repaired") say("Repaired! The original settings are back.");
      if (event === "unlocked") say("Unlocked! The key can be used again.");
      if (event === "drank") say("Thirst quenched! Add thirsty to offer another drink.");
      if (event === "raised") say("Grown up! Select it to see the adult form.");
      if (event === "needsRoom") say("Make room to grow. The food is still here.");
      if (event === "fed") say("Fed! The food is gone. Add hungry to feed it again.");
      if (event === "cooked") say("Food is ready! Select it to see what you made.");
      if (event === "sprouted") say("It grew! Try landing on top.");
      if (event === "watered") say("Water put out the fire.");
      if (event === "quenched") say("The ice melted and put out the fire.");
      if (event === "splash") say("Back on the bank. Your creations stay in play.");
      if (event === "won") {
        if (turns.delivered()) {
          banked = 0;
          break;
        }
        button("again").textContent = "Delivered! Try another way ↻";
        button("again").hidden = false;
        clearDraft("You made it! Can you cross with a different idea?");
      }
    }
    if (selected && idea === selected && input.value !== selected.name) {
      // A spill or another interaction changed the selection before typing began.
      input.value = selected.name;
      showModifiers(selected);
    }
    if (!selected) {
      const label = turns.building && undo.at(-1)?.paused !== undefined ? "Undo motion" : "Undo";
      if (button("undo").textContent !== label) button("undo").textContent = label;
    }
    button("undo").disabled = turns.building
      ? !selected && !undo.length
      : !scene.props.some(turns.editable) || !button("again").hidden;
    button("redo").hidden = !turns.building || !redo.length || !!selected;
    starters.hidden =
      !turns.building || !!idea || !!route || (!!scene.props.length && !canPair()) || !!input.value;
    const prompt = canPair() ? "Add a second goal" : "Make a challenge";
    if (starterPrompt.textContent !== prompt) starterPrompt.textContent = prompt;
    const action = turns.building && idea && !selected ? flagTask(idea) : undefined;
    makeTask.hidden = !action;
    if (action && idea) {
      const text =
        (asTask
          ? "Goal · "
          : canPair()
            ? "Add second goal · "
            : scene.secondTask
              ? "Replace both goals · "
              : scene.flagSwitch
                ? "Replace goal · "
                : "Set goal · ") +
        action +
        " " +
        idea.word;
      if (makeTask.textContent !== text) makeTask.textContent = text;
      if (makeTask.getAttribute("aria-pressed") !== String(asTask))
        makeTask.setAttribute("aria-pressed", String(asTask));
    }
    const zone = button("zone");
    zone.hidden = !turns.building;
    const zoneLabel = route?.zone
      ? "Cancel zone"
      : scene.zoneLeft !== undefined
        ? "Remove zone"
        : "No-build zone";
    if (zone.textContent !== zoneLabel) zone.textContent = zoneLabel;
    const limit = button("limit");
    limit.hidden = !turns.building;
    if (limit.getAttribute("aria-pressed") !== String(scene.singleCreation)) {
      limit.setAttribute("aria-pressed", String(scene.singleCreation));
      limit.textContent = scene.singleCreation ? "One at a time ON" : "One at a time";
    }
    button("route").hidden = !turns.building;
    const parcel = button("parcel");
    parcel.hidden = !turns.building;
    const parcelLabel = route?.parcel
      ? "Cancel parcel"
      : scene.parcel
        ? "Remove parcel"
        : "Add parcel";
    if (parcel.textContent !== parcelLabel) parcel.textContent = parcelLabel;
    const routeLabel = route && !route.parcel ? "Cancel route" : "Set start & flag";
    if (button("route").textContent !== routeLabel) button("route").textContent = routeLabel;
    canvas.style.cursor = idea || route ? "crosshair" : "default";
    turns.preview(idea, planned);
    tilt.hidden = !idea;
    showActions();
    draw(scene, time, idea, planned ?? pos, selected, route, turns.inspected, angle);
    if (
      actionTarget &&
      !selected &&
      (focusObject || (choices.length > 1 && actionTarget.opacity > 0))
    ) {
      const p = actionTarget.body.translation();
      context.save();
      context.translate(p.x, p.y);
      context.rotate(actionTarget.body.rotation());
      const w = actionTarget.w + 10,
        h = actionTarget.h + 10;
      context.beginPath();
      context.roundRect(-w / 2, -h / 2, w, h, actionTarget.round ? w / 2 : 7);
      context.lineWidth = 5;
      context.strokeStyle = "#152e38";
      context.stroke();
      context.lineWidth = 3;
      context.strokeStyle = "#98f7cd";
      context.stroke();
      context.restore();
    }
    const paths = turns.comparison;
    if (paths) drawPaths(context, paths);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
