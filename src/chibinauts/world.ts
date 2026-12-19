import R from "@dimforge/rapier2d-deterministic-compat";
import { type Idea, type Point, type Prop, river } from "../games/edition/river.ts";
import { type Composition, crew, type Placement } from "./edition.ts";
import { footprint, proof, reach, repair, type Stamp } from "./printing.ts";
import { terrain } from "./terrain.ts";

export const hz = 120;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const localWork = [
  "The ferry follows the mill wheel. Magnets can pull its iron pin.",
  "Lighten the fruit lift to rise. A heavy basket grounds it.",
  "A ringing bell calls the roost. A padded clapper keeps it quiet.",
  "The produce counter floats. Extra weight lowers it at high tide.",
  "The steam vent lifts riders. A tray deflects the jet.",
  "A lamp draws the fireflies. A shade sends them the other way.",
  "The crane lifts loose metal. Wood stays on the ground.",
  "An empty sled glides over the ice. Weight opens a crack.",
];
export const specials = [
  "sleepy magnetic heron",
  "heavy basket",
  "padded clapper",
  "floating drum",
  "tray",
  "lamp",
  "iron ladder",
  "sled",
];
export const supplies = [
  "log",
  "apple",
  "pan",
  "floating drum",
  "tray",
  "lamp",
  "wooden ladder",
  "sled",
];
const round = Math.round;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const controller = (keys: number, prior: number) => ({
  direction: Number(!!(keys & 2)) - (keys & 1),
  jump: !!(keys & 4),
  down: !!(keys & 8),
  dropPressed: !!(keys & 8 & ~prior),
  use: !!(keys & 16 & ~prior),
  take: !!(keys & 32 & ~prior),
  nextCargo: !!(keys & 64 & ~prior),
  nextDevice: !!(keys & 128 & ~prior),
});
type Label = {
  id: number;
  owner: number;
  editor: number;
  phrase: string;
  letter?: Placement;
  role: "press" | "deck" | "road" | "stock" | "switch" | "snack" | "span";
  pulse?: number;
  wasHit?: boolean;
  fallSpeed?: number;
};
export type Story = { title: string; detail: string; phrase: string; star: number; other: number };
export type ObjectView = {
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
  id: number;
  word: string;
  owner: number;
  editor: number;
  holder: number;
  role: Label["role"];
  off: boolean;
  asleep: boolean;
  pulse: boolean;
  facing: number;
};
export type BodyView = {
  x: number;
  y: number;
  pose: string;
  facing: number;
  done: boolean;
  goal: string;
};
export type Frame = {
  tick: number;
  objects: ObjectView[];
  runners: BodyView[];
  machine: string;
  active: boolean;
  workX: number;
  workY: number;
  worker: { x: number; y: number; load: string; task: string };
  event: string;
  serial: number;
  sound: string;
  parcel?: Point;
  flag: Point;
  origin: Point;
  land: number;
  wooden: boolean;
};
export type World = ReturnType<typeof world>;

