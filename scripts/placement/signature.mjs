export function signature(p, reactiveCharge) {
  if (!p) return "-";
  const base = p.fieldTool
    ? "gear-" + p.fieldTool
    : p.miniature
      ? "picture"
      : p.pickupOnly
        ? "pickup"
        : p.fixed
          ? "anchor"
          : p.flying
            ? "flight"
            : p.floating
              ? "float"
              : "sink";
  return [
    base,
    p.art,
    p.material,
    p.climbPath,
    p.trigger,
    p.landform,
    reactiveCharge(p) ? "charge" : "",
    p.lootKind,
    ...[
      "waterRide",
      "roadRide",
      "animal",
      "flame",
      "flammable",
      "bouncy",
      "launchSpeed",
      "hasBelt",
      "hasMagnet",
      "hasWind",
      "liftRate",
      "diving",
      "lootContainer",
      "passage",
      "grows",
      "hatchesTo",
      "cooksTo",
      "round",
      "oneWay",
      "edible",
      "drinkable",
      "needsPower",
      "linked",
      "spray",
      "instrument",
      "jumpSpeed",
      "speed",
      "thrust",
      "magnetic",
      "iceGrip",
    ].filter((k) => p[k]),
  ]
    .filter(Boolean)
    .join("/");
}
