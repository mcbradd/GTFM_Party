import { fingerprint } from "../contracts/bytes.ts";
import { type Opening, readOpening } from "../contracts/c3.ts";
import { forkPlan, raft, willowSoak } from "./fork.ts";
import { type Installed, millOpening, millPack, mm, type Pair } from "./millPack.ts";
import type { Mark } from "./survey.ts";
import { pegX, pinX, stroke, wheelChannel } from "./wheel.ts";

export async function wheelOpening(
  site: string,
  pair: Pair,
  seed: number,
  kit: Mark = "G",
): Promise<Opening> {
  const plan = await forkPlan(seed, kit);
  const flume = { x: 54, y: 32, width: 14, height: 5 };
  const spill = { x: 51, y: 28, width: 3, height: 3 };
  const { scene, terrain, stock, extra } = await millOpening(
    site,
    pair,
    plan,
    plan.mooring + stroke,
    flume,
    spill,
    "peg",
  );
  const initial = wheelChannel(plan).read();
  const bodies = [
    ["wheel", 58000, 32000, plan.wheelFirst ? "fed-first" : "spill-first"],
    ["fish", mm(initial.fishX ?? pinX), 32000, "swimming"],
    ["sentry", mm(initial.sentryX), 30000, "watching"],
    ["pin", mm(pinX), 24000, "locked"],
    ["peg", mm(pegX), 24000, "loose"],
    ["cable", 58000, 30000, "slack"],
    ["raft", mm(initial.raftX), mm(raft.y), "pinned"],
    ...stock,
  ];
  const content = await fingerprint({
    revision: 1,
    terrain,
    bodies,
    travel: scene.volumesMm,
    speed: mm(plan.speed),
    trace: scene.road.trace,
    ...(kit === "L" ? { soakMm: mm(willowSoak) } : {}),
  });
  return readOpening({
    ...scene,
    encounter: "A",
    bodies,
    content,
    dependencies: [
      ["flume", "fish", "drift"],
      ["fish", "sentry", "lure"],
      ["sentry", "pin", "clear"],
      ["pin", "raft", "release"],
      ["flume", "raft", "drift"],
      ["flume", "wheel", "drive"],
      ["peg", "wheel", "jam"],
      ["flume", "spill", "feed"],
      ...extra,
      ["wheel", "cable", "wind"],
      ["cable", "raft", "return"],
    ],
    gauge: {
      target: "wheel",
      initial: 0,
      off: 50,
      on: 150,
      unit: "mrad-per-s",
      missing: "inactive",
    },
  });
}

// Installed after sweeping the six-player crossings and checking both landings.
const installed: Installed = {
  G: {
    EMl: [
      { seed: 0, digest: "978492abea2b9cc087bd267cf82322c26a6463fa2984600c594e0a1dbf1737ae" },
      { seed: 1, digest: "775d0b5e99aea40ad9f7ff39801ad4a1e221d98dc87467ab6a58ce3bff597e32" },
    ],
    EMw: [
      { seed: 0, digest: "e920cb4fa5ed7407f7ed89e230b180e63b9fecc54ebd8eedc244e637c9867c49" },
      { seed: 1, digest: "2cf6152c4cdff8e5ae8f86827b605cd1b2299c2af1ab7b55f02dc299460811f9" },
    ],
  },
  L: {
    EMl: [
      { seed: 0, digest: "e269fe0aea58d3c288a5b743d352989e7996bac2c8f36bf96a94ba0b523f59cb" },
      { seed: 1, digest: "89c5ba4496db239c10b8459262d2b24bec77558c6d7f62759daca6a6da8bf62b" },
    ],
    EMw: [
      { seed: 0, digest: "5acec74ba94fa10ab025b995ebbcffdb1c82d973f7e6023b3bd051131d907016" },
      { seed: 1, digest: "c9dde4b785de445fa8a5ac1acb16340f0fadf274b537a07d7f903257459d5b23" },
    ],
  },
  S: {
    EMl: [
      { seed: 0, digest: "557a8f4fac5909288a3827b1bf604bdcdcb8933648a68fc97db07f557e8e0d47" },
      { seed: 1, digest: "0dbe1522995cd937b252ee45fbe0b56fbb59d9129fbeb0d3d97ba34938a968d5" },
    ],
    EMw: [
      { seed: 0, digest: "3e63a84672812497c03082316def90a7a44d4cac7a53387356db74c23844f7db" },
      { seed: 1, digest: "6a095481508dc95686358a338b73243cadafce3dddcf108ad415a0f211568e90" },
    ],
  },
};
export function wheelPack(site: string, kit: Mark = "G") {
  return millPack(site, kit, installed, wheelOpening);
}
