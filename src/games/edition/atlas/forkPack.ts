import { fingerprint } from "../contracts/bytes.ts";
import { type Opening, readOpening } from "../contracts/c3.ts";
import { forkChannel, forkPlan, punt, raft, willowSoak } from "./fork.ts";
import { box, type Installed, millOpening, millPack, mm, type Pair } from "./millPack.ts";
import type { Mark } from "./survey.ts";

export async function forkOpening(
  site: string,
  pair: Pair,
  seed: number,
  kit: Mark = "G",
): Promise<Opening> {
  const plan = await forkPlan(seed, kit);
  const flume = { x: 49.5, y: 33, width: 13, height: 3 };
  const spill = { x: 51, y: 28.5, width: 3, height: 5 };

  const { scene, terrain, swept, track, extra, stock } = await millOpening(
    site,
    pair,
    plan,
    61,
    flume,
    spill,
    "stop",
  );
  const initial = forkChannel(plan).read();
  const content = await fingerprint({
    revision: 1,
    terrain,
    raft: box({ ...raft, x: initial.raftX }),
    stroke: box(swept),
    speed: mm(plan.speed),
    start: mm(plan.start),
    // Preserve both installed Gear receipts exactly.
    ...(kit === "G"
      ? { hammer: mm(plan.socketX) }
      : {
          kit,
          socket: mm(plan.socketX),
          ...(track
            ? { punt: box({ ...punt, x: punt.dock }), travel: box(track) }
            : { soakMm: mm(willowSoak) }),
        }),
    wheelFirst: plan.wheelFirst,
    trace: scene.road.trace,
  });

  return readOpening({
    ...scene,
    encounter: "B",
    content,
    bodies: [
      ["wheel", 49000, 32000, plan.wheelFirst ? "fed-first" : "spill-first"],
      ["log", mm(initial.logX), mm(initial.logY), "floating"],
      ["fork", 51000, 32000, "near"],
      ["raft", mm(initial.raftX), mm(raft.y), "moored"],
      ["beaver", 50000, 28000, "seeks-soaked-twig"],
      ["twig", 51000, 28000, "dry"],

      ...stock,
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
      ...extra,
      ["stop", "fork", "release"],
    ],
    gauge: { target: "fork", initial: 0, off: 45, on: 60, unit: "degrees", missing: "inactive" },
  });
}

// Recompute these receipts only after re-running the physical screen.
// A mutated replay may not supply its own trusted catalogue.
const installed: Installed = {
  G: {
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
  },
  L: {
    EMl: [
      {
        seed: 0,
        digest: "755e2d50f347b40a700440e6d92f948f2fbde325144903ace1f626e1951ca26e",
      },
      {
        seed: 1,
        digest: "59d5c67a2a19751415b1abeabd237fbca6892c42d4856e19b6eca9f29e7cafaf",
      },
    ],
    EMw: [
      {
        seed: 0,
        digest: "b87717235b10b4fa1c93f8dedd93f19434d587e5c354cd4a26a71981e59558e5",
      },
      {
        seed: 1,
        digest: "0d5022f20f256875bad676f8fee6c6be82fa1a38deb44131211379de51ee6089",
      },
    ],
  },
  S: {
    EMl: [
      {
        seed: 0,
        digest: "9a3bd67a0ba22dcf291148d3428badd3ef07edb1ccbd1ff8f343910d2499ed15",
      },
      {
        seed: 1,
        digest: "511be1132f86a050f910fffdf4c32b8c56923983217cc32996c47e179155473e",
      },
    ],
    EMw: [
      {
        seed: 0,
        digest: "025650ca92a0b7561251a28c547cd13c65b2c2c375f497d17d2427e6f03c5cdf",
      },
      {
        seed: 1,
        digest: "faa96a5d30594b9b382e596eed5b27461ad844041b41555dc3c5556c0c9f12c2",
      },
    ],
  },
};

export function forkPack(site: string, kit: Mark = "G") {
  return millPack(site, kit, installed, forkOpening);
}
