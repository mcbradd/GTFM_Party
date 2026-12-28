import { fingerprint } from "../contracts/bytes.ts";
import type { Opening } from "../contracts/c3.ts";
import { checkOpening, type Envelope, gates } from "../maker/clearance.ts";
import { pinFerry } from "../maker/opening.ts";
import { bowSpacing, type ForkPlan, punt, raft } from "./fork.ts";
import { estuarySites, type Mark } from "./survey.ts";

export type Pair = 1 | 2;
export const mm = (m: number) => Math.round(m * 1000) || 0;
export function box(e: Envelope): [number, number, number, number] {
  return [
    mm(e.x - e.width / 2),
    mm(e.y - e.height / 2),
    mm(e.x + e.width / 2),
    mm(e.y + e.height / 2),
  ];
}

// The static road is common to the whole plate. Keep the original trace,
// not a straight line through the turns, for admission of swept volumes.
export async function road(layout = pinFerry()) {
  const stage = await layout;
  const samples = stage.trace.map((p) => [mm(p.x), mm(p.y)]);
  const x = samples.map((p) => p[0]),
    y = samples.map((p) => p[1]);
  const envelope = [
    Math.min(...x) - 436,
    Math.min(...y) - 716,
    Math.max(...x) + 436,
    Math.max(...y) + 716,
  ];
  const trace = await fingerprint(samples);
  const certificate = { envelope, margin: 100, ticks: stage.trace.length - 1, trace };
  return { stage, certificate, clear: checkOpening(stage) };
}
let cached: ReturnType<typeof road> | undefined;

function siteCheck(site: string) {
  if (!Object.hasOwn(estuarySites, site) || estuarySites[site].plate !== "M1")
    throw Error("Expected a Pin Ferry landing");
}
export async function millOpening(
  site: string,
  pair: Pair,
  plan: ForkPlan,
  end: number,
  flume: Envelope,
  spill: Envelope,
  stop: "peg" | "stop" | "leak",
) {
  siteCheck(site);
  const { kit, seed } = plan;
  cached ??= road();
  const { stage, certificate, clear } = await cached;
  const swept = { ...raft, x: (plan.mooring + end) / 2, width: raft.width + end - plan.mooring };
  const near = plan.mooring + bowSpacing;
  const track =
    kit === "S"
      ? {
          x: (near + punt.dock) / 2,
          y: punt.y,
          width: punt.width + punt.dock - near,
          height: punt.height,
        }
      : null;

  if (
    // Allow the 15 mm collision skin on top of the 100 mm route margin.
    clear(
      [swept, flume, spill, ...(track ? [track] : [])].map((v) => ({
        ...v,
        width: v.width + 0.03,
        height: v.height + 0.03,
      })),
      stage.decks,
    ) ||
    plan.socketX < 5 ||
    plan.socketX >= 49 ||
    Math.abs(plan.socketX - stage.from.x) < 1
  )
    throw Error("Blocked opening");
  const [inlet, outlet] = gates(stage);

  const terrain = stage.decks.map((d) => [d.id, ...box(d)]);

  const supply = kit === "G" ? "claw-hammer" : kit === "L" ? "willow" : "mooring-line";
  const extra: Opening["dependencies"] =
    kit === "G"
      ? [["claw-hammer", stop, "pull"]]
      : kit === "L"
        ? [
            ["spill", "willow", "soak"],
            ["willow", stop, "wedge"],
          ]
        : [
            ["mooring-line", "punt", "cast-off"],
            ["flume", "punt", "drift"],
            ["punt", "raft", "push"],
          ];

  const stock: Opening["bodies"] = [
    [supply, mm(plan.socketX), 24000, plan.wheelFirst ? "upstream" : "downstream"],
  ];
  if (track) stock.push(["punt", mm(punt.dock), mm(punt.y), "tied"]);
  const scene = {
    board: 1,
    world: "M",
    site,
    plate: "M1",
    kit,
    pair,
    seed,
    revision: 1,
    streams: { atlas: 0, behavior: 1, terrain: 1, relationships: 1, bots: 0, decoration: 0 },
    terrainMm: stage.decks
      .slice(0, 3)
      .flatMap((d) =>
        [-1, 1].map((sign) => [mm(d.x + (sign * d.width) / 2), mm(d.y + d.height / 2)]),
      ),
    volumesMm: [
      ["flume", box(flume)],
      ["spill", box(spill)],
      ["raft-run", box(swept)],
      ...(track ? [["punt-run", box(track)]] : []),
    ],
    gates: [
      ["entrance", mm(stage.from.x), mm(stage.from.y), true, box(inlet)],
      ["exit", mm(stage.to.x), mm(stage.to.y), true, box(outlet)],
    ],
    road: structuredClone(certificate),
    edits: [],
  };
  return { scene, terrain, swept, track, extra, stock };
}

// Keep the base terrain and receipt of the installed pair. No loose body,
// swept hull or machine link may be presented a second time on the board.
export function spentMill({
  supply,
  peg,
  pin,
  rack,
}: {
  supply: boolean;
  peg: boolean;
  pin: boolean;
  rack: boolean;
}) {
  if (!supply && !peg && !pin && !rack) return;
  const removed = new Set(
    supply ? ["claw-hammer", "willow", "mooring-line", "punt", "punt-run"] : [],
  );
  if (peg) removed.add("peg");
  if (pin) removed.add("pin");
  if (rack) {
    removed.add("rack");
    removed.add("twig");
  }
  return (scene: Opening): Opening => {
    return {
      ...scene,
      bodies: scene.bodies
        .filter(([name]) => !removed.has(name))
        .map((body) => (pin && body[0] === "raft" ? ["raft", body[1], body[2], "floating"] : body)),
      volumesMm: scene.volumesMm.filter(([name]) => !removed.has(name)),
      dependencies: scene.dependencies.filter(
        ([from, to]) => !removed.has(from) && !removed.has(to),
      ),
    };
  };
}

export type Installed = Record<Mark, Record<string, { seed: number; digest: string }[]>>;
export function millPack(
  site: string,
  kit: Mark,
  installed: Installed,
  opening: (site: string, pair: Pair, seed: number, kit: Mark) => Promise<Opening>,
) {
  siteCheck(site);
  if (!Object.hasOwn(installed, kit)) throw Error("Unknown ferry supply");
  const fixed = installed[kit][site];
  if (!fixed) throw Error("Missing Pin Ferry receipt");
  return {
    catalogue: structuredClone(fixed),
    build: (pair: Pair) => opening(site, pair, fixed[pair - 1].seed, kit),
  };
}
