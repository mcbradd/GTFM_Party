import type { Inherit } from "./lexicon";
import type { Prop } from "./river";

export function electrical(inherit: Inherit) {
  inherit(
    "steel block",
    "battery|cell battery|battery cell|dry cell|power cell|power pack|battery pack|rechargeable battery|lithium battery|alkaline battery|car battery|truck battery|marine battery|power bank|portable charger|battery charger|power supply|accumulator",
    {
      electrical: "battery",
      powerSource: true,
      heavy: false,
      w: 54,
      h: 38,
      color: "#58bd70",
    },
  );
  inherit(
    "battery",
    "aa battery|aaa battery|penlight battery|d cell|c cell|button cell|coin cell|watch battery|nine volt battery|9 volt battery|9v battery",
    {
      w: 32,
      h: 21,
      color: "#f6ab40",
    },
  );
  inherit(
    "battery",
    "generator|electric generator|portable generator|dynamo|alternator|backup generator|transformer|substation|power station|power plant|electrical outlet|power outlet|wall socket|outlet|socket|power socket|wall outlet|mains socket",
    {
      electrical: "generator",
      w: 82,
      h: 63,
      heavy: true,
      color: "#e7843e",
    },
  );
  inherit(
    "generator",
    "windmill|wind turbine|wind generator|wind farm|wind pump|windmill generator|wind power plant|offshore wind turbine|offshore wind farm|wind energy converter|wind charger|wind engine|windmill pump|wind rotor|wind sensor|wind switch|wind gauge|wind speed meter|anemometer|cup anemometer|wind meter|airflow sensor|air flow sensor|airflow switch|air flow switch|wind catcher|windcatcher|windmill tower|wind turbine generator",
    {
      electrical: "windmill",
      powerSource: false,
      w: 94,
      h: 136,
      color: "#f3ecd3",
    },
  );
  inherit(
    "solar panel",
    "solar cell|solar array|solar battery|solar collector|photovoltaic panel|photovoltaic cell|solar generator|solar farm|solar power plant|solar power station|solar charger|solar phone charger|solar roof|solar tile|solar module|photovoltaic array|photovoltaic module|pv panel|pv cell|pv array|sun panel|solar battery charger|solar charging station",
    { electrical: "panel" },
  );
  inherit(
    "wire",
    "copper wire|copper cable|copper pipe|copper rod|copper bar|brass rod|wiring|electric wire|electrical wire|electric cable|power cable|power line|power cord|extension cord|extension lead|extension cable|jumper cable|jumper wire|battery cable|electrical cord|charging cable|charger cable|connector|conductor|busbar|circuit|fuse|fuse wire|filament|coil|solenoid|antenna|aerial",
    {
      electrical: "cable",
      color: "#df8749",
    },
  );
  inherit(
    "copper wire",
    "lightning rod|lightning conductor|lightning arrester|lightning pole|radio tower|transmission tower|utility pole|power pole|electric pole|telegraph pole|telephone pole",
    {
      w: 18,
      h: 134,
      color: "#a3c3d0",
    },
  );
  inherit(
    "wire",
    "switch|lever|toggle|toggle switch|light switch|power switch|wall switch|pull switch|switch lever|hand lever|pull lever|power lever|circuit breaker|relay|cutout switch|knife switch|breaker|switchboard",
    {
      w: 59,
      h: 36,
      electrical: "switch",
      courseControl: "lever",
      color: "#e4573b",
    },
  );
  inherit(
    "wheel",
    "gear|cog|gear wheel|cogwheel|cog wheel|sprocket|pinion|flywheel|gearwheel|ratchet wheel|pulley|drive wheel|motor|electric motor|servo|servomotor|rotor|armature|turbine wheel",
    {
      electrical: "gear",
      w: 54,
      h: 54,
      metal: true,
      needsPower: true,
      speed: 112,
      color: "#95b1c1",
    },
  );
  inherit(
    "lamp",
    "traffic light|traffic lights|traffic signal|stoplight|stop light|signal light|railway signal|crossing signal|crosswalk signal|pedestrian signal",
    {
      electrical: "signal",
      w: 36,
      h: 80,
      needsPower: true,
      color: "#435963",
    },
  );
}

// A short gap makes a connection possible without overlapping two solid bodies.
// Traverse outward from all sources so an isolated loop cannot sustain itself.
export function distributePower(
  props: Prop[],
  emit?: (source: Prop, activate: (receiver: Prop) => void) => void,
) {
  const live = new Set<Prop>();
  const waiting = new Set<Prop>();
  for (const p of props) {
    if (p.powerSource) live.add(p);
    else if (!p.solar && !p.windPowered && p.acceptsPower && (p.conductive || p.needsPower))
      waiting.add(p);
  }
  function activate(receiver: Prop) {
    receiver.powerSource = true;
    waiting.delete(receiver);
    live.add(receiver);
  }
  // Only independent emitters can seed the traversal. Set iteration visits
  // newly activated receivers once, even when they point back to a source.
  if (emit) for (const p of props) if (!p.needsPower) emit(p, activate);
  for (const source of live) {
    if (source.needsPower && !source.energized) Object.assign(source, source.outputs);
    source.energized = true;
    if (source.needsPower) emit?.(source, activate);
    if (!source.powerSource && !source.conductive) continue;
    const a = source.body.collider(0);
    for (const p of waiting) {
      if (!a.contactCollider(p.body.collider(0), 16)) continue;
      waiting.delete(p);
      live.add(p);
    }
  }
  for (const p of props) {
    if (!p.energized || live.has(p)) continue;
    p.energized = false;
    if (p.needsPower) Object.assign(p, offline);
  }
}

export const offline = {
  broodRange: 0,
  rain: false,
  thrust: 0,
  jumpSpeed: 0,
  launchSpeed: 0,
  beam: 0,
  spin: 0,
  glow: 0,
  magnetic: false,
  airflow: 0,
  conveyor: 0,
  noise: 0,
  spray: 0,
  cookRange: 0,
};
