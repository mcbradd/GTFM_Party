import { fingerprint } from "../contracts/bytes.ts";
import { type Opening, readOpening } from "../contracts/c3.ts";
import { gates } from "../maker/clearance.ts";
import type { FenUses } from "./estuary.ts";
import { box, type Installed, mm, type Pair, road } from "./millPack.ts";
import {
  bark,
  fenStock,
  hollowRoad,
  lampX,
  panelChannel,
  panelPlan,
  reach,
  reed,
  rest,
  shadeX,
} from "./panel.ts";
import { estuarySites, type Mark } from "./survey.ts";

export const stock = { G: "mirror", L: "nectar", S: "reed" } as const;
let layout: ReturnType<typeof road> | undefined;
function check(site: string, kit: Mark) {
  if (site !== "EFc" || estuarySites[site].plate !== "F5" || !Object.hasOwn(stock, kit))
    throw Error("Expected a Moth Hollow landing");
}
export function fenRoad(site: string, kit: Mark) {
  check(site, kit);
  layout ??= road(hollowRoad());
  return layout;
}
export function fenLayout(
  { stage, clear }: Pick<Awaited<ReturnType<typeof fenRoad>>, "stage" | "clear">,
  sweeps: ({ name: string } & Parameters<typeof box>[0])[],
) {
  const [inlet, outlet] = gates(stage);
  if (
    clear(
      sweeps.map((v) => ({ ...v, width: v.width + 0.03, height: v.height + 0.03 })),
      stage.decks,
    )
  )
    throw Error("Blocked opening");
  const volumesMm = sweeps.map((v) => [v.name, box(v)]);
  const terrain = stage.decks.map((d) => [d.id, ...box(d)]);
  return {
    terrain,
    volumesMm,
    terrainMm: stage.decks
      .slice(0, 4)
      .flatMap((d) =>
        [-1, 1].map((sign) => [mm(d.x + (sign * d.width) / 2), mm(d.y + d.height / 2)]),
      ),
    gates: [
      ["entrance", mm(stage.from.x), mm(stage.from.y), true, box(inlet)],
      ["exit", mm(stage.to.x), mm(stage.to.y), true, box(outlet)],
    ],
  };
}
export async function panelOpening(
  site: string,
  pair: Pair,
  seed: number,
  kit: Mark,
): Promise<Opening> {
  const { stage, clear, certificate } = await fenRoad(site, kit);
  const plan = await panelPlan(seed, kit);
  const initial = panelChannel(plan).read();
  const sweeps = [
    { name: "track", ...bark, x: (rest + reach) / 2, width: bark.width + reach - rest },
    { name: "aperture", x: 48, y: 31, width: 10, height: 5 },
    ...(kit === "S"
      ? [{ name: "reed-run", ...reed, x: initial.reedX - 0.2, width: reed.width + 0.4 }]
      : []),
  ];
  const common = fenLayout({ stage, clear }, sweeps);
  const bodies = [
    ["glow", mm(plan.pool), 31000, plan.bright ? "bright" : "shadow"],
    ["swarm", mm(initial.swarm), 31000, "perched"],
    ["pane", 50000, 31000, "clear"],
    ["lamp", mm(lampX), 29000, "unlit"],
    ["shade", mm(shadeX), 29000, "raised"],
    ["near", 51000, 30000, "empty"],
    ["pool", mm(plan.pool), 30000, "empty"],
    ["bark", mm(initial.panelX), mm(bark.y), "parked"],
    [stock[kit], mm(plan.socketX), 25000, "ready"],
  ];
  if (kit === "S") bodies.push(["raft", mm(initial.reedX), mm(reed.y), "tied"]);
  const { terrain, volumesMm, gates: gateBounds, terrainMm } = common;
  const content = await fingerprint({
    revision: 1,
    terrain,
    bodies,
    volumesMm,
    trace: certificate.trace,
    speed: mm(plan.speed),
    half: plan.half,
  });
  return readOpening({
    board: 1,
    world: "F",
    site,
    plate: "F5",
    encounter: "A",
    kit,
    pair,
    seed,
    revision: 1,
    content,
    streams: { atlas: 0, behavior: 1, terrain: 1, relationships: 1, bots: 0, decoration: 0 },
    terrainMm,
    volumesMm,
    bodies,
    gates: gateBounds,
    road: structuredClone(certificate),
    edits: [],
    dependencies: [
      ["aperture", "glow", "eclipse"],
      ["glow", "swarm", "draw"],
      ["lamp", "pane", "shine"],
      ["shade", "lamp", "cover"],
      ["pane", "swarm", "divert"],
      ["swarm", "pool", "settle"],
      ["swarm", "near", "land"],
      ["near", "bark", "offset"],
      ["pool", "bark", "haul"],
      kit === "G"
        ? ["mirror", "glow", "reflect"]
        : kit === "L"
          ? ["nectar", "swarm", "feed"]
          : ["reed", "raft", "launch"],
    ],
    gauge: {
      target: "pool",
      initial: 0,
      off: 700,
      on: 900,
      unit: "per-mille",
      missing: "inactive",
    },
  });
}

export function spentFen(b: FenUses, kit: Mark) {
  const removed = new Set<string>();
  if (b[fenStock[kit]] !== null) {
    removed.add(stock[kit]);
    if (kit === "G") removed.add("ice");
    if (kit === "S") {
      removed.add("raft");
      removed.add("reed-run");
    }
  }
  if (b.lampOwner !== null) {
    removed.add("lamp");
    removed.add("shade");
    removed.add("pane");
  }
  if (b.shadeOwner !== null) removed.add("shade");
  if (b.rinseOwner !== null) removed.add("rinse");
  if (b.shutterOwner !== null) removed.add("shutter");
  if (!removed.size) return;
  return (scene: Opening): Opening => ({
    ...scene,
    bodies: scene.bodies.filter(([name]) => !removed.has(name)),
    volumesMm: scene.volumesMm.filter(([name]) => !removed.has(name)),
    dependencies: scene.dependencies.filter(([from, to]) => !removed.has(from) && !removed.has(to)),
  });
}

const installed: Installed = {
  G: {
    EFc: [
      { seed: 0, digest: "924bb1b5446b2e7edc157e82bc068a7312ce4033cf07d94a21905bca9f5d89bb" },
      { seed: 1, digest: "12b28620a12b08da20e28d107cd6433dc5ccb1b708ad7cd31644be6a37ccadcb" },
    ],
  },
  S: {
    EFc: [
      { seed: 0, digest: "85e2d4b983b5a778a5eeec4c82fe701757113b975a097316f51d4b2b65076a1c" },
      { seed: 1, digest: "81368888c369bea915fe177edf1d636e896cc4b541a224b7891547221dcdab02" },
    ],
  },
  L: {
    EFc: [
      { seed: 0, digest: "b581bba5108d18b5678a6c925b9bf0338c2c0676d11d9e46f1945f0b672336d2" },
      { seed: 1, digest: "aacf7bebcbcfdf650d314b81c4f0ddd3f4343728467bc98fa68f8c3f711e064b" },
    ],
  },
};
export function fenPack(site: string, kit: Mark, installed: Installed, build: typeof panelOpening) {
  check(site, kit);
  const fixed = installed[kit][site];
  return {
    catalogue: structuredClone(fixed),
    build: (pair: Pair) => build(site, pair, fixed[pair - 1].seed, kit),
  };
}

export function panelPack(site: string, kit: Mark) {
  return fenPack(site, kit, installed, panelOpening);
}