export function world(course: Composition) {
  const { land, variant, seed } = course;
  const reverse = variant === 3 || variant === 5;
  const mirror = (x: number) => (reverse ? 1000 - x : x);
  const labels = new Map<Prop, Label>();
  let tick = 0,
    serial = 0,
    sound = "",
    event = "",
    story: Story | undefined,
    id = 0;
  let active = true,
    machine = "",
    workX = 500,
    workY = 242;
  const announce = (message: string, tone = "click", article?: Story) => {
    event = message;
    serial++;
    sound = tone;
    if (article) story = article;
  };
  const scene = river(undefined, (source, target) =>
    announce(source.word + " woke " + target.word, "wake"),
  );
  scene.lineUp();
  scene.setRoute({ x: mirror(68), y: 294 }, { x: mirror(940), y: 274 });
  function place(idea: Idea, x: number, y: number, role: Label["role"], letter?: Placement) {
    scene.drop(idea, { x, y });
    const item = scene.props.at(-1)!;
    labels.set(item, {
      id: ++id,
      role,
      owner: letter?.author ?? -1,
      editor: letter?.editor ?? -1,
      letter,
      phrase: letter?.phrase ?? idea.name,
    });
    return item;
  }
  const road = proof("muddy boardwalk");
  Object.assign(road, { w: 320, h: 16, oneWay: false });
  const roadPiece = place(road, 500, 328, "road");
  const deck = proof("fixed plank");
  Object.assign(deck, {
    w: [166, 118, 115, 153, 130, 114, 133, 168][land],
    h: 16,
    conveyor: reverse ? -60 : 60,
  });
  const ferry = place(deck, 500, 250, "deck");
  ferry.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
  const spans = terrain(land, variant, seed).map((span) => {
    const plank = proof("fixed plank");
    Object.assign(plank, {
      w: span.width,
      h: 12,
      oneWay: true,
      name: span.material + " walkway",
      conveyor: span.speed,
      friction: span.material === "ice" ? 0 : 0.95,
    });
    const ledge = place(plank, span.x, span.y, "span");
    if (span.travelX || span.travelY)
      ledge.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
    return { ...span, ledge };
  });
  const shift = ((seed % 5) - 2) * 12;
  const stock = (name: string, x: number, y: number, role: Label["role"] = "stock") =>
    place(proof(name), mirror(x), y, role);
  if (variant === 1 || variant === 4)
    scene.setParcel({
      x: mirror((variant === 1 ? 735 : 330) + shift),
      y: variant === 1 ? 290 : 201,
    });
  if (variant === 2) {
    stock("triggered tiny bell", 220, 249, "switch");
    scene.requireSwitch = true;
  }
  if (variant === 3 || variant === 5) {
    stock("apple", 242 + shift, 286, "snack");
    if (variant === 5) stock("apple", 752 - shift, 230, "snack");
    scene.snackGoal = variant === 3 ? 1 : 2;
  }
  // Residents keep working on both clocks. The upper deck moves separately from the
  // protected street. A stalled shortcut can never remove the ordinary crossing.
  if (land === 0 && !course.pieces.some((p) => /\bheron$/i.test(p.phrase)))
    stock("sleepy magnetic heron", 576, 135);
  if (land === 1) stock("basket", 495, 192);
  if (land === 2) stock("sleepy bat", 536, 118);
  if (land === 3) stock("tiny wooden crate", 487, 184);
  if (land === 4) stock("tiny sled", 270, 281);
  if (land === 5) stock("lamp", 685, 275);
  if (land === 6) stock("tiny iron ladder", 447, 185);
  if (land === 7) stock("sled", 252, 242);
  if (seed >= 9 ** 5) {
    const suppliesIndex = seed % 9;
    stock(supplies[suppliesIndex] ?? "tiny crate", 799, 132);
  }
  const prior = crew.map(() => 0);
  const finish = crew.map<number | null>(() => null);
  const posed = crew.map(() => 0);
  const attempted = new Set<string>();
  const facts = new Set<string>();
  const subjects = new Set<string>();
  const applied = new Set<string>();
  const falling = crew.map(() => 0),
    landed = crew.map(() => 0);
  for (const p of course.pieces) {
    subjects.add(p.phrase);
    facts.add("printed");
    if (typeof p.editor === "number") facts.add("edited");
  }
  for (const letter of course.pieces)
    place(proof(letter.phrase, letter.facing), letter.x, letter.y, "press", letter);
  scene.startRace();
  const courseCopy = structuredClone(course);
  // Labels for edits refer to the copy that becomes the next reproducible start.
  for (const meta of labels.values())
    if (meta.letter) meta.letter = courseCopy.pieces[course.pieces.indexOf(meta.letter)];
  function print(
    requests: Map<number, Stamp>,
    build: boolean,
    balances: number[],
    messages: string[],
  ) {
    const plans: { seat: number; next: Idea; at: Point; item?: Prop; letter: Placement }[] = [];
    for (const [seat, stamp] of requests) {
      messages[seat] = "No stamps left";
      if ((!balances[seat] && !(build && stamp.target)) || (!build && finish[seat] !== null))
        continue;
      const body = scene.racers[seat].body.translation();
      const item = scene.props.find((p) => labels.get(p)?.id === stamp.target);
      const meta = item && labels.get(item);
      const at = item ? item.body.translation() : { x: round(stamp.x), y: round(stamp.y) };
      if (!build && dist(at, body) > reach + 1) {
        messages[seat] = "Out of reach · Move closer";
        continue;
      }
      if (stamp.target && (!item || !meta || !["press", "stock"].includes(meta.role))) {
        messages[seat] = "Choose a loose object or a print";
        continue;
      }
      if (item && scene.racers.some((r) => r.cargo?.item === item)) {
        messages[seat] = "Drop the object first";
        continue;
      }
      if (build && item && !meta?.letter) {
        messages[seat] = "Only printed objects can be revised before launch";
        continue;
      }
      let next: Idea;
      try {
        next = proof(stamp.phrase, stamp.facing, item);
      } catch {
        messages[seat] = repair(stamp.phrase);
        continue;
      }
      if (!item && !footprint(next, at.x, at.y)) {
        messages[seat] = "Keep clear of the start, ground and postbox";
        continue;
      }
      if (!item && !scene.fits(next, at)) {
        messages[seat] = "Occupied · Aim at open space";
        continue;
      }
      if (item && next.name === item.name) {
        messages[seat] = "Already " + next.name;
        continue;
      }
      if (item && meta?.letter && build && !footprint(next, meta.letter.x, meta.letter.y)) {
        messages[seat] = "Needs more space at the original print";
        continue;
      }
      if (item && (at.x < 95 || at.x > 902)) {
        messages[seat] = "Keep the entrance and exit clear";
        continue;
      }
      const phrase = item ? next.name : stamp.phrase;
      if (phrase.length > 64) {
        messages[seat] = "Try a shorter phrase";
        continue;
      }
      plans.push({
        seat,
        next,
        at,
        item,
        letter: { x: at.x, y: at.y, phrase, facing: stamp.facing, author: meta?.owner ?? seat },
      });
    }
    for (const plan of plans) {
      const { seat, next, at, item, letter } = plan;
      const contested = plans.filter(
        (p) =>
          p !== plan &&
          ((item && p.item === item) ||
            (!item &&
              !p.item &&
              Math.abs(at.x - p.at.x) < (next.w + p.next.w) / 2 &&
              Math.abs(at.y - p.at.y) < (next.h + p.next.h) / 2)),
      );
      if (contested.length) {
        const own = dist(scene.racers[seat].body.translation(), at);
        const closest = Math.min(
          ...contested.map((p) => dist(scene.racers[p.seat].body.translation(), p.at)),
        );
        if (own >= closest - 0.001) {
          messages[seat] = "Contested · Move closer and retry";
          continue;
        }
      }
      if (item) {
        const meta = labels.get(item)!;
        if (!scene.edit(item, next)) {
          messages[seat] = "Needs more space";
          continue;
        }
        woken.delete(item);
        meta.phrase = letter.phrase;
        meta.editor = seat;
        if (build && meta.letter)
          Object.assign(meta.letter, {
            phrase: letter.phrase,
            facing: letter.facing,
            editor: seat,
          });
      } else {
        if (!scene.fits(next, at)) {
          messages[seat] = "Occupied · Aim at open space";
          continue;
        }
        place(next, at.x, at.y, "press", letter);
        if (build) courseCopy.pieces.push(letter);
      }
      attempted.add(letter.phrase);
      if (seat === 0) {
        facts.add(item ? "edited" : "printed");
        subjects.add(letter.phrase);
      }
      if (!build || !item) balances[seat]--;
      posed[seat] = tick + 32;
      messages[seat] = crew[seat] + (item ? " revised " : " stamped ") + letter.phrase;
      announce(messages[seat], "print");
    }
  }
  function incident(title: string, p: Prop, other = -1) {
    const meta = labels.get(p)!;
    const name = meta.owner < 0 ? "Residents" : crew[meta.owner];
    return {
      title,
      phrase: meta.phrase,
      star: meta.owner,
      other,
      detail:
        name +
        " supplied the " +
        meta.phrase +
        (other < 0 ? "" : " · " + crew[other] + " made contact"),
    };
  }
  const woken = new Map<Prop, { seat: number; source: Label }>();
  let machineTimer = 0;
  // Each stop has a resident with a real job cycle. Returning to the machine
  // replenishes power or changes its load, and riders can interrupt the routine.
  let working = true,
    loads = 0,
    service = 0,
    power = 1;
  const worker = { x: 348, y: 320, load: "", task: "" };
  let repaired = false;
  let cooling = 0;
  const cargo = ["log", "apple", "clapper", "fruit", "tray", "lamp", "iron pin", "sled"];
  function work() {
    const time = tick / hz;
    service += ((1.45 + variant * 0.14) * power) / hz;
    const angle = service + (seed % 8) * 0.5;
    const nearby = scene.props.filter(
      (p) =>
        p !== ferry &&
        labels.get(p)?.role !== "road" &&
        Math.abs(p.body.translation().x - 500) < 215,
    );
    const heavy = nearby.find(
      (p) =>
        p.heavy &&
        p.body.translation().y >= workY - 90 &&
        Math.abs(p.body.translation().x - workX) < 110,
    );
    const onTop = scene.racers.findIndex((r) => r.standing === ferry);
    const held = (p: Prop) => scene.racers.some((r) => r.cargo?.item === p);
    const stop = [440, 470, 455, 465, 445, 642, 550, 507][land];
    const target = working ? stop : 317;
    worker.x += clamp(target - worker.x, -120 / hz, 120 / hz);
    worker.y = 320;
    const unload = working && worker.x === stop;
    if (unload) {
      loads++;
      working = false;
    }
    if (worker.x === 317) working = true;
    worker.load = working ? cargo[land] : "";
    worker.task = working ? "Loading" : "Returning";
    power = 1;
    workX = 500 + Math.sin(angle) * 110;
    workY = 248 + Math.cos(angle) * 9;
    switch (land) {
      case 0: {
        if (unload) cooling = tick + hz;
        power = active ? (cooling > tick ? 1.3 : 0.72) : 0;
        worker.task = active ? "Feeding the wheel" : "Repairing";
        const bird = nearby.find(
          (p) =>
            p.magnetic && !p.sleeping && dist(p.body.translation(), { x: workX, y: workY }) < 300,
        );
        if (bird && !course.wooden && active) {
          active = false;
          facts.add("altered");
          applied.add(bird.name);
          const cause = woken.get(bird);
          const story = incident(
            bird.word === "heron"
              ? "Local bird takes ferry apart before breakfast"
              : "Mill pin leaves its post",
            bird,
          );
          if (cause) {
            story.other = cause.seat === -1 ? cause.source.owner : cause.seat;
            const who =
              cause.seat >= 0
                ? crew[cause.seat] + " landed on the "
                : cause.source.owner >= 0
                  ? crew[cause.source.owner] + " printed the "
                  : "A falling ";
            story.detail += " · " + who + cause.source.phrase + " that woke it";
          }
          announce(story.title, "pin", story);
          const pin = proof("iron pin");
          pin.oneWay = true;
          place(pin, workX, workY - 22, "stock");
        }
        if (!active && unload && !bird) {
          const loose = nearby.find((p) => p.word === "pin" && !held(p) && !p.fixed);
          if (loose) {
            scene.remove(loose);
            active = true;
            repaired = true;
            facts.add("replaced");
            announce("The miller replaced the loose pin", "click");
          }
        }
        if (!active) {
          workX = 345;
          workY = 256;
        }
        machine = active
          ? course.wooden
            ? "Wooden pin · immune"
            : repaired
              ? "Pin replaced"
              : "Iron pin · engaged"
          : "Pin out · ferry stalled";
        break;
      }
      case 1:
        workX = 500 + Math.sin(angle) * 42;
        if (active && heavy) {
          facts.add("altered");
          applied.add(heavy.name);
        }
        if (!active && !heavy) {
          facts.add("unloaded");
          announce("The picker lifts off", "launch");
        }
        active = !heavy;
        power = active ? 1 : 0.25;
        workY = heavy ? 294 : 208 + Math.sin(angle) * 52 + (loads % 3) * 7;
        worker.task = heavy ? "Waiting for help" : "Fruit picker";
        if (!working) {
          worker.y = workY - 8;
          worker.load = "apple";
        }
        if (heavy && machineTimer < tick) {
          announce("Fruit lift grounded", "hit", incident("Fruit lift meets its match", heavy));
          machineTimer = tick + 300;
        }
        machine = heavy ? "Overloaded" : "Fruit lift";
        break;
      case 2: {
        const padded = nearby.find((p) => p.modifiers.includes("padded"));
        const loud = nearby.some((p) => p.noise > 0 || (labels.get(p)?.pulse ?? 0) > tick);
        const bat = nearby.find((p) => p.word === "bat");
        if (unload && !padded) cooling = tick + hz;
        active = loud || (!padded && tick < cooling);
        if (padded) {
          facts.add("altered");
          applied.add(padded.name);
        }
        worker.task = padded ? "Muted" : "Bell keeper";
        if (bat?.sleeping && active) {
          scene.edit(bat, proof("awake bat"));
          facts.add("roost");
          announce("The roost wakes", "bell");
        }
        if (active && tick > machineTimer) {
          announce("Bell across the ravine", "bell");
          machineTimer = tick + 170;
        }
        if (!active) workX = 500;
        machine = active ? "Bell ringing" : padded ? "Padded · silent" : "Listening";
        break;
      }
      case 3:
        workX = 500 + Math.sin(angle) * 65;
        workY = heavy ? 288 : 230 + Math.cos(angle * 0.8) * 42 + (loads % 3) * 6;
        if (heavy) {
          facts.add("altered");
          applied.add(heavy.name);
        }
        worker.y = workY - 8;
        worker.task = "Weighing fruit";
        machine = heavy ? "Counter weighed down" : workY > 230 ? "Low tide" : "High tide";
        break;
      case 4: {
        const tray = nearby.find(
          (p) =>
            p.word === "tray" &&
            Math.abs(p.body.translation().x - 480) < p.w / 2 + 30 &&
            p.body.translation().y >= 155,
        );
        if (unload) cooling = tick + Math.round(1.4 * hz);
        active = tick < cooling;
        worker.task = active ? "Cooling" : "Stoking";
        if (tray && active) {
          applied.add(tray.name);
          facts.add("altered");
          facts.add("diverted");
        }
        workX = tray ? 625 : 480;
        workY = 252;
        for (const [seat, r] of scene.racers.entries()) {
          const v = r.body.translation();
          if (!active || r.finished || Math.abs(v.x - workX) > 40 || v.y < 170 || v.y > 310)
            continue;
          r.body.setLinvel({ x: r.body.linvel().x, y: -344 }, true);
          if (tray && tick > machineTimer) {
            announce(
              "Steam diverted",
              "launch",
              incident("Tray sends a courier skyward", tray, seat),
            );
            machineTimer = tick + 200;
          }
        }
        machine = !active ? "Boiler warming" : tray ? "Jet redirected" : "Steam vent";
        break;
      }
      case 5: {
        const lamp = scene.props.findLast((p) => p.glow > 0 && !p.switchedOff);
        const shade = nearby.find((p) => p.word === "shade");
        worker.task = lamp && held(lamp) ? "Lamp borrowed" : "Guiding lights";
        worker.load = "";
        if (lamp && !held(lamp) && !lamp.fixed && labels.get(lamp)?.role === "stock") {
          const pos = lamp.body.translation();
          lamp.body.setLinvel({ x: (worker.x + 25 - pos.x) * 6, y: (260 - pos.y) * 10 }, true);
        }
        if (shade || (lamp && held(lamp))) {
          facts.add("altered");
          applied.add((shade ?? lamp)!.name);
        }
        active = !!lamp;
        if (lamp && !shade) facts.add("lit");
        workX = shade
          ? 1000 - shade.body.translation().x
          : lamp
            ? clamp(lamp.body.translation().x, 210, 790)
            : 500;
        workY = 230 + Math.sin(angle) * 24;
        machine = shade ? "Swarm avoids shade" : lamp ? "Swarm follows lamp" : "Lamp out";
        break;
      }
      case 6: {
        worker.task = "Sorting scrap";
        const iron = nearby.findLast(
          (p) => p.metal && !p.fixed && !scene.racers.some((r) => r.cargo?.item === p),
        );
        if (iron) {
          if (labels.get(iron)?.role === "press") {
            facts.add("altered");
            applied.add(iron.name);
          }
          const pos = iron.body.translation();
          iron.body.setLinvel({ x: (workX - pos.x) * 3, y: (workY - 42 - pos.y) * 6 }, true);
          if (unload && !held(iron) && labels.get(iron)?.role === "stock") {
            const spark = iron.body.translation();
            iron.body.setTranslation({ x: 720, y: spark.y }, true);
            iron.body.setLinvel({ x: 58, y: 0 }, true);
            announce("Crane unloaded scrap", "chain");
          }
          if (tick > machineTimer) {
            announce(
              "Crane found " + iron.word,
              "chain",
              incident("Crane snags the " + iron.word, iron),
            );
            machineTimer = tick + 390;
          }
        }
        machine = iron ? "Lifting " + iron.word : "Sorting scrap";
        break;
      }
      case 7:
        worker.task = active ? "Testing ice" : "Convoy halted";
        if (heavy && active) {
          active = false;
          facts.add("altered");
          applied.add(heavy.name);
          announce("Ice cracked", "hit", incident("A heavy load splits the ice", heavy));
        }
        workX = 500;
        workY = active ? 254 : 359;
        if (active && unload) {
          const sled = scene.props.find((p) => p.word === "sled" && !held(p) && !p.fixed);
          if (sled) sled.body.setLinvel({ x: reverse ? -213 : 213, y: -270 }, true);
        }
        machine = active ? "Thin ice" : "Cracked · take the street";
    }
    if (onTop === 0) facts.add("shortcut");
    ferry.body.setNextKinematicTranslation({ x: workX, y: workY });
    for (const [index, span] of spans.entries()) {
      if (!span.travelX && !span.travelY) continue;
      const wave = Math.sin(angle + index * Math.PI);
      span.ledge.body.setNextKinematicTranslation({
        x: span.x + span.travelX * wave,
        y: span.y - (span.travelY * (1 + wave)) / 2,
      });
    }
    if (onTop >= 0 && land === 3 && workY < 208 && !story) {
      story = {
        title: "Market customer rides the counter",
        detail: crew[onTop] + " caught high tide",
        phrase: "",
        star: onTop,
        other: -1,
      };
    }
  }
  function contacts() {
    for (const p of scene.props) {
      const meta = labels.get(p)!;
      if (p.instrument !== "drum" && !p.word.endsWith("pan")) continue;
      const seat = scene.racers.findIndex((r) => r.standing === p && !r.finished);
      // Measure the impact after the solver step. An elevated deck can catch
      // the drum before it touches the street. Being carried is not a beat.
      const speed = p.body.linvel().y;
      const hit =
        seat >= 0 ||
        (!p.fixed &&
          (meta.fallSpeed ?? 0) - speed > 120 &&
          !scene.racers.some((r) => r.cargo?.item === p));
      meta.fallSpeed = speed;
      if (hit && !meta.wasHit) {
        if (!p.modifiers.includes("padded") && !p.modifiers.includes("silent")) {
          meta.pulse = tick + 35;
          const source = p.body.translation();
          for (const q of scene.props) {
            if (!q.sleeping || dist(q.body.translation(), source) > 300) continue;
            let awake: Idea;
            try {
              awake = proof("awake", 1, q);
            } catch {
              continue;
            }
            if (scene.edit(q, awake)) {
              applied.add(p.name);
              if (q.word === "bat") facts.add("roost");
              woken.set(q, { seat, source: { ...meta } });
              announce(
                p.word + " woke " + q.word,
                "wake",
                incident("A " + p.word + " wakes the " + q.word, p, seat),
              );
            }
          }
        }
      }
      // Upstream instruments normally sound continuously. A drum needs an impact here.
      p.noise = 0;
      meta.wasHit = hit;
    }
  }
  function advance(masks: number[]) {
    tick++;
    work();
    contacts();
    const moves = masks.map((mask, i) => controller(mask, prior[i]));
    const { notices, events } = scene.race(moves);
    if (notices.length) announce(notices[0], "grab");
    if (events.length)
      announce("P" + events[0].users.join(" + P") + " used " + events[0].device.word, "click");
    scene.racers.forEach((r, i) => {
      const vy = r.body.linvel().y;
      if (falling[i] > 235 && Math.abs(vy) < 15) landed[i] = tick + 28;
      falling[i] = vy;
      prior[i] = masks[i];
      if (r.finished && finish[i] === null) {
        finish[i] = tick;
        announce(crew[i] + " delivered in " + (tick / hz).toFixed(2) + "s", "finish");
      }
      if (i === 0) {
        if (r.finished) facts.add("delivered");
        if (r.collected) facts.add("parcel");
        if (r.switched) facts.add("switched");
        if (r.snacks.size) facts.add("snack");
        if (r.cargo) {
          facts.add("held");
          subjects.add(r.cargo.item.name);
          applied.add(r.cargo.item.name);
        }
        if (r.standing && labels.get(r.standing)?.role === "press") {
          subjects.add(r.standing.name);
          applied.add(r.standing.name);
        }
      }
    });
    for (const prop of [...scene.props]) {
      const at = prop.body.translation();
      if (at.y > 530) scene.remove(prop);
      // Return loose cargo rolling into the common start or postbox. A tipped
      // basket can be taller than a jump and jam the last few pixels of a bank.
      else if (!prop.fixed && at.y > 190 && !scene.racers.some((r) => r.cargo?.item === prop)) {
        const angle = prop.body.rotation();
        const extent =
          (Math.abs(Math.cos(angle)) * prop.w + Math.abs(Math.sin(angle)) * prop.h) / 2;
        const side = at.x - extent < 100 ? 1 : at.x + extent > 900 ? -1 : 0;
        if (side && prop.body.linvel().x * side < 100)
          prop.body.setLinvel({ x: side * 134, y: prop.body.linvel().y }, true);
      }
    }
  }
  function cpu(seat: number) {
    const r = scene.racers[seat];
    // Each courier reads the same field. Their hesitation and shortcut choices
    // rotate with the trip so the same seat never gets a guaranteed CPU advantage.
    if (r.finished || tick < ((seed + seat * 17) % 63) + 18) return 0;
    const at = r.body.translation();
    const speed = r.body.linvel();
    const needsSwitch = scene.requireSwitch && !r.switched;
    const target =
      (needsSwitch ? scene.nearestDevice(at) : undefined) ??
      scene.nextSnack(at, r) ??
      (!r.collected ? scene.parcel : undefined) ??
      scene.flag;
    const dx = target.x - at.x;
    if (r.standing && target.y - at.y > 51 && Math.abs(dx) < 50) return 8;
    const style = (seat + seed) % 6;
    const toDeck = (workX - at.x) * Math.sign(dx);
    const canRide = active && toDeck > 0 && toDeck < 160 && workY > 217;
    const obstacle = scene.props.some((p) => {
      if (p.pickupOnly || p === ferry || p === roadPiece) return false;
      const pos = p.body.translation();
      const gap = (pos.x - at.x) * Math.sign(dx) - p.w / 2;
      return gap > 0 && gap < 58 && Math.abs(pos.y - at.y) < 30;
    });
    const up =
      r.grace &&
      ((target.y < at.y - 32 && Math.abs(dx) < 90) ||
        (Math.abs(speed.x) < 12 && Math.abs(dx) > 30) ||
        (obstacle && style !== 5 && Math.abs(dx) > 115) ||
        (canRide && style < 3 && at.y > 259) ||
        (Math.abs(at.x - 500) < [241, 212, 170, 121, 88, 40][style] && at.y > 266));
    return (
      (dx < 0 ? 1 : 2) |
      (up ? 4 : 0) |
      (needsSwitch && r.target ? 16 : 0) |
      ((r.cargo ? Math.abs(dx) < 105 : r.nearby && Math.abs(dx) > 129 && Math.abs(speed.x) < 8)
        ? 32
        : 0)
    );
  }
  function view(): Frame {
    const objects = scene.props.map((p) => {
      const meta = labels.get(p)!;
      const pos = p.body.translation();
      return {
        x: round(pos.x),
        y: round(pos.y),
        w: round(p.w),
        h: round(p.h),
        a: round(p.body.rotation() * 100) / 100,
        id: meta.id,
        word: meta.phrase,
        owner: meta.owner,
        editor: meta.editor,
        holder: scene.racers.findIndex((r) => r.cargo?.item === p),
        role: meta.role,
        off: !!p.switchedOff,
        asleep: p.sleeping,
        pulse: (meta.pulse ?? 0) > tick,
        facing: meta.letter?.facing ?? Math.sign(p.speed || 1),
      };
    });
    const runners = scene.racers.map((r, i) => {
      const v = r.body.linvel(),
        p = r.body.translation();
      const pose = r.finished
        ? "win"
        : posed[i] > tick
          ? "print"
          : r.cargo
            ? "grab"
            : landed[i] > tick && Math.abs(v.y) < 25
              ? "land"
              : Math.abs(v.y) > 25
                ? "jump"
                : Math.abs(v.x) > 10
                  ? "run"
                  : "idle";
      const goal = r.finished
        ? "Delivered"
        : scene.parcel && !r.collected
          ? "Parcel"
          : scene.requireSwitch && !r.switched
            ? "Use switch"
            : scene.snackCount(r) < scene.snackGoal
              ? "Snacks " + scene.snackCount(r) + "/" + scene.snackGoal
              : "Postbox";
      return { x: round(p.x), y: round(p.y), pose, facing: r.facing, done: r.finished, goal };
    });
    return {
      tick,
      land,
      objects,
      runners,
      machine,
      active,
      workX: round(workX),
      workY: round(workY),
      worker: {
        ...worker,
        x: round([1, 3].includes(land) && worker.y < 320 ? workX - 30 : worker.x),
      },
      event,
      sound,
      serial,
      parcel: scene.parcel,
      flag: scene.flag,
      origin: scene.startPoint,
      wooden: course.wooden,
    };
  }
  return {
    advance,
    cpu,
    print,
    view,
    finish,
    attempted,
    get result() {
      return {
        facts: [...facts, ...(facts.has("altered") ? [] : ["intact"])],
        subjects: [...subjects],
        applied: [...applied],
      };
    },
    course: courseCopy,
    dispose: scene.dispose,
    get story() {
      return story;
    },
  };
}
