import R from "@dimforge/rapier2d-deterministic-compat";
import { type Idea, type Point, type Prop, river } from "../games/edition/river.ts";
import { type Composition, crew, type Placement } from "./edition.ts";
import { footprint, proof, reach, repair, type Stamp } from "./printing.ts";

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
  phrase: string;
  letter?: Placement;
  role: "press" | "deck" | "road" | "stock" | "switch" | "snack";
  pulse?: number;
  wasHit?: boolean;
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
      letter,
      phrase: letter?.phrase ?? idea.name,
    });
    return item;
  }
  const road = proof("muddy boardwalk");
  Object.assign(road, { w: 320, h: 16, oneWay: false });
  place(road, 500, 328, "road");
  const deck = proof("fixed plank");
  Object.assign(deck, {
    w: [166, 118, 115, 153, 130, 114, 133, 168][land],
    h: 16,
    conveyor: reverse ? -60 : 60,
  });
  const ferry = place(deck, 500, 250, "deck");
  ferry.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
  const shift = ((seed % 5) - 2) * 12;
  const stock = (name: string, x: number, y: number, role: Label["role"] = "stock") =>
    place(proof(name), mirror(x), y, role);
  if (variant === 1 || variant === 4)
    scene.setParcel({
      x: mirror((variant === 1 ? 735 : 330) + shift),
      y: variant === 1 ? 290 : 201,
    });
  if (variant === 2) {
    stock("triggered tiny bell", 220, 288, "switch");
    scene.requireSwitch = true;
  }
  if (variant === 3 || variant === 5) {
    stock("apple", 242 + shift, 286, "snack");
    if (variant === 5) stock("apple", 752 - shift, 230, "snack");
    scene.snackGoal = variant === 3 ? 1 : 2;
  }
  // Residents keep working on both clocks. The upper deck moves separately from the
  // protected street. A stalled shortcut can never remove the ordinary crossing.
  if (land === 0) stock("sleepy magnetic heron", 576, 135);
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
        if (build && meta.letter)
          Object.assign(meta.letter, { phrase: letter.phrase, facing: letter.facing });
      } else {
        if (!scene.fits(next, at)) {
          messages[seat] = "Occupied · Aim at open space";
          continue;
        }
        place(next, at.x, at.y, "press", letter);
        if (build) courseCopy.pieces.push(letter);
      }
      attempted.add(letter.phrase);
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
  function work() {
    const time = tick / hz;
    const angle = time * (1.45 + variant * 0.14) + (seed % 8) * 0.5;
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
    workX = 500 + Math.sin(angle) * 110;
    workY = 248 + Math.cos(angle) * 9;
    switch (land) {
      case 0: {
        const bird = nearby.find(
          (p) =>
            p.magnetic && !p.sleeping && dist(p.body.translation(), { x: workX, y: workY }) < 300,
        );
        if (bird && !course.wooden && active) {
          active = false;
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
        if (!active) {
          workX = 345;
          workY = 204;
        }
        machine = active
          ? course.wooden
            ? "Wooden pin · immune"
            : "Iron pin · engaged"
          : "Pin out · ferry stalled";
        break;
      }
      case 1:
        workX = 500 + Math.sin(angle) * 42;
        active = !heavy;
        workY = heavy ? 294 : 208 + Math.sin(angle) * 52;
        if (heavy && machineTimer < tick) {
          announce("Fruit lift grounded", "hit", incident("Fruit lift meets its match", heavy));
          machineTimer = tick + 300;
        }
        machine = heavy ? "Overloaded" : "Fruit lift";
        break;
      case 2: {
        const padded = nearby.find((p) => p.modifiers.includes("padded"));
        const loud = nearby.some((p) => p.noise > 0);
        const bat = nearby.find((p) => p.word === "bat");
        active = loud || (!padded && Math.sin(angle) > 0.7);
        if (bat?.sleeping && active) {
          scene.edit(bat, proof("awake bat"));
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
        workY = heavy ? 288 : 230 + Math.cos(angle * 0.8) * 42;
        machine = heavy ? "Counter weighed down" : workY > 230 ? "Low tide" : "High tide";
        break;
      case 4: {
        const tray = nearby.find(
          (p) => p.word === "tray" && Math.abs(p.body.translation().x - 480) < 80,
        );
        workX = tray ? 625 : 480;
        workY = 252;
        for (const [seat, r] of scene.racers.entries()) {
          const v = r.body.translation();
          if (r.finished || Math.abs(v.x - workX) > 40 || v.y < 170 || v.y > 310) continue;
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
        machine = tray ? "Jet redirected" : "Steam vent";
        break;
      }
      case 5: {
        const lamp = scene.props.findLast((p) => p.glow > 0 && !p.switchedOff);
        const shade = nearby.find((p) => p.word === "shade");
        active = !!lamp;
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
        const iron = nearby.find(
          (p) => p.metal && !p.fixed && !scene.racers.some((r) => r.cargo?.item === p),
        );
        if (iron) {
          const pos = iron.body.translation();
          iron.body.setLinvel({ x: (workX - pos.x) * 3, y: (workY - 42 - pos.y) * 6 }, true);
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
        if (heavy && active) {
          active = false;
          announce("Ice cracked", "hit", incident("A heavy load splits the ice", heavy));
        }
        workX = 500;
        workY = active ? 254 : 359;
        machine = active ? "Thin ice" : "Cracked · take the street";
    }
    ferry.body.setNextKinematicTranslation({ x: workX, y: workY });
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
      const hit =
        seat >= 0 ||
        (!p.fixed && p.body.linvel().y > 120 && p.body.translation().y + p.h / 2 > 313);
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
      prior[i] = masks[i];
      if (r.finished && finish[i] === null) {
        finish[i] = tick;
        announce(crew[i] + " delivered in " + (tick / hz).toFixed(2) + "s", "finish");
      }
    });
    for (const prop of [...scene.props]) {
      if (prop.body.translation().y > 530) scene.remove(prop);
    }
  }
  function cpu(seat: number) {
    const r = scene.racers[seat];
    if (r.finished || tick < ((seed + seat * 11) % 47) + 12) return 0;
    const at = r.body.translation();
    const speed = r.body.linvel();
    const needsSwitch = scene.requireSwitch && !r.switched;
    const target =
      (needsSwitch ? scene.nearestDevice(at) : undefined) ??
      scene.nextSnack(at, r) ??
      (!r.collected ? scene.parcel : undefined) ??
      scene.flag;
    const dx = target.x - at.x;
    const up =
      r.grace &&
      ((target.y < at.y - 32 && Math.abs(dx) < 90) ||
        (Math.abs(speed.x) < 12 && Math.abs(dx) > 30) ||
        (Math.abs(at.x - 500) < 235 && seat % 3 !== 1 && at.y > 270) ||
        (Math.abs(at.x - 500) < 110 && at.y > 265));
    return (
      (dx < 0 ? 1 : 2) |
      (up ? 4 : 0) |
      (needsSwitch && r.target ? 16 : 0) |
      (r.nearby && Math.abs(speed.x) < 8 ? 32 : 0)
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
    course: courseCopy,
    dispose: scene.dispose,
    get story() {
      return story;
    },
  };
}
