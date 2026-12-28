// The Long Estuary, board.md 90–124. Keep the public stop IDs and bit
// order used in C3. Lane identity never depends on the weather or owner.
export const districtOrder = "MOBTCFYS";
export type Mark = "G" | "L" | "S";
export type Length = 12 | 18 | 24;
const roles = ["flag", "none", "Switch", "Depot", "none", "none", "Workshop", "Dispatch"] as const;
type Site = {
  name: string;
  plate: string;
  district: string;
  service: (typeof roles)[number];
  mark: Mark;
};

const names = [
  [
    "M",
    "12463512",
    "Great Wheel|Pilings|Spill Fork|Rope Hall|Sluice Apron|Weir Steps|Repair Berth|Tow Office",
  ],
  [
    "O",
    "15362463",
    "Forked Pear|Seed Wharf|Vent Gates|Press Barn|Pollen Stilts|Fruit Sling|Bee Loft|Pod Box",
  ],
  [
    "B",
    "13264512",
    "Sunken Bell|Chime Pier|Echo Split|Rope Vault|Drip Arch|Shell Float|Reed Foundry|Bell Packet",
  ],
  [
    "T",
    "61342541",
    "White Blind|Fish Steps|Canal Tongue|Crab House|Dry Trays|Gull Run|Skiff Shed|Salt Post",
  ],
  [
    "C",
    "31542635",
    "Red Cup|First Pour|Ladle Fork|Brick Store|Draft Grille|Die Walk|Quench Shed|Coal Packet",
  ],
  [
    "F",
    "21634536",
    "Reed Moon|Lily Ferry|Two Wicks|Glow Locker|Moss Steps|Moth Hollow|Lamp Shed|Lily Pouch",
  ],
  [
    "Y",
    "14362514",
    "Salvage Hook|Scrap Scow|Rail Fan|Iron House|Rain Sump|Pin Lift|Rivet Dock|Coil Parcel",
  ],
  [
    "S",
    "61235432",
    "Cracked Summit|Shelf Quay|Split Vane|Icehouse|Windbreak|Blue Pier|Runner Shed|Drift Mail",
  ],
];
const sites: Record<string, Readonly<Site>> = {};
for (const [district, plates, labels] of names) {
  labels.split("|").forEach((name, i) => {
    const id = `E${district}${"lasdbcwp"[i]}`;
    const mark = ["ETb", "EOb", "EFb", "EYc", "EBc"].includes(id) ? "G" : ("LGSGSLSL"[i] as Mark);
    sites[id] = Object.freeze({
      name,
      district,
      plate: district + plates[i],
      mark,
      service: roles[i],
    });
  });
}
export const estuarySites = Object.freeze(sites);

type LaneKind = "road" | "steamer" | "sandbar" | "ferry" | "scow" | "rail" | "rack";
export type Lane = Readonly<{
  id: number;
  from: string;
  to: string;
  kind: LaneKind;
  steps: 1 | 2;
  toll: 0 | 1;
  oneWay: boolean;
}>;
function lane(
  id: number,
  from: string,
  to: string,
  kind: LaneKind = "road",
  steps: 1 | 2 = 1,
): Lane {
  return Object.freeze({
    id,
    from: `E${from}`,
    to: `E${to}`,
    kind,
    steps,
    toll: kind === "steamer" || kind === "ferry" || kind === "rack" ? 1 : 0,
    oneWay: kind === "ferry" || kind === "sandbar",
  });
}
const permanent: Lane[] = [];
// Preserve the ten numbered Estuary lanes in the C3 Atlas packet.
// Other IDs leave space for the original Line and Exchange entries.
const numbered = ["MaMl", "MlMd", "MaMs", "MsMd", "TsMs", "MsMc", "SaSs", "SsCs", "CsCa", "CaMa"];
function connect(a: string, b: string, steps: 1 | 2 = 1) {
  const i = numbered.indexOf(a + b),
    j = numbered.indexOf(b + a);
  const id = Math.max(i, j);
  permanent.push(
    lane(id < 0 ? 100 + permanent.length : id + 1, j < 0 ? a : b, j < 0 ? b : a, "road", steps),
  );
}
for (const d of districtOrder) {
  for (const road of ["la", "as", "sd", "dl", "lb", "ba", "ac", "cs", "sp", "pd", "dw", "wl"]) {
    connect(d + road[0], d + road[1]);
  }
  if ("MBTY".includes(d)) connect(`${d}b`, `${d}p`, 2);
  else connect(`${d}c`, `${d}w`, 2);
}
for (const pair of ["SC", "BO", "YF", "MT"]) {
  for (const stop of ["l", "s"]) connect(pair[0] + stop, pair[1] + stop);
}
for (const [a, b] of [
  ["Sa", "Ba"],
  ["Sd", "Ya"],
  ["Bd", "Fa"],
  ["Ca", "Ma"],
  ["Cd", "Yd"],
  ["Fd", "Ta"],
  ["Oa", "Md"],
  ["Od", "Td"],
])
  connect(a, b);
const steamers = ["SO", "BY", "CT", "MF"].map((pair, i) =>
  lane(220 + i, `${pair[0]}l`, `${pair[1]}l`, "steamer"),
);
const gates: Record<string, [string, string]> = {
  M: ["Fc", "Sp"],
  O: ["Yc", "Fp"],
  C: ["Bc", "Tb"],
  Y: ["Bb", "Op"],
  S: ["Yb", "Ma"],
  B: ["Tc", "Cp"],
  F: ["Oc", "Sw"],
  T: ["Cc", "Bp"],
};
export function gate(district: string, switches: number) {
  const i = districtOrder.indexOf(district);
  const selected = (switches >> i) & 1;
  const high = "SBFT".includes(district);
  const exit = (choice: number) =>
    lane(
      224 + i * 2 + choice,
      `${district}a`,
      gates[district][choice],
      high ? "ferry" : "sandbar",
      2,
    );
  return { current: exit(selected), alternate: exit(1 - selected), high };
}
export const highWater = (contest: number) => (contest - 1) % 6 >= 3;
export function routesAt(contest: number, length: Length, switches: number) {
  if (
    ![12, 18, 24].includes(length) ||
    !Number.isInteger(contest) ||
    contest < 1 ||
    contest > length ||
    !Number.isInteger(switches) ||
    switches < 0 ||
    switches > 255
  )
    throw new RangeError("Invalid Estuary conditions");
  const lanes = [...permanent, ...steamers];
  for (const d of districtOrder) {
    const g = gate(d, switches);
    if (g.high === highWater(contest)) lanes.push(g.current);
  }
  lanes.push(
    (contest - 1) % 12 < 6 ? lane(240, "Sw", "Tw", "scow", 2) : lane(241, "Yp", "Ow", "rail", 2),
  );
  if (contest > length - 6) lanes.push(lane(242, "Bc", "Fc", "rack"));
  return lanes;
}
