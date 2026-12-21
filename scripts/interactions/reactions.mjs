// Isolate each authored stimulus, e.g. a fan's wind separately from its metal.
// The stimulus and the moving witness occupy different radii.
const velocities = {
  lift: [100, -350],
  drop: [100, 280],
  brake: [40, 160],
  glide: [100, 65],
  east: [210, 160],
  west: [-10, 160],
};
const fields = {
  heat: "flame",
  water: "wet",
  charge: "powerSource",
  wind: "airflow",
  metal: "metal",
  sound: "noise",
};

export function reactions(g, p, add) {
  const spec = p.objectSpec;
  if (!spec) return;
  const body = (x) => {
    let v = { x: 100, y: 160 };
    return {
      translation: () => ({ x, y: 0 }),
      isDynamic: () => true,
      linvel: () => v,
      setLinvel: (value) => {
        v = value;
      },
    };
  };
  const triggers = [];
  for (const [input, signal, effect] of spec.tests) {
    const trigger = Object.hasOwn(g.stimuli, input) ? g.stimuli[input] : "noun:" + input;
    triggers.push(trigger);
    const expected = [trigger, signal, effect];
    add(
      "rule " + input,
      expected,
      spec.rules.find((r) => r[0] === trigger),
    );
    function stimulate(distance, broken) {
      const source = { ...p, broken, body: body(0) };
      const witness = body(100);
      const near = trigger === "near";
      const props = [source, { word: "witness", body: witness }];
      if (!near) props.push({ word: input, [fields[trigger]]: true, body: body(distance) });
      const fired = g.react(props, near ? [body(distance)] : []).get(source) ?? [];
      const { x, y } = witness.linvel();
      return [fired, [x, y]];
    }
    const radius = trigger === "near" ? 110 : 150;
    const quiet = [[], [100, 160]];
    add(
      "signal and velocity " + input,
      p.broken || p.sleeping || p.switchedOff ? quiet : [[expected], velocities[effect]],
      stimulate(radius, p.broken),
    );
    add("beyond range " + input, quiet, stimulate(radius + 1, p.broken));
    add("broken source " + input, quiet, stimulate(radius, true));
  }
  add("trigger coverage", spec.rules.map((r) => r[0]).sort(), triggers.sort());
}
