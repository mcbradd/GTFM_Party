import { canTurn, flagTask, describe as parseNoun, type river } from "./river";

type Scene = ReturnType<typeof river>;
const single = ".one";
const prefix = "#challenge=1.";
const delivery = "#challenge=2.";
const moving = "#challenge=3.";

// Only transport the maker's public phrases and starting poses. Rebuild bodies from
// this build's dictionary, never deserialize an external physics snapshot.
export function challengeLink(scene: Scene) {
  const start = scene.hero.translation();
  const objects = scene.props.map((p) => {
    const { x, y } = p.body.translation();
    const velocity = p.body.linvel();
    const cargo = p.grip ? scene.props.findIndex((item) => item.body.handle === p.grip?.cargo) : -1;
    return [
      p.name,
      x,
      y,
      p.body.rotation(),
      velocity.x,
      velocity.y,
      p.body.angvel(),
      Math.sign(p.speed),
      p.burning,
      p.heat,
      p.fuel,
      cargo,
      p.grip?.length ?? 0,
      !!p.hydrated,
    ];
  });
  const carrier = scene.parcelCarrier;
  const parcel = scene.parcel;
  const data = [
    start.x,
    start.y,
    scene.flagAnchor.x,
    scene.flagAnchor.y,
    ...(carrier ? [scene.props.indexOf(carrier)] : parcel ? [parcel.x, parcel.y] : []),
    ...objects,
  ];
  return (
    location.origin +
    location.pathname +
    (carrier ? moving : parcel ? delivery : prefix) +
    encodeURIComponent(JSON.stringify(data)) +
    (scene.requiredCargo ? ".carry" + scene.props.indexOf(scene.requiredCargo) : "") +
    (scene.protectedObject ? ".keep" + scene.props.indexOf(scene.protectedObject) : "") +
    (scene.flagCarrier ? ".chase" + scene.props.indexOf(scene.flagCarrier) : "") +
    (scene.flagSwitch ? ".switch" + scene.props.indexOf(scene.flagSwitch) : "") +
    (scene.taskFinish ? ".task" : "") +
    (scene.secondTask ? ".also" + scene.props.indexOf(scene.secondTask) : "") +
    (scene.zoneLeft === undefined ? "" : ".zone" + scene.zoneLeft) +
    (scene.singleCreation ? single : "")
  );
}

function check(valid: unknown): asserts valid {
  if (!valid) throw Error("Invalid challenge");
}
function number(value: unknown, min: number, max: number): number {
  check(typeof value === "number" && Number.isFinite(value) && value >= min && value <= max);
  return value;
}
export function openChallenge(scene: Scene, hash: string) {
  const limited = hash.endsWith(single);
  if (limited) hash = hash.slice(0, -single.length);
  const zone = /\.zone(\d{1,3})$/.exec(hash);
  if (zone) hash = hash.slice(0, zone.index);
  const second = /\.also(\d{1,2})$/.exec(hash);
  if (second) hash = hash.slice(0, second.index);
  const task = hash.endsWith(".task");
  if (task) hash = hash.slice(0, -5);
  const gate = /\.switch(\d{1,2})$/.exec(hash);
  if (gate) hash = hash.slice(0, gate.index);
  const chase = /\.chase(\d{1,2})$/.exec(hash);
  if (chase) hash = hash.slice(0, chase.index);
  const keep = /\.keep(\d{1,2})$/.exec(hash);
  if (keep) hash = hash.slice(0, keep.index);
  const carry = /\.carry(\d{1,2})$/.exec(hash);
  if (carry) hash = hash.slice(0, carry.index);
  const version = [prefix, delivery, moving].find((v) => hash.startsWith(v));
  check(version && hash.length <= 8192);
  const data: unknown = JSON.parse(decodeURIComponent(hash.slice(version.length)));
  check(Array.isArray(data));
  const [sx, sy, fx, fy, ...objects] = data;
  const carrier = version === moving ? number(objects.shift(), 0, 11) : undefined;
  const parcel =
    version === delivery
      ? { x: number(objects.shift(), 20, 980), y: number(objects.shift(), 28, 296) }
      : undefined;
  check(objects.length >= 1 && objects.length <= 12);
  const start = { x: number(sx, 16, 984), y: number(sy, 28, 296) };
  const flag = { x: number(fx, 16, 984), y: number(fy, 72, 296) };
  check(!scene.routeError(start) && !scene.routeError(flag, start));
  scene.singleCreation = limited;
  scene.zoneLeft = zone ? number(Number(zone[1]), 0, 1000 - scene.zoneWidth) : undefined;
  scene.setRoute(start, flag);
  if (carrier !== undefined) check(Number.isInteger(carrier) && carrier < objects.length);
  const grips: [number, number, number][] = [];
  for (const row of objects) {
    check(Array.isArray(row) && row.length === 14);
    const [phrase, x, y, angle, vx, vy, spin, direction, lit, heat, fuel, cargo, length, hydrated] =
      row;
    check(typeof phrase === "string" && phrase.length > 0 && phrase.length <= 64);
    const idea = parseNoun(phrase);
    // Older links used the plain noun before these objects gained a default lock.
    const legacyLock =
      ["lock", "padlock", "cash box", "strongbox"].includes(idea.word) &&
      idea.modifiers.at(-1) === "locked" &&
      phrase === [...idea.modifiers.slice(0, -1), idea.word].join(" ");
    check(
      (idea.name === phrase || legacyLock) &&
        typeof lit === "boolean" &&
        (!lit || idea.flame || idea.flammable),
    );
    const position = { x: number(x, 0, 1000), y: number(y, -480, 650) };
    const rotation = number(angle, -3.142, 3.142);
    check(scene.canRestore(idea, position, rotation));
    scene.drop(idea, position, rotation);
    const prop = scene.props.at(-1)!;
    prop.body.setLinvel({ x: number(vx, -4000, 4000), y: number(vy, -4000, 4000) }, true);
    prop.body.setAngvel(number(spin, -200, 200), true);
    check(
      direction === Math.sign(idea.speed) ||
        (canTurn(idea) && direction === -Math.sign(idea.speed)),
    );
    prop.speed = Math.abs(prop.speed) * direction;
    check(typeof hydrated === "boolean" && (!hydrated || idea.grows));
    prop.hydrated = hydrated;
    prop.burning = lit;
    prop.heat = number(heat, 0, 1);
    prop.fuel = number(fuel, 0, 4);
    if (cargo !== -1) {
      check(Number.isInteger(cargo) && cargo >= 0 && cargo < objects.length);
      grips.push([scene.props.length - 1, cargo, number(length, 10, 500)]);
    }
  }
  if (keep) {
    const target = scene.props[Number(keep[1])];
    check(target);
    scene.protectedObject = target;
  }
  const finish = chase ? scene.props[Number(chase[1])] : undefined;
  check(!chase || finish);
  if (finish) scene.setRoute(start, flag, finish);
  if (carry) {
    scene.requiredCargo = scene.props[Number(carry[1])];
    check(scene.requiredCargo);
  }
  check(!task || gate);
  check(!second || task);
  if (gate) {
    const sensor = scene.props[Number(gate[1])];
    check(sensor && flagTask(sensor));
    scene.flagSwitch = sensor;
    scene.taskFinish = task;
    if (second) {
      scene.secondTask = scene.props[Number(second[1])];
      check(scene.secondTask);
    }
  }
  scene.setParcel(parcel, carrier === undefined ? undefined : scene.props[carrier]);
  scene.syncPositions();
  for (const [source, cargo, length] of grips) {
    check(scene.restoreGrip(scene.props[source], scene.props[cargo], length));
  }
}
