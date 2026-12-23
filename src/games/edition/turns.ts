import { makerScore } from "../../core/makerScore.ts";
import { type Paths, trace } from "./paths";

// Preserve module initialization order.

import { challengeLink, openChallenge } from "./challenge";
import {
  audibleAt,
  canCut,
  canTurn,
  flagTask,
  type Idea,
  keyFits,
  lockHint,
  outlet,
  type Point,
  type Prop,
  type river,
} from "./river";

type Outcome = "crossed" | "timed out" | "conceded";
type SavedRound = {
  layout: string;
  attempts: { outcome: Outcome; words: string[]; progress?: string }[];
};
declare const __BUILD__: { sha: string };

type Turn = "solo" | "build" | "pass" | "race" | "trial" | "practice" | "score";

export function localTurns(
  scene: ReturnType<typeof river>,
  clear: (message: string, preserveEdits?: boolean, picks?: string[]) => void,
  prepareRun: () => boolean,
  beforeResume: () => void,
  beforeRuleChange: () => void,
) {
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const mode = button("mode"),
    advance = button("advance"),
    motion = button("motion"),
    trial = button("trial"),
    reset = button("reset");
  const copy = button("copy");
  const manual = document.getElementById("manualLink") as HTMLInputElement;
  let link = "";
  copy.onclick = async () => {
    const current = link;
    try {
      await navigator.clipboard.writeText(current);
      if (!copy.hidden && link === current) copy.textContent = "Link copied!";
    } catch {
      if (copy.hidden || link !== current) return;
      manual.value = current;
      manual.hidden = false;
      manual.focus();
      manual.select();
      copy.textContent = "Select and copy the link above";
    }
  };
  const title = document.querySelector("header strong")!;
  const panel = document.getElementById("handoff")!;
  const report = panel.querySelector("strong")!;
  const detail = panel.querySelector("span")!;
  const next = button("next"),
    remix = button("remix");
  const inspectButton = button("inspect");
  let inspected: Prop | undefined;
  let opening: Idea | undefined;
  let planned: Point | undefined;
  function firstMove(actor: Idea, at: Point) {
    if (
      !canTurn(actor) ||
      actor.fixed ||
      !actor.speed ||
      actor.sleeping ||
      (actor.needsPower && !actor.energized)
    )
      return "";
    const { focus, fleeing, patrol, dx } = scene.pursuit(actor, at, opening, planned);
    if (!focus)
      return patrol
        ? actor.speed > 0
          ? "patrols right"
          : "patrols left"
        : "no target in range yet";
    const name =
      focus === "courier" ? "you" : focus === opening ? "your " + focus.name : "the " + focus.name;
    if (Math.abs(dx) < 5) return "lined up with " + name;
    return (fleeing ? "flees from " : "heads toward ") + name;
  }
  const materials = new Intl.ListFormat("en");
  function toolEffect(tool: Idea, target: Idea) {
    if (canCut(tool, target)) {
      if (target === scene.protectedObject || (scene.taskFinish && scene.pending(target)))
        return `The ${tool.word} would destroy the protected ${target.word} on contact and force a retry.`;
      if (target === scene.flagSwitch)
        return `The ${tool.word} can cut the ${target.word} to unlock the flag.`;
      return `The ${tool.word} can cut the ${target.word} on contact.`;
    }
    if (target.reinforced) return `Reinforcement protects the ${target.word} from tools.`;
    return `The ${tool.word} cannot cut the ${target.word}.`;
  }
  function direction(angle: number) {
    return ["right", "down-right", "down", "down-left", "left", "up-left", "up", "up-right"][
      (Math.round((angle * 4) / Math.PI) + 8) % 8
    ];
  }
  function trigger(prop: Prop) {
    if (prop.sensor === "wind") return "Aim a fan at";
    if (prop.sensor === "sundial") return "Shine a light on";
    if (prop.sensor === "abacus") return "Put two loads side by side on";
    return "Stand or drop a loose object on";
  }
  function taskHint(prop: Prop) {
    switch (flagTask(prop)) {
      case "Repair":
        return "touch with a wrench, repair kit or mechanic";
      case "Unlock":
        return "touch with " + lockHint(prop);
      case "Wake":
        return "wake with sound or caffeine";
      case "Hatch":
        return "place a nest or a warm object nearby";
      case "Grow":
        return "grow";
      case "Cook":
        return "cook";
      case "Hydrate":
        return "offer a loose drink";
      case "Raise":
      case "Feed":
        return "offer " + prop.meal;
      case "Clean":
        return "clean with a sponge";
      case "Paint":
        return prop.colorChanging ? "touch with a colored object" : "touch with paint or a brush";
    }
  }
  function inspect(prop: Prop) {
    inspected = prop;
    showGoals();
    const effects: string[] = [];
    const purpose = scene.taskFinish ? " to complete the task" : " to unlock the flag";
    const hint = scene.pending(prop) && taskHint(prop);
    if (hint) effects.push(hint + purpose);
    if (prop.broken && !scene.pending(prop)) effects.push("broken · repair by touch");
    if (prop.repairs) effects.push("repairs on contact");
    if (prop.doorway)
      effects.push(prop.passage ? "open passage" : "opens a path for the courier and cargo");
    if (prop.locked && !scene.pending(prop)) effects.push("opens with " + lockHint(prop));
    if (prop.unlocks)
      effects.push(prop.keyType === "master" ? "opens every lock" : "opens matching locks");
    if (prop.drinkable && !prop.fixed) effects.push("drinkable");
    if (prop.thirsty && !prop.sleeping) effects.push("drinks once on contact");
    else if (prop.hungry && !prop.sleeping) effects.push("eats one loose item of food on contact");
    if (prop.maturesTo && prop.hungry) effects.push("adult form · " + prop.maturesTo);
    if (prop.fed) effects.push("full");
    if (prop.edible && !prop.fixed)
      effects.push(prop.flavor ? "edible · " + prop.flavor : "edible");
    if (prop.colorChanging && !prop.paint) effects.push("copies a named color by touch");
    if (prop.cleaner) effects.push("removes paint and grime by touch");
    if (prop.painted) effects.push("paint washes off with a sponge");
    if (prop.paint) effects.push("paints objects " + prop.pigment + " by touch");
    if (prop.unpainted && !prop.waterproof) effects.push("ready for paint");
    if (prop.sensing) {
      effects.push(
        trigger(prop) + " this switch" + (scene.pending(prop) ? purpose : " to supply power"),
      );
      if (prop.sensor === "plate" || prop.sensor === "abacus")
        effects.push("loads " + prop.readingCount + "/" + (prop.sensor === "abacus" ? 2 : 1));
    }
    if (prop.powerSource) effects.push("supplies power");
    else if (prop.solar || prop.windPowered)
      effects.push(
        prop.sensing ? (prop.solar ? "waiting for light" : "waiting for wind") : "switch off",
      );
    else if (prop.needsPower)
      effects.push(
        !prop.acceptsPower
          ? "disconnected"
          : prop.energized
            ? "powered"
            : "needs a nearby power source or live conductor",
      );
    else if (prop.conductive)
      effects.push(prop.energized ? "carries power" : "conducts electricity");
    else if (prop.metal && !prop.acceptsPower)
      effects.push(prop.broken ? "circuit broken" : "insulated");
    if (prop === scene.parcelCarrier) effects.push("carries the parcel");
    const tilt = Math.round((prop.body.rotation() * 180) / Math.PI);
    if (tilt && !prop.round)
      effects.push(`${Math.abs(tilt)}° ${tilt < 0 ? "counterclockwise" : "clockwise"}`);
    if (prop.hatchesTo) effects.push("hatches into " + prop.hatchesTo);
    if (prop.broodRange) effects.push("warms nearby eggs");
    if (prop.cooksTo && !prop.burning) effects.push(`cooks into ${prop.cooksTo}`);
    if (prop.cookRange) effects.push("cooks nearby ingredients");
    if (prop.wet) effects.push("resists fire until dry");
    if (prop.smoky) effects.push("blocks light beams until washed");
    if (prop.opacity === 0) effects.push("hidden unless lit or inspected");
    else if (prop.opacity < 1) effects.push("translucent unless lit or inspected");
    if (prop.glow > 0) effects.push("reveals nearby hidden objects");
    if (prop.burning) effects.push("burning");
    else if (prop.flame) effects.push("extinguished");
    if (prop.grows)
      effects.push(prop.hydrated ? "watered · needs room to grow" : `water to grow ${prop.grows}`);
    if (prop.fishing) effects.push("hooks passing fish below");
    if (prop.swimming) effects.push(prop.diving ? "dives underwater" : "swims in water");
    if (prop.noise) effects.push("wakes sleepers inside the sound waves");
    else if (prop.instrument && !prop.sleeping) effects.push("silent");
    if (prop.sleeping) {
      const at = prop.body.translation();
      const source = scene.props.find((p) => audibleAt(p, p.body.translation(), at));
      if (source) effects.push(`in range of the ${source.name}`);
    }
    if (prop.applies) effects.push(`makes objects ${prop.applies} on contact`);
    if (prop.waterproof) effects.push("resists spills");
    if (prop.cleaner) effects.push("removes coatings on contact");
    if (prop.coating === "muddy") effects.push("slows movement", "water washes off mud");
    if (prop.coating === "gluey") effects.push("extra grip");
    if (prop.scary) effects.push("scares nearby creatures");
    if (prop.spray)
      effects.push(prop.respondsToFire ? "sprays nearby fires" : "sprays fires and seeds");
    if (prop.rain) effects.push("waters the area below");
    if (prop.waterDrop) effects.push("waters on contact");
    if (prop.cold) effects.push("puts out fire and melts");
    if (prop.tempting) effects.push("attracts animals");
    if (prop.flammable && !prop.burning && !prop.cooksTo) effects.push("can catch fire");
    if (prop.caffeinated) effects.push("wakes sleepers on contact");
    if (prop.beam) {
      const angle = outlet(prop).angle + prop.body.rotation();
      effects.push(`shines ${direction(angle)} through glass to reveal hidden objects`);
    }
    if (prop.airflow) {
      const angle = outlet(prop).angle + prop.body.rotation();
      effects.push(`wind flows ${direction(angle)}`, "solid objects block wind");
    }
    if (prop.outputs.spin)
      effects.push(
        !prop.spin
          ? "rotation stopped"
          : prop.spin > 0
            ? "spins clockwise"
            : "spins counterclockwise",
      );
    if (prop.hasBelt) {
      if (!prop.conveyor) effects.push("belt stopped");
      else if (!prop.friction) effects.push("belt has no grip");
      else {
        const angle = prop.body.rotation() + (prop.conveyor < 0 ? Math.PI : 0);
        effects.push(`belt carries objects ${direction(angle)}`);
      }
    }
    if (prop.magnetic) effects.push("pulls metal");
    if (prop.material) effects.push(prop.material);
    if (prop.reinforced) effects.push("resists tools");
    if (prop.cuts) effects.push("cuts " + materials.format(prop.cuts) + " on contact");
    else if (prop.tool) effects.push("cutting disabled");
    if (prop.fragile) effects.push("breaks on hard impact");
    if (prop === scene.requiredCargo) effects.push("must be in your hands at the finish");
    if (prop === scene.protectedObject) effects.push("must survive until the finish");
    if (!scene.taskFinish && prop === scene.flagCarrier) effects.push("carries the red flag");
    if (prop.launchSpeed) effects.push("launches objects and the courier");
    else if (prop.bouncy) effects.push("launches you");
    if (prop.fixed) effects.push("fixed in place");
    else
      effects.push(prop.handling === "carry" ? "pick up nearby with F" : "push by walking into it");
    if (prop.oneWay) effects.push("jump through from below, Down to drop");
    if (prop.trigger)
      effects.push(prop.switchedOff ? "activate nearby with E" : "switch off nearby with E");
    else {
      if (prop.jumpSpeed) effects.push("jumps from a surface");
      if (prop.thrust)
        effects.push("thrust " + direction(prop.body.rotation() + outlet(prop).angle));
      if (prop.lift) effects.push("lifts cargo");
      if (prop.fallSpeed) effects.push("slows descent");
      if (prop.flying) effects.push("flies");
      else if (prop.floating) effects.push("floats");
      if (prop.wheels && !prop.flying)
        effects.push(!prop.friction ? "wheels have no grip" : "wheels need ground with grip");
      if (prop.sleeping) effects.push("asleep");
      else if (prop.needsPower && !prop.energized && prop.speed) effects.push("motor off");
      else if (!prop.speed && canTurn(prop)) effects.push("stopped");
      else if (prop.respondsToFire) effects.push("follows fire");
      else if (prop.mood && !prop.fixed)
        effects.push(
          {
            loyal: "follows you",
            shy: "backs away from you",
            angry: "charges at you",
            playful: "chases toys",
            thirsty: "seeks a drink",
            hungry: "seeks " + prop.meal,
            curious: "chases moving objects",
          }[prop.mood],
        );
      else if (prop.kitchen === "chef" && prop.cookRange) effects.push("seeks ingredients");
      else if (prop.interest) effects.push("seeks " + prop.interest);
      else if (prop.seeks && !prop.fixed)
        effects.push(
          "follows " +
            {
              toy: "toys",
              fish: "fish",
              produce: "fruit and vegetables",
              meat: "meat",
              cheese: "cheese",
            }[prop.seeks],
        );
      else if (prop.speed && !canTurn(prop) && (!prop.wheels || prop.flying || prop.friction))
        effects.push(prop.speed > 0 ? "moves right" : "moves left");
      if (prop.heavy) effects.push("heavy");
      if (prop.brave && canTurn(prop)) effects.push("resists scares");
      const move = firstMove(prop, prop.body.translation());
      if (move) effects.push(move);
    }
    if (!prop.friction) effects.push("slippery");
    const index = scene.props.indexOf(prop) + 1;
    inspectButton.textContent = `Inspect ${index}/${scene.props.length} ›`;
    detail.textContent = [prop.name, ...effects].join(" · ");
    if (opening) {
      const interactions = [];
      if (prop.broken)
        interactions.push(
          opening.repairs
            ? "Your " + opening.name + " can repair the " + prop.word + " on contact."
            : "Try a wrench, mechanic or repairing object.",
        );
      else if (prop.locked)
        interactions.push(
          keyFits(prop, opening)
            ? "Your " + opening.name + " fits the lock."
            : "Try " + lockHint(prop) + ".",
        );
      if (prop.thirsty && !prop.sleeping) {
        interactions.push(
          scene.canDrink(prop, opening)
            ? "The " + prop.word + " can drink your " + opening.name + " on contact."
            : "Try loose water, lemonade or a drinkable object for the " + prop.word + ".",
        );
      } else if (prop.hungry && !prop.sleeping) {
        const food = opening.name;
        if (scene.canFeed(prop, opening)) {
          interactions.push("The " + prop.word + " can eat your " + food + " on contact.");
        } else if (opening.fixed && opening.edible) {
          interactions.push("Fixed food stays in place. Try loose " + prop.meal + ".");
        } else {
          interactions.push(
            "Your " + food + " won't satisfy the " + prop.word + ". Try " + prop.meal + ".",
          );
        }
      }
      if (planned) {
        const at = prop.body.translation();
        if (flagTask(prop) === "Hatch" && opening.broodRange)
          interactions.push(
            Math.hypot(planned.x - at.x, planned.y - at.y) <= opening.broodRange
              ? "Your " + opening.word + " can warm the " + prop.word + " here."
              : "Move your " + opening.word + " closer to the " + prop.word + ".",
          );
        if (opening.noise && prop.sleeping)
          interactions.push(
            audibleAt(opening, planned, at)
              ? `Your ${opening.word} can wake the ${prop.word} here.`
              : `Move your ${opening.word} closer to wake the ${prop.word}.`,
          );
        if (prop.noise && opening.sleeping)
          interactions.push(
            audibleAt(prop, at, planned)
              ? `The ${prop.word} can wake your ${opening.word} here.`
              : `Your ${opening.word} starts outside the sound waves.`,
          );
        const move = firstMove(opening, planned);
        if (move) interactions.push(`Your ${opening.name} ${move}.`);
      }
      if (opening.cuts) {
        interactions.push(toolEffect(opening, prop));
        if (!canCut(opening, prop) && !prop.reinforced)
          interactions.push(`Try cutting ${materials.format(opening.cuts)}.`);
      }
      if (prop.cuts) interactions.push(toolEffect(prop, opening));
      if (interactions.length) {
        const result = document.createElement("span");
        result.textContent = interactions.join(" ");
        detail.append(result);
      }
    }
  }
  function cycle(step: number) {
    if (!recap.hidden) {
      review(1 - reviewing);
      return;
    }
    const count = scene.props.length;
    if (!count || turn !== "pass") return;
    const current = inspected ? scene.props.indexOf(inspected) : step > 0 ? -1 : 0;
    inspect(scene.props[(current + step + count) % count]);
  }
  inspectButton.onclick = () => cycle(1);
  const form = document.querySelector("fieldset")!;
  let turn: Turn = "solo",
    maker = 0,
    runner = 0,
    deadline = 0;
  let restore: () => void,
    solo: () => void,
    deliveredSolo = false;
  const objective = document.getElementById("objective")!;
  const protectedProps = new Set<Prop>();
  let round = 1;
  const scores = [0, 0];
  const recap = document.getElementById("recap")!;
  let paths: Paths = [[], []];
  // Final scenes stay in memory, separate from the playable starting layout.
  type Ending = { show: () => void; summary: string };
  let endings: (Ending | undefined)[] = [];
  let viewedSeat: number | undefined;
  function showEnding(seat?: number) {
    if (turn !== "score") return;
    const ending = seat === undefined ? undefined : endings[seat];
    if (seat !== undefined && !ending) return;
    if (viewedSeat === undefined && !ending) return;
    showPaths(false);
    viewedSeat = seat;
    if (ending) {
      ending.show();
      const objects = scene.props.slice(0, 3).map((prop) => prop.name);
      if (scene.props.length > 3) objects.push(`+${scene.props.length - 3} more`);
      objective.textContent = ending.summary + " · " + (objects.join(", ") || "No creations left");
    } else restore();
    for (const button of detail.querySelectorAll<HTMLButtonElement>("button[data-seat]"))
      button.setAttribute("aria-pressed", String(Number(button.dataset.seat) === seat));
  }
  const practice = button("practice");
  const compare = button("paths");
  function showPaths(show: boolean) {
    compare.hidden =
      (turn !== "score" && turn !== "practice") || !paths.every((path) => path.length);
    compare.setAttribute("aria-pressed", String(show && !compare.hidden));
    compare.textContent = show && !compare.hidden ? "Hide paths" : "Compare paths";
    if (turn === "score")
      objective.textContent =
        show && !compare.hidden
          ? "Starting layout · P1 solid · P2 dashed · Diamond marks a pickup"
          : "Maker scores +1 for succeeding alone, −1 if only the rival succeeds, 0 for a tie.";
  }
  compare.onclick = () => {
    showEnding();
    showPaths(compare.getAttribute("aria-pressed") !== "true");
  };
  const rounds: {
    paths: Paths;
    endings: (Ending | undefined)[];
    award: string;
    reason: string;
    link: string;
    restore: () => void;
    attempts: HTMLElement[];
    draft?: string;
  }[] = [];
  // Keep only locked challenges and finished attempts in this navigation entry.
  // A refresh must never restart a running clock or carry a private draft to a rival.
  const savedRounds: SavedRound[] = [];
  let recovering = false;
  function checkpoint(save: boolean) {
    if (recovering) return;
    try {
      const state = { ...history.state };
      if (save)
        state.partyMatch = {
          url: location.href,
          first: round === 1 ? maker : 1 - maker,
          rounds: savedRounds,
          reviewing,
        };
      else if (state.partyMatch) delete state.partyMatch;
      else return;
      history.replaceState(state, "");
    } catch {
      // The match can still run when the browser restricts history writes.
    }
  }
  let reviewing = 0;
  const notes = document.querySelector<HTMLDialogElement>("#notes")!;
  const draft = notes.querySelector("textarea")!;
  const notice = notes.querySelector("div")!;
  const include = button("includeLink");
  button("feedback").onclick = () => {
    showEnding();
    const index = rounds.length === 1 ? 0 : reviewing;
    const result = rounds[index];
    const heading = "Round " + (index + 1);
    const rules = [
      scene.parcel ? "Collect the parcel" : "",
      scene.taskFinish && scene.flagSwitch ? taskInstruction(scene.flagSwitch) : "Reach the flag",
      scene.secondTask ? taskInstruction(scene.secondTask) : "",
      scene.requiredCargo ? "finish holding " + scene.requiredCargo.name : "",
      scene.protectedObject ? "protect " + scene.protectedObject.name : "",
      !scene.taskFinish && scene.flagCarrier ? "flag carried by " + scene.flagCarrier.name : "",
      !scene.taskFinish && scene.flagSwitch ? "flag locked by " + scene.flagSwitch.name : "",
      scene.singleCreation ? "one creation at a time" : "",
      scene.zoneLeft !== undefined ? "no-build zone" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    notes.querySelector("h2")!.textContent = heading + " feedback";
    draft.value =
      result.draft ??
      [
        "What happened in our game",
        "",
        "",
        `GTFM_Party ${__BUILD__.sha.slice(0, 7)} · ${heading} · ${result.award} (${result.reason})`,
        rules,
        "Starting objects include " + scene.props.map((p) => p.name).join(", "),
        ...result.attempts.map((row) => row.textContent),
      ].join("\n");
    function updateDraft() {
      result.draft = draft.value;
      include.disabled = draft.value.includes(result.link);
      notice.textContent = "";
    }
    updateDraft();
    draft.oninput = updateDraft;
    include.onclick = () => {
      draft.value += "\n\n" + result.link;
      updateDraft();
      draft.scrollTop = draft.scrollHeight;
    };
    notes.showModal();
    draft.setSelectionRange(draft.value.indexOf("\n") + 1, draft.value.indexOf("\n") + 1);
    draft.scrollTop = 0;
  };
  notes.onclose = () => {
    draft.value = "";
    draft.oninput = null;
    include.onclick = null;
  };
  button("closeNotes").onclick = () => notes.close();
  button("copyNotes").onclick = async () => {
    const value = draft.value;
    try {
      await navigator.clipboard.writeText(value);
      if (value === draft.value) notice.textContent = "Copied. Paste into the issue when ready.";
    } catch {
      if (!notes.open || value !== draft.value) return;
      draft.focus();
      draft.select();
      notice.textContent = "Use your device’s Copy command on the selected text.";
    }
  };
  // The score screen is shared. Only explicitly picked phrases carry into
  // practice or the next build. Neither scored attempt inherits shortcuts.
  const picks: string[] = [];
  function showPicks() {
    const choices = detail.querySelectorAll<HTMLButtonElement>("button[data-phrase]");
    for (const choice of choices) {
      const index = picks.indexOf(choice.dataset.phrase!);
      choice.setAttribute("aria-pressed", String(index >= 0));
      choice.disabled = index < 0 && picks.length === 3;
      choice.title =
        index < 0 ? "Save for practice or the next build" : "Remove shortcut " + (index + 1);
    }
    const status = document.querySelector("section p[role=status]")!;
    const reason = rounds[round === 1 ? 0 : reviewing].reason + ". ";
    if (picks.length)
      status.textContent =
        reason +
        "Practice or next build · " +
        picks.map((name, i) => `${i + 1} · ${name}`).join("   /   ") +
        (picks.length === 3 ? " · Select again to free a slot." : "");
    else if (choices.length)
      status.textContent =
        reason + "Pick up to three phrases from either player for practice or the next build.";
    else
      status.textContent =
        reason +
        (round === 1
          ? "Swap roles and create the next challenge."
          : "Choose a round to review it.");
  }
  function phraseButton(name: string) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.textContent = name;
    choice.dataset.phrase = name;
    choice.onclick = () => {
      const index = picks.indexOf(name);
      if (index >= 0) picks.splice(index, 1);
      else if (picks.length < 3) picks.push(name);
      showPicks();
    };
    return choice;
  }
  function review(index: number) {
    const result = rounds[index];
    showEnding();
    endings = result.endings;
    paths = result.paths;
    showPaths(compare.getAttribute("aria-pressed") === "true");
    reviewing = index;
    checkpoint(true);
    link = result.link;
    restore = result.restore;
    restore();
    for (const [i, choice] of Array.from(recap.children).entries())
      choice.setAttribute("aria-pressed", String(i === index));
    detail.replaceChildren(...result.attempts);
    showPicks();
    manual.hidden = true;
    copy.textContent = `Copy round ${index + 1} link`;
    remix.textContent = `Remix round ${index + 1}`;
  }
  const outcomes: Outcome[] = [];
  const creations = [new Set<string>(), new Set<string>()];

  let stopped = false;
  function stopMotion(stop: boolean) {
    stopped = stop;
    motion.textContent = stop ? "Resume motion" : "Pause motion";
    motion.setAttribute("aria-pressed", String(stop));
    if (turn === "build") showGoals();
  }
  motion.onclick = () => {
    if (stopped && scene.props.length) beforeResume();
    stopMotion(!stopped);
  };
  function isAttempt(phase: Turn) {
    return phase === "race" || phase === "trial" || phase === "practice";
  }
  function taskInstruction(prop: Prop) {
    if (prop.broken) return "Repair the marked " + prop.word;
    if (prop.locked) return "Unlock the marked " + prop.word + " with " + lockHint(prop);
    if (flagTask(prop) === "Raise")
      return "Raise the marked " + prop.word + " by offering " + prop.meal;
    if (flagTask(prop) === "Feed" && prop.diet)
      return "Offer " + prop.meal + " to the marked " + prop.word;
    return (prop.sensing ? trigger(prop) : flagTask(prop)) + " the marked " + prop.word;
  }
  function finishInstruction() {
    const carrier = scene.flagCarrier;
    if (!carrier) return "reach the red flag";
    return carrier.fixed
      ? "reach the flag on the " + carrier.name
      : "tag the " + carrier.name + " carrying the flag";
  }
  function atLimit() {
    return (
      isAttempt(turn) &&
      scene.singleCreation &&
      scene.props.some((prop) => !protectedProps.has(prop))
    );
  }
  type Rule = "carry" | "protection" | "second" | "task" | "parcel" | "zone" | "limit";
  function removeRule(rule: Rule) {
    if (turn !== "build") return;
    beforeRuleChange();
    switch (rule) {
      case "carry":
        scene.requiredCargo = undefined;
        break;
      case "protection":
        scene.protectedObject = undefined;
        break;
      case "task":
        scene.flagSwitch = scene.secondTask;
        scene.taskFinish = !!scene.flagSwitch;
        break;
      case "second":
        scene.secondTask = undefined;
        break;
      case "parcel":
        scene.setParcel();
        break;
      case "zone":
        scene.zoneLeft = undefined;
        break;
      case "limit":
        scene.singleCreation = false;
        break;
    }
    clear(
      rule === "task" && !scene.flagSwitch
        ? "Task removed. The flag is unlocked. Undo restores the task."
        : "Rule removed. Undo restores it.",
      true,
    );
    showGoals();
  }
  let startedWithCarrier = false;
  function showGoals() {
    if (scene.lostObject) return;
    const building = turn === "build";
    if (
      building &&
      !scene.props.length &&
      !scene.parcel &&
      scene.zoneLeft === undefined &&
      !scene.singleCreation
    ) {
      const hint = stopped
        ? "Motion paused · Try challenge uses build time and restores your setup."
        : `Round ${round} of 2 · Make a challenge you can beat. Only you score this round.`;
      if (objective.textContent !== hint) objective.textContent = hint;
      return;
    }
    const goals: [string, string, Rule?][] = [];
    if (building) goals.push(["round", `Round ${round}/2${stopped ? " · Motion paused" : ""}`]);
    if (scene.protectedObject)
      goals.push(["protect", "Protect " + scene.protectedObject.word, "protection"]);
    if (scene.firstDone) goals.push(["done", "✓ " + scene.firstDone.target]);
    for (const gate of [scene.flagSwitch, scene.secondTask]) {
      if (!gate) continue;
      const action = !gate.sensing
        ? flagTask(gate) +
          " " +
          gate.word +
          (!gate.broken && gate.locked && gate.sampleColor ? " · " + gate.sampleColor : "") +
          ((flagTask(gate) === "Feed" || flagTask(gate) === "Raise") && gate.diet
            ? " · " + gate.meal
            : "")
        : gate.sensor === "wind"
          ? "Aim wind at the " + gate.word
          : gate.sensor === "sundial"
            ? "Light the " + gate.word
            : `Load ${gate.word} · ${gate.readingCount}/${gate.sensor === "abacus" ? 2 : 1}`;
      const canBreak = !scene.taskFinish && gate !== scene.protectedObject;
      goals.push([
        "active",
        action + (canBreak ? " or break it" : ""),
        gate === scene.secondTask ? "second" : "task",
      ]);
    }
    if (scene.unlock)
      goals.push([
        "done",
        scene.firstDone
          ? "✓ " + scene.unlock.target
          : scene.taskFinish
            ? "✓ Task complete"
            : "✓ Flag unlocked",
      ]);
    const parcelNeeded = !scene.collected && (scene.parcelCarrier || scene.parcel);
    if (scene.collected) goals.push(["done", "✓ Parcel collected"]);
    else if (parcelNeeded)
      goals.push([
        "active",
        scene.parcelCarrier ? "Catch parcel on " + scene.parcelCarrier.word : "Collect parcel",
        "parcel",
      ]);
    const cargo = scene.requiredCargo;
    const haveCargo = cargo && scene.held() === cargo;
    if (cargo)
      goals.push([
        haveCargo ? "done" : "active",
        (haveCargo ? "Carrying " : "Finish holding ") + cargo.word,
        "carry",
      ]);
    const carrier = scene.flagCarrier;
    const finish = carrier
      ? (carrier.fixed ? "Reach flag on " : "Tag ") + carrier.word
      : !building && startedWithCarrier
        ? "Reach returned flag"
        : "Reach red flag";
    if (!scene.taskFinish)
      goals.push(
        scene.flagSwitch || parcelNeeded || (cargo && !haveCargo)
          ? ["pending", "Then " + finish.toLowerCase()]
          : ["active", finish],
      );
    if (scene.zoneLeft !== undefined) goals.push(["limit", "Create outside the stripes", "zone"]);
    if (scene.singleCreation)
      goals.push([
        "limit",
        building || turn === "pass"
          ? !building && planned
            ? "1/1 planned"
            : "One at a time"
          : atLimit()
            ? "1/1 creation · Edit or remove"
            : "0/1 creation in play",
        "limit",
      ]);
    // Only replace the live text when an objective actually changes.
    if (
      objective.childElementCount === goals.length &&
      goals.every(([state, text, rule], i) => {
        const current = objective.children[i];
        return (
          current.className === state &&
          current.textContent === text &&
          current.getAttribute("data-rule") === (building && rule ? rule : null)
        );
      })
    )
      return;
    objective.replaceChildren(
      ...goals.map(([state, text, rule]) => {
        const label = document.createElement(building && rule ? "button" : "span");
        if (building && rule) {
          label.dataset.rule = rule;
          label.title = "Remove rule: " + text;
          label.setAttribute("aria-label", label.title);
          label.onclick = () => removeRule(rule);
        }
        label.className = state;
        label.textContent = text;
        return label;
      }),
    );
  }
  function change(phase: Turn, message: string) {
    viewedSeat = undefined;
    const preserveEdits = phase === "trial" || (turn === "trial" && phase === "build");
    turn = phase;
    showPaths(false);
    if (phase !== "pass" && phase !== "score" && phase !== "practice") checkpoint(false);
    practice.hidden = phase !== "score";
    mode.hidden = phase === "practice" || phase === "trial";
    trial.hidden = phase !== "build";
    trial.disabled = true;
    document.getElementById("feedback")!.hidden = phase !== "score";
    copy.hidden = phase !== "pass" && phase !== "score";
    copy.textContent = "Copy challenge link";
    manual.hidden = true;
    motion.hidden = phase !== "build";
    stopMotion(false);
    objective.hidden = phase === "solo";
    if (isAttempt(phase)) showGoals();
    else if (phase !== "build")
      objective.textContent =
        "Maker scores +1 for succeeding alone, −1 if only the rival succeeds, 0 for a tie.";
    advance.disabled = phase === "build";
    remix.hidden = phase !== "score";
    recap.hidden = phase !== "score" || round !== 2;
    if (phase === "solo" || (phase === "build" && round === 1)) {
      savedRounds.length = 0;
      rounds.length = 0;
      recap.replaceChildren();
    }
    panel.hidden = phase !== "pass" && phase !== "score";
    form.disabled = phase === "score";
    form.hidden = phase === "score";
    form.classList.toggle("planning", phase === "pass");
    form.querySelector("input")!.placeholder =
      phase === "pass" ? "Optional · Prepare your first creation…" : "Try a giant red balloon…";
    inspected = undefined;
    opening = undefined;
    planned = undefined;
    inspectButton.hidden = phase !== "pass";
    inspectButton.textContent = "Inspect objects";
    advance.hidden = phase !== "build" && !isAttempt(phase);
    advance.textContent =
      phase === "build"
        ? "Lock in"
        : phase === "trial"
          ? "Back to build"
          : phase === "practice"
            ? "Back to scores"
            : "Concede";
    mode.textContent = phase === "solo" ? "2 players" : "Solo";
    reset.disabled = !panel.hidden;
    button("again").hidden = true;
    if (phase !== "race") {
      const reusePicks = phase === "practice" || (phase === "build" && !preserveEdits);
      clear(message, preserveEdits, reusePicks ? picks : []);
      if (phase === "solo" || phase === "build") picks.length = 0;
    }
  }
  function build(reuse = false) {
    if (reuse) restore();
    else scene.reset();
    protectedProps.clear();
    scene.hold(true);
    runner = maker;
    paths = [[], []];
    endings = [];
    outcomes.length = 0;
    for (const ideas of creations) ideas.clear();
    deadline = 0;
    title.textContent = `P${maker + 1} builds for P${2 - maker}`;
    change(
      "build",
      reuse
        ? "Select a creation to change its words, move it or remove it. You have 35 seconds."
        : "Pick a challenge or type your own phrase and press Enter. Click to place it and start your 35 seconds.",
    );
    if (reuse) stopMotion(true);
  }
  mode.onclick = () => {
    if (turn === "solo") {
      solo = scene.freeze();
      deliveredSolo = !button("again").hidden;
      maker = 0;
      round = 1;
      scores.fill(0);
      build();
    } else {
      solo();
      title.textContent = "Reach the red flag!";
      change("solo", "A / D or arrows to move · Space to jump · Enter to write");
      button("again").hidden = !deliveredSolo;
    }
  };
  function restartAttempt() {
    restore();
    startedWithCarrier = !!scene.flagCarrier;
    protectedProps.clear();
    for (const prop of scene.props) protectedProps.add(prop);
  }
  function showScores() {
    title.textContent = `P1 ${scores[0]}  ·  P2 ${scores[1]}`;
  }
  trial.onclick = () => {
    if (turn !== "build" || !scene.props.length || !deadline) return;
    scene.hold(false);
    scene.syncPositions();
    restore = scene.freeze();
    restartAttempt();
    change(
      "trial",
      "Try a solution. The build clock keeps running. Your original layout will be restored.",
    );
    trial.blur();
  };
  function endTrial(won: boolean) {
    restore();
    scene.hold(true);
    protectedProps.clear();
    change(
      "build",
      won
        ? "Solved! Original setup restored. Edit it or lock it in."
        : "Original setup restored. Edit it or lock it in.",
    );
    stopMotion(true);
  }
  practice.onclick = () => {
    if (turn !== "score") return;
    showEnding();
    const overlay = compare.getAttribute("aria-pressed") === "true";
    restartAttempt();
    change(
      "practice",
      "Try another solution. Reset restores the challenge. Your scores stay the same.",
    );
    title.textContent = `Round ${round === 1 ? 1 : reviewing + 1} · Untimed practice`;
    showPaths(overlay);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  function endPractice(crossed: boolean) {
    const overlay = compare.getAttribute("aria-pressed") === "true";
    restore();
    change(
      "score",
      crossed
        ? "You succeeded in practice! Scores unchanged."
        : "Practice ended. Scores unchanged.",
    );
    showScores();
    showPaths(overlay);
    if (picks.length) showPicks();
    if (crossed && picks.length)
      document
        .querySelector("section p[role=status]")!
        .prepend("Practice solved. Scores unchanged. ");
    practice.focus({ preventScroll: true });
  }
  function pass() {
    restartAttempt();
    checkpoint(true);
    change(
      "pass",
      "Tap a creation or use ← / → or the shoulder buttons to inspect. The clock starts when you begin.",
    );
    title.textContent = "Pass the keyboard";
    report.textContent = "Player " + (runner + 1) + (runner === maker ? " · Maker" : " · Rival");
    const finish = finishInstruction();
    const mission = scene.parcelCarrier
      ? `Catch the parcel above the ${scene.parcelCarrier.name}, then ${finish}`
      : scene.parcel
        ? "Touch the gold parcel, then " + finish
        : finish[0].toUpperCase() + finish.slice(1);
    detail.textContent =
      mission +
      " in 20 seconds." +
      (scene.parcel || scene.flagCarrier ? "" : " You can add your own creations.");
    if (scene.secondTask && scene.flagSwitch) {
      const actions = [taskInstruction(scene.flagSwitch), taskInstruction(scene.secondTask)];
      if (scene.parcel) actions.push("Collect the gold parcel");
      detail.textContent =
        actions.join(". ") +
        ". Any order within 20 seconds. Losing an unfinished target forces a retry.";
    } else if (scene.taskFinish && scene.flagSwitch) {
      const parcel = scene.parcel ? " and collect the gold parcel" : "";
      detail.textContent =
        taskInstruction(scene.flagSwitch) +
        parcel +
        " within 20 seconds. " +
        (scene.protectedObject === scene.flagSwitch
          ? "Keep the target intact until the end."
          : "Destroying the target first forces a retry.");
    } else if (scene.flagSwitch)
      detail.textContent =
        taskInstruction(scene.flagSwitch) +
        (scene.flagSwitch === scene.protectedObject
          ? " to unlock the flag. "
          : " or break it to unlock the flag. ") +
        detail.textContent;
    if (
      scene.protectedObject &&
      !(scene.taskFinish && !scene.secondTask && scene.protectedObject === scene.flagSwitch)
    ) {
      const target = scene.protectedObject;
      if (
        target === scene.flagCarrier &&
        target === scene.flagSwitch &&
        !scene.parcel &&
        !target.sensing
      ) {
        const finish = target.fixed ? "reach its flag" : "tag it";
        detail.textContent = `${flagTask(target)} the ${target.name}, then ${finish} within 20 seconds. Keep it intact or retry on the same clock.`;
      } else {
        detail.textContent = `Keep the ${target.name} intact or retry on the same clock. ${detail.textContent}`;
      }
    }
    if (scene.requiredCargo) {
      detail.textContent += ` Finish holding the marked ${scene.requiredCargo.name}. Press F nearby to pick it up. Destruction forces a retry.`;
    }
    if (scene.zoneLeft !== undefined)
      report.textContent += " · Create and edit outside the stripes";
    if (scene.singleCreation) report.textContent += " · One creation at a time";
    next.textContent = "Start · 20s";
    next.focus({ preventScroll: true });
  }
  const actions = new Set<string>();
  function progressReport() {
    const parts: string[] = [...actions];
    if (scene.requiredCargo)
      parts.push(
        (scene.held() === scene.requiredCargo ? "Holding marked " : "Missing marked ") +
          scene.requiredCargo.word,
      );
    if (scene.lostObject) parts.push("Lost " + scene.lostObject);
    else if (scene.protectedObject) parts.push("Kept " + scene.protectedObject.name + " intact");
    for (const opened of [scene.firstDone, scene.unlock]) {
      if (!opened) continue;
      const counts = new Map<string, number>();
      for (const name of opened.sources) counts.set(name, (counts.get(name) ?? 0) + 1);
      const names = new Intl.ListFormat("en").format(
        Array.from(counts, ([name, n]) => (n > 1 ? `${n} × ${name}` : name)),
      );
      const target = opened.target[0].toUpperCase() + opened.target.slice(1);
      switch (opened.method) {
        case "Repair":
          parts.push(target + " repaired with " + names);
          break;
        case "Unlock":
          parts.push(target + " unlocked with " + names);
          break;
        case "Hydrate":
          parts.push(target + " drank " + names);
          break;
        case "Raise":
          parts.push(target + " grew into " + names);
          break;
        case "Feed":
          parts.push(target + " ate " + names);
          break;
        case "Clean":
          parts.push(target + " cleaned");
          break;
        case "Paint":
          parts.push(target + " painted " + names);
          break;
        case "Wake":
          parts.push(target + " woke up");
          break;
        case "Hatch":
          parts.push(target + " hatched into " + names);
          break;
        case "Grow":
          parts.push(target + " grew into " + names);
          break;
        case "Cook":
          parts.push(target + " became " + names);
          break;
        case "blown":
          parts.push(`${target} caught wind from ${names}`);
          break;
        case "lit":
          parts.push(`${target} lit by ${names}`);
          break;
        case "loaded":
          parts.push(`${target} pressed by ${names}`);
          break;
        case "cut":
          parts.push(`${target} cut by ${names}`);
          break;
        case "removed":
          parts.push(`Flag opened when the ${opened.target} disappeared`);
      }
    }
    if (scene.flagSwitch) {
      if (scene.taskFinish)
        parts.push(
          "Unfinished: " +
            [scene.flagSwitch, scene.secondTask]
              .filter(Boolean)
              .map((p) => p!.word)
              .join(", "),
        );
      else parts.push("Flag still locked");
    }
    if (scene.collected) parts.push("Collected parcel");
    else if (scene.parcel)
      parts.push(
        paths[runner].some((p) => p.mark === "pickup")
          ? "Collected parcel before reset"
          : "Missed parcel",
      );
    const restarts = paths[runner].filter((p) => p.mark === "start").length - 1;
    if (restarts > 0) parts.push(`${restarts} restart${restarts === 1 ? "" : "s"}`);
    return parts.join(" · ");
  }
  function outcomeLabel(outcome: Outcome) {
    return scene.taskFinish && outcome === "crossed" ? "succeeded" : outcome;
  }
  function finish(outcome: Outcome, progress = progressReport()) {
    if (!recovering) {
      trace(paths[runner], scene.hero.translation());
      endings[runner] = {
        show: scene.freeze(),
        summary: `P${runner + 1} ${outcomeLabel(outcome)} · Final scene`,
      };
    }
    const attemptsThisRound = savedRounds[round - 1].attempts;
    attemptsThisRound.push({ outcome, words: [...creations[runner]], progress });
    outcomes[runner] = outcome;
    if (runner === maker) {
      runner = 1 - maker;
      pass();
      title.textContent = `Maker ${outcomeLabel(outcome)} · Pass to rival`;
      return;
    }
    const delta = makerScore(
      maker,
      outcomes.map((result) => result === "crossed"),
    );
    scores[maker] += delta;
    const success = scene.taskFinish ? "succeeded" : "crossed";
    const reason =
      delta > 0
        ? "Only the maker " + success
        : delta < 0
          ? "Only the rival " + success
          : outcome === "crossed"
            ? "Both " + success
            : "Neither " + success;
    const award = `P${maker + 1} as maker ${delta > 0 ? "+1" : delta < 0 ? "−1" : "0"}`;
    change(
      "score",
      round === 1
        ? `${reason}. Swap roles and create the next challenge.`
        : "Select a round to see its starting layout and both attempts. Use arrows or shoulder buttons to switch.",
    );
    showScores();
    report.textContent = award;
    const attempts: HTMLElement[] = [];
    for (const seat of [maker, runner]) {
      const row = document.createElement("span");
      const label = document.createElement(endings[seat] ? "button" : "b");
      label.textContent = `P${seat + 1} ${outcomeLabel(outcomes[seat])}`;
      if (label instanceof HTMLButtonElement) {
        label.dataset.seat = String(seat);
        label.setAttribute("aria-pressed", "false");
        label.setAttribute("aria-label", label.textContent + " · Show final scene");
        label.title = "Toggle final scene";
        label.onclick = () => showEnding(viewedSeat === seat ? undefined : seat);
      }
      const phrases = Array.from(creations[seat]);
      const summary = attemptsThisRound[seat === maker ? 0 : 1].progress;
      row.append(
        label,
        summary ? " · " + summary : "",
        phrases.length ? " · Tried " : " · No added creations",
      );
      for (const [i, phrase] of phrases.entries()) {
        if (i) row.append(", ");
        row.append(phraseButton(phrase));
      }
      attempts.push(row);
    }
    rounds.push({ award, reason, link, restore, attempts, paths, endings });
    if (round === 2) {
      for (const [i, entry] of rounds.entries()) {
        const choice = document.createElement("button");
        choice.textContent = `Round ${i + 1} · ${entry.award}`;
        const why = document.createElement("span");
        why.textContent = entry.reason;
        choice.append(why);
        choice.onclick = () => review(i);
        recap.append(choice);
      }
      review(1);
      const result =
        scores[0] === scores[1] ? "Draw" : `Player ${scores[0] > scores[1] ? 1 : 2} wins!`;
      report.textContent = `${result} · P1 ${scores[0]} / P2 ${scores[1]}`;

      next.textContent = `Rematch · P${maker + 1} starts`;
    } else {
      restore();
      checkpoint(true);
      detail.replaceChildren(...attempts);
      showPicks();
      next.textContent = `Player ${runner + 1} · Build from scratch`;
      remix.textContent = `Player ${runner + 1} · Remix this challenge`;
    }
    next.focus({ preventScroll: true });
  }
  function swap(reuse: boolean) {
    if (round === 2) {
      round = 1;
      scores.fill(0);
    } else {
      round = 2;
      maker = 1 - maker;
    }
    build(reuse);
  }
  remix.onclick = () => {
    if (turn === "score") swap(true);
  };
  next.onclick = () => {
    if (turn === "score") swap(false);
    else if (turn === "pass") {
      if (!prepareRun()) return;
      trace(paths[runner], scene.hero.translation(), "start");
      actions.clear();
      deadline = performance.now() + 20000;
      change("race", "Go!");
    }
  };
  function lock() {
    scene.hold(false);
    scene.syncPositions();
    link = challengeLink(scene);
    savedRounds.push({ layout: new URL(link).hash, attempts: [] });
    restore = scene.freeze();
    pass();
  }
  advance.onclick = () => {
    if (turn === "build") lock();
    else if (turn === "trial") endTrial(false);
    else if (turn === "race") finish("conceded");
    else if (turn === "practice") endPractice(false);
  };
  function resume(saved: { first: number; rounds: SavedRound[]; reviewing: number }) {
    const entries = saved.rounds;
    if (
      (saved.first !== 0 && saved.first !== 1) ||
      !Array.isArray(entries) ||
      ![1, 2].includes(entries.length)
    )
      throw Error("Invalid match");
    maker = saved.first;
    runner = maker;
    for (const [index, entry] of entries.entries()) {
      if (index) swap(false);
      openChallenge(scene, entry.layout);
      lock();
      if (
        !Array.isArray(entry.attempts) ||
        entry.attempts.length > 2 ||
        (index < entries.length - 1 && entry.attempts.length !== 2)
      )
        throw Error("Invalid attempts");
      for (const { outcome, words, progress = "" } of entry.attempts) {
        if (
          !["crossed", "conceded", "timed out"].includes(outcome) ||
          !Array.isArray(words) ||
          words.length > 1024 ||
          typeof progress !== "string" ||
          progress.length > 2048
        )
          throw Error("Invalid outcome");
        for (const word of words) {
          if (typeof word !== "string" || word.length > 64) throw Error("Invalid phrase");
          creations[runner].add(word);
        }
        finish(outcome, progress);
      }
    }
    if (rounds.length === 2 && saved.reviewing === 0) review(0);
  }
  if (!new URLSearchParams(location.search).has("solo")) {
    const saved = history.state?.partyMatch;
    recovering = saved?.url === location.href;
    mode.click();
    if (recovering) {
      try {
        resume(saved);
        recovering = false;
        checkpoint(true);
      } catch {
        recovering = false;
        round = 1;
        maker = 0;
        scores.fill(0);
        build();
        clear("Could not restore the previous match. Start a new challenge.");
      }
    } else if (location.hash.startsWith("#challenge=")) {
      try {
        openChallenge(scene, location.hash);
        lock();
        title.textContent = "Shared challenge · Player 1 starts";
      } catch {
        build();
        clear("This link can’t be opened in this build. Make a fresh challenge instead.");
      }
    }
  }
  return {
    track(event: unknown) {
      if (turn !== "race") return;
      const mark =
        event === "burned" || event === "splash"
          ? "start"
          : event === "collected"
            ? "pickup"
            : undefined;
      trace(paths[runner], scene.hero.translation(), mark);
    },
    toggleEnding(seat: number) {
      showEnding(viewedSeat === seat ? undefined : seat);
    },
    get comparison() {
      return (turn === "score" || turn === "practice") &&
        compare.getAttribute("aria-pressed") === "true"
        ? paths
        : undefined;
    },
    action(name: string) {
      if (turn === "race" && actions.size < 8) actions.add(name);
    },
    tried(name: string) {
      if (turn === "race" || turn === "pass") creations[runner].add(name);
    },
    inspect,
    cycle,
    preview(idea?: Idea, at?: Point) {
      if (turn !== "pass" || (opening === idea && planned === at)) return;
      opening = idea;
      planned = at;
      if (inspected) inspect(inspected);
    },
    get inspecting() {
      return turn === "pass";
    },
    get inspected() {
      return inspected;
    },
    get atLimit() {
      return atLimit();
    },
    editable(prop: Prop) {
      return !isAttempt(turn) || !protectedProps.has(prop);
    },
    get building() {
      return turn === "build";
    },
    stopMotion,
    get motionStopped() {
      return stopped;
    },
    get paused() {
      return !panel.hidden;
    },

    protectionFailed() {
      const retry = button("again");
      retry.textContent = "Creation lost · Retry ↻";
      retry.hidden = false;
      form.disabled = true;
      objective.textContent =
        turn === "race"
          ? "Retry before time runs out. The clock is still running."
          : "Retry to restore the original challenge.";
      retry.focus({ preventScroll: true });
    },
    retry() {
      form.disabled = false;
      if (isAttempt(turn)) {
        restartAttempt();
        if (turn === "race") trace(paths[runner], scene.hero.translation(), "start");
        showGoals();
      } else scene.reset();
    },
    deferClock(ms: number) {
      if (deadline) deadline += ms;
    },
    tick(time: number) {
      if (turn === "build" || isAttempt(turn)) showGoals();
      if (turn !== "build" && turn !== "race" && turn !== "trial") return;
      if (turn === "build") {
        trial.disabled = advance.disabled = scene.props.length === 0;
        if (!deadline) {
          if (!scene.props.length) return;
          deadline = time + 35000;
        }
        if (time >= deadline && !scene.props.length) {
          build();
          return;
        }
      }
      const left = Math.ceil((deadline - time) / 1000);
      if (left <= 0) {
        if (turn === "race") finish("timed out");
        else if (turn === "trial") {
          endTrial(false);
          lock();
        } else advance.click();
        return;
      }
      const text =
        "P" +
        (runner + 1) +
        (turn === "build"
          ? " builds"
          : turn === "trial"
            ? " trying draft"
            : scene.taskFinish
              ? " plays"
              : " crosses") +
        " · " +
        left +
        "s";
      if (title.textContent !== text) title.textContent = text;
    },
    delivered() {
      if (turn === "trial") {
        endTrial(true);
        return true;
      }
      if (turn === "practice") {
        endPractice(true);
        return true;
      }
      if (turn !== "race") return false;
      finish("crossed");
      return true;
    },
  };
}
