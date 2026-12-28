import { fingerprint } from "../contracts/bytes.ts";
import { type Opening, readOpening } from "../contracts/c3.ts";
import { checkOpening, type Envelope, gates } from "../maker/clearance.ts";
import { pinFerry } from "../maker/opening.ts";
import { forkChannel, forkPlan } from "./fork.ts";
import { raft } from "./forkRun.ts";
import { estuarySites } from "./survey.ts";

type Pair = 1 | 2;
const mm = (m: number) => Math.round(m * 1000) || 0;
function box(e: Envelope): [number, number, number, number] {
  return [
    mm(e.x - e.width / 2),
    mm(e.y - e.height / 2),
    mm(e.x + e.width / 2),
    mm(e.y + e.height / 2),
  ];
}

// The static road is common to the whole plate. Keep the original trace,
// not a straight line through the turns, for admission of swept volumes.
async function road() {
  const stage = await pinFerry();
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
export async function forkOpening(site: string, pair: Pair, seed: number): Promise<Opening> {
  siteCheck(site);
  const plan = await forkPlan(seed);
  cached ??= road();
  const { stage, certificate, clear } = await cached;
  const swept = { ...raft, x: (plan.mooring + 61) / 2, width: raft.width + 61 - plan.mooring };
  const flume = { x: 49.5, y: 33, width: 13, height: 3 };
  const spill = { x: 51, y: 28.5, width: 3, height: 5 };
  if (
    // Allow the 15 mm collision skin on top of the 100 mm route margin.
    clear(
      [swept, flume, spill].map((v) => ({ ...v, width: v.width + 0.03, height: v.height + 0.03 })),
      stage.decks,
    ) ||
    plan.socketX < 5 ||
    plan.socketX >= 49 ||
    Math.abs(plan.socketX - stage.from.x) < 1
  )
    throw Error("Blocked opening");
  const [inlet, outlet] = gates(stage);
  const initial = forkChannel(plan).read();
  const terrain = stage.decks.map((d) => [d.id, ...box(d)]);
  const content = await fingerprint({
    revision: 1,
    terrain,
    raft: box({ ...raft, x: initial.raftX }),
    stroke: box(swept),
    speed: mm(plan.speed),
    start: mm(plan.start),
    hammer: mm(plan.socketX),
    wheelFirst: plan.wheelFirst,
    trace: certificate.trace,
  });
  return readOpening({
    board: 1,
    world: "M",
    site,
    plate: "M1",
    encounter: "B",
    kit: "G",
    pair,
    seed,
    content,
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
    ],
    gates: [
      ["entrance", mm(stage.from.x), mm(stage.from.y), true, box(inlet)],
      ["exit", mm(stage.to.x), mm(stage.to.y), true, box(outlet)],
    ],
    road: structuredClone(certificate),
    bodies: [
      ["wheel", 49000, 32000, plan.wheelFirst ? "fed-first" : "spill-first"],
      ["log", mm(initial.logX), mm(initial.logY), "floating"],
      ["fork", 51000, 32000, "near"],
      ["raft", mm(initial.raftX), mm(raft.y), "moored"],
      ["beaver", 50000, 28000, "seeks-soaked-twig"],
      ["twig", 51000, 28000, "dry"],
      ["claw-hammer", mm(plan.socketX), 24000, plan.wheelFirst ? "upstream" : "downstream"],
      ["stop", 51000, 30000, "engaged"],
    ],
    dependencies: [
      ["flume", "log", "drift"],
      ["log", "fork", "strike"],
      ["fork", "raft", "divert"],
      ["flume", "wheel", "drive"],
      ["wheel", "spill", "feed"],
      ["spill", "twig", "soak"],
      ["twig", "beaver", "collect"],
      ["beaver", "stop", "dislodge"],
      ["claw-hammer", "stop", "pull"],
      ["stop", "fork", "release"],
    ],
    gauge: { target: "fork", initial: 0, off: 45, on: 60, unit: "degrees", missing: "inactive" },
    edits: [],
  });
}

// Recompute these receipts only after re-running the physical screen.
// A mutated replay may not supply its own trusted catalogue.
const installed: Record<string, { seed: number; digest: string }[]> = {
  EMl: [
    {
      seed: 0,
      digest: "12e46af3b2e0509ee2c1e7acbadaec4daed394824db3f866b056ae8fe9853d2d",
    },
    {
      seed: 1,
      digest: "8edd7439a71f1b7b455e540a27047325f2538d64a57ddd9a3d66065aa8d54924",
    },
  ],
  EMw: [
    {
      seed: 0,
      digest: "0813e0e32e669b3ef1a312fb9524ed0a6a8b687dd71e0827a4c78ab419fea1cb",
    },
    {
      seed: 1,
      digest: "87dced418737c30ef6cbbf4850e31b744feeb18e9f87d9785e41a1348a6e363d",
    },
  ],
};
export function forkPack(site: string) {
  siteCheck(site);
  const fixed = installed[site];
  if (!fixed) throw Error("Missing Pin Ferry receipt");
  return {
    catalogue: structuredClone(fixed),
    build: (pair: Pair) => forkOpening(site, pair, fixed[pair - 1].seed),
  };
}
