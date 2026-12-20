import { raceScores } from "../../src/core/raceScores.ts";
import { idle } from "./simulation.mjs";

const required = {
  shirt: { wind: "lift", near: "glide", heat: "drop" },
  building: { charge: "lift", sound: "drop", near: "brake", heat: "lift" },
};
const velocity = {
  lift: [100, -350],
  drop: [100, 280],
  east: [210, 160],
  west: [-10, 160],
  glide: [100, 65],
  brake: [40, 160],
  none: [100, 160],
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function product(...sets) {
  return sets.reduce((rows, values) => rows.flatMap((r) => values.map((v) => [...r, v])), [[]]);
}

function reactions(g, name, spec, log) {
  const scene = g.river();
  try {
    scene.lineUp();
    scene.drop(g.coursePiece(name), { x: 400, y: 180 });
    scene.drop(g.describe("ball"), { x: 470, y: 180 });
    const [source, ball] = scene.props;
    const bodies = scene.racers.map((r) => r.body);
    const expected = required[name] ?? {};
    for (const [trigger, effect] of Object.entries(expected)) {
      log(
        "brief",
        name,
        { trigger },
        effect,
        spec.rules.find((r) => r[0] === trigger)?.[2] ?? "missing",
        "vocabulary.ts",
      );
    }
    const inputs = [
      ...new Set([
        "none",
        "near",
        ...g.signals,
        ...spec.rules.map((r) => r[0]),
        ...Object.keys(expected),
      ]),
    ];
    for (const [trigger, disabled, distance, reversed] of product(
      inputs,
      ["ready", "broken", "sleeping", "switchedOff"],
      [110, 111, 150, 151],
      [false, true],
    )) {
      // The nearby ball receives motion. Only runner bodies supply the near signal.
      const probe = {
        ...ball,
        word: trigger.startsWith("noun:") ? trigger.slice(5) : "ball",
        metal: trigger === "metal",
        burning: trigger === "heat",
        flame: false,
        airflow: Number(trigger === "wind"),
        wet: trigger === "water",
        rain: false,
        waterDrop: false,
        powerSource: trigger === "charge",
        energized: false,
        noise: Number(trigger === "sound"),
      };
      const item = { ...source, [disabled]: true };
      const actors = [item, probe];
      if (reversed) actors.reverse();
      const near = trigger === "near";
      probe.body.setTranslation({ x: 400 + (near ? 70 : distance), y: 180 }, true);
      for (const body of bodies) {
        body.setTranslation({ x: 400 + (near ? distance : 250), y: 180 }, true);
        body.setLinvel({ x: 100, y: 160 }, true);
      }
      probe.body.setLinvel({ x: 100, y: 160 }, true);
      const trace = [];
      const fired = g.react(actors, bodies, (x) => trace.push(x)).get(item) ?? [];
      const rule = spec.rules.find((r) => r[0] === trigger);
      const effect = expected[trigger] ?? rule?.[2];
      const active = !!effect && disabled === "ready" && distance <= (near ? 110 : 150);
      const v = velocity[active && (near || distance <= 110) ? effect : "none"];
      const speed = (body) => [body.linvel().x, body.linvel().y];
      const actual = {
        reacting: item.reacting,
        ball: speed(probe.body),
        seats: bodies.map(speed),
        rules: fired,
      };
      log(
        "signal matrix",
        name,
        { trigger, disabled, distance, reversed, trace },
        {
          reacting: active,
          ball: v,
          seats: bodies.map(() => (near ? v : velocity.none)),
          rules: active && rule ? [rule] : [],
        },
        actual,
        "objects.ts",
      );
    }
  } finally {
    scene.dispose();
  }
}

function chain(g, commands) {
  const scene = g.river();
  try {
    scene.lineUp();
    const racers = scene.racers.map((r) => r.body);
    for (const body of racers) body.setTranslation({ x: 380, y: 210 }, true);
    const trace = [];
    let expected = 0;
    for (const cmd of commands) {
      if (cmd === "remove") {
        if (scene.props.length) {
          scene.remove(scene.props.at(-1));
          expected--;
        }
      } else if (cmd !== "pulse") {
        scene.drop(g.coursePiece(cmd), { x: 450 + 130 * scene.props.length, y: 210 });
        expected++;
      }
      if (!scene.props.length) continue;
      function run(order) {
        for (const body of racers) body.setLinvel({ x: 100, y: 160 }, true);
        const fields = g.react(order, racers);
        return {
          fired: scene.props.map((p) => fields.get(p) ?? []),
          speed: racers.map((b) => [b.linvel().x, b.linvel().y]),
        };
      }
      const forward = run(scene.props),
        backward = run([...scene.props].reverse());
      trace.push(forward);
      if (
        !same(forward, backward) ||
        scene.props.length !== expected ||
        !forward.speed.every((v) => v.every(Number.isFinite) && same(v, forward.speed[0]))
      )
        return { forward, backward, expected, tick: trace.length };
    }
    return null;
  } finally {
    scene.dispose();
  }
}

function contest(g, leader) {
  const scene = g.river();
  try {
    scene.lineUp();
    scene.drop(g.coursePiece("light crate"), { x: 500, y: 180 });
    scene.startRace();
    const item = scene.props[0];
    const line = () =>
      scene.racers.forEach((r, i) => {
        r.body.setTranslation({ x: i === leader ? 462 : 444, y: 180 }, true);
      });
    line();
    scene.race(idle);
    line();
    const contenders = scene.racers.filter((r) => r.nearby === item).length;
    const notices = scene.race(idle.map((x) => ({ ...x, take: true })));
    const holders = () => scene.racers.flatMap((r, i) => (r.cargo?.item === item ? [i] : []));
    const owners = holders();
    scene.race(idle.map((x, i) => ({ ...x, take: i === leader })));
    return { contenders, owners, released: holders(), notices };
  } finally {
    scene.dispose();
  }
}

function spray(g, press, blocked, reverse, personal) {
  const scene = g.river();
  try {
    scene.lineUp();
    const tool = g.coursePiece("fire extinguisher");
    const fires = [
      { x: 500, y: 100 },
      { x: 580, y: 180 },
    ];
    if (reverse) fires.reverse();
    if (personal) {
      if (!scene.buildCrossing(0, "fire extinguisher"))
        return { error: "unreachable personal tool" };
    } else scene.drop(tool, { x: 500, y: 180 });
    const nozzle = personal ? scene.crossings[0][0] : scene.props[0];
    nozzle.body.setTranslation({ x: 500, y: 180 }, true);
    for (const pos of fires) scene.drop(g.coursePiece("fixed burning crate"), pos);
    const targets = scene.props.slice(-2);
    const own = personal && reverse;
    if (own) {
      if (!scene.buildCrossing(0, "burning crate")) return { error: "no personal crate" };
      scene.crossings[0][1].body.setTranslation({ x: 500, y: 100 }, true);
    }
    if (blocked) {
      for (const pos of [
        { x: 500, y: 140 },
        { x: 540, y: 180 },
      ])
        scene.drop(g.coursePiece("fixed tiny block"), pos);
    }
    scene.startRace();
    const near = () => {
      for (const r of scene.racers) r.body.setTranslation({ x: 465, y: 180 }, true);
    };
    near();
    scene.race(idle);
    near();
    const before = targets.map((p) => p.burning);
    const ownBefore = own && scene.crossings[0][1].burning;
    const eligible = scene.racers.map((r) => r.deviceOptions.includes(nozzle));
    const notices = scene.race(idle.map((x) => ({ ...x, use: press, requestedDevice: nozzle })));
    return {
      before,
      after: targets.map((p) => p.burning),
      notices,
      eligible,
      ownBefore,
      ownAfter: own && scene.crossings[0][1].burning,
      tool: nozzle.useKey,
      credit: scene.racers.map((r) => [...r.assists]),
    };
  } finally {
    scene.dispose();
  }
}

export function combinations(g) {
  const cases = [];
  function log(test, word, input, expected, actual, source) {
    cases.push({ test, word, input, expected, actual, source, ok: same(expected, actual) });
  }
  for (const [name, spec] of g.communityObjects) reactions(g, name, spec, log);
  const keys = [...g.communityObjects.keys()];
  for (const [left, right] of product(keys, keys)) {
    let commands = [left, right, ...Array(12).fill("pulse"), "remove", "pulse", "remove", "pulse"];
    const failure = chain(g, commands);
    if (failure) {
      for (let i = commands.length - 1; i >= 0; i--) {
        const shorter = commands.filter((_, j) => j !== i);
        if (chain(g, shorter)) commands = shorter;
      }
    }
    log(
      "repeat and reverse",
      left,
      { right, commands },
      null,
      failure ? chain(g, commands) : null,
      "objects.ts",
    );
  }
  for (const leader of [-1, 0, 1, 2, 3, 4, 5]) {
    const { notices, ...outcome } = contest(g, leader);
    log(
      "simultaneous grab and drop",
      "light crate",
      { leader, notices },
      { contenders: 6, owners: leader === -1 ? [] : [leader], released: [] },
      outcome,
      "river.ts",
    );
  }
  for (const [press, blocked, reverse, personal] of product(...Array(4).fill([false, true]))) {
    const input = { press, blocked, reverse, personal };
    try {
      const result = spray(g, press, blocked, reverse, personal);
      input.trace = result;
      if (!blocked) {
        const own = personal && reverse;
        log(
          "eligible users",
          "fire extinguisher",
          input,
          personal ? Number(own) : 6,
          result.eligible?.filter(Boolean).length,
          "river.ts",
        );
        if (own)
          log(
            "private spray and credit",
            "fire extinguisher",
            input,
            [true, !press, press],
            [result.ownBefore, result.ownAfter, result.credit?.[0].includes(result.tool)],
            "river.ts",
          );
      }
      const count = result.after?.filter((x) => !x).length;
      log(
        "shared fire and simultaneous spray",
        "fire extinguisher",
        input,
        { burningBefore: 2, extinguished: Number(press && !blocked && !personal), unauthorized: 0 },
        {
          burningBefore: result.before?.filter(Boolean).length,
          extinguished: count,
          unauthorized: result.credit?.slice(personal ? 1 : 0).filter((a) => a.length).length,
        },
        "river.ts",
      );
    } catch (e) {
      log("spray fixture", "fire extinguisher", input, "reachable", e.stack, "river.ts");
    }
  }
  for (const [lock, key, ok] of [
    ["red locked door", "blue key", false],
    ["red locked door", "red key", true],
    ["red locked door", "master key", true],
    ["red locked door", "collectible red key", false],
  ]) {
    const piece = g.coursePiece(key);
    log(
      "key exclusion",
      key,
      { lock },
      ok,
      piece ? !!g.keyFits(g.coursePiece(lock), piece) : "unresolved",
      "river.ts",
    );
  }
  for (const word of ["apple", "ball", "plank", "crate", "fan", "bell"]) {
    const base = g.coursePiece(word);
    for (const color of ["red", "yellow", "blue"]) {
      const tinted = g.coursePiece(color + " " + word);
      log(
        "recolor preserves credit",
        word,
        { color },
        base.useKey,
        tinted?.useKey ?? "rejected",
        "words.ts",
      );
    }
  }
  let scored = 0;
  for (const times of product(...Array(6).fill([10, 11, null]))) {
    for (let maker = 0; maker < 6; maker++) {
      const scores = Array(6).fill(0);
      for (let i = 0; i < 6; i++)
        for (let j = i + 1; j < 6; j++) {
          if (times[i] === times[j]) continue;
          const winner = times[j] === null || (times[i] !== null && times[i] < times[j]) ? i : j;
          scores[winner]++;
        }
      scores[maker] += times[maker] === null ? -5 : 1;
      const actual = raceScores(maker, times);
      if (!same(scores, actual))
        log("ties and misses", "score", { maker, times }, scores, actual, "raceScores.ts");
      scored++;
    }
  }
  return { cases, scored };
}
