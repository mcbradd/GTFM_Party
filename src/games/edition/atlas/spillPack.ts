import { fingerprint } from "../contracts/bytes.ts";
import { type Opening, readOpening } from "../contracts/c3.ts";
import { forkPlan, raft, willowSoak } from "./fork.ts";
import { type Installed, millOpening, millPack, mm, type Pair } from "./millPack.ts";
import { rackX, reach, spillChannel } from "./spill.ts";
import type { Mark } from "./survey.ts";

export async function spillOpening(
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
    plan.mooring + reach,
    flume,
    spill,
    "leak",
  );
  const initial = spillChannel(plan).read();
  const bodies = [
    ["wheel", 58000, 32000, plan.wheelFirst ? "fed-first" : "spill-first"],
    ["rack", mm(rackX), 24000, "loaded"],
    ["twig", 49000, 32000, "dry"],
    ["beaver", 49000, 30000, "collecting"],
    ["leak", 51000, 30000, "open"],
    ["bucket", 51000, 29000, "empty"],
    ["cable", 51000, 27000, "paid-out"],
    ["raft", mm(initial.raftX), mm(raft.y), "drifting"],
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
    encounter: "C",
    bodies,
    content,
    dependencies: [
      ["flume", "wheel", "drive"],
      ["flume", "spill", "feed"],
      ["spill", "twig", "soak"],
      ["rack", "twig", "divert"],
      ["twig", "beaver", "collect"],
      ["beaver", "leak", "seal"],
      ...extra,
      ["leak", "bucket", "fill"],
      ["bucket", "cable", "haul"],
      ["cable", "raft", "return"],
      ["flume", "raft", "drift"],
    ],
    gauge: {
      target: "leak",
      initial: 0,
      off: 900,
      on: 1000,
      unit: "per-mille",
      missing: "inactive",
    },
  });
}

// Only install the two qualified starts from the water and deck screens.
const installed: Installed = {
  G: {
    EMl: [
      { seed: 0, digest: "151a913feedfce12abbc636dd7876f168bc1664bbbd6596fc775a7a7d5415cad" },
      { seed: 1, digest: "0d9a63c5f84da579d635700da0bbfc0b08c0b3d13beec533dc483d4f1b40a8eb" },
    ],
    EMw: [
      { seed: 0, digest: "008262fdf1f129384098e00acfaec62ca8c3f83130123e7837c29af272512f40" },
      { seed: 1, digest: "57d5870dc452bd1a44c866573396c12083135a1410cdc2e2a667810edd6dc8a8" },
    ],
  },
  L: {
    EMl: [
      { seed: 0, digest: "6946c82ee3a282306a3b59820ede86f999617eecb3a456030d0c34964a5c28c4" },
      { seed: 1, digest: "afa686838994e00a98440329adfd6c192ca06512b0fcf012ef5ab1f85755f014" },
    ],
    EMw: [
      { seed: 0, digest: "7d8093074cd159ffbb370bf105509a136cdd1f97250f19e7c5241a90f326b5fa" },
      { seed: 1, digest: "440e2be649cd58ccba71fd71c68a1db62ca990c0d43edee4ed617c6a340e889d" },
    ],
  },
  S: {
    EMl: [
      { seed: 0, digest: "6bfacc0087eac3f0b23405c7e44af789c73bbf780488eb1aabe0c88914d1a853" },
      { seed: 1, digest: "634e16218263f8f80f2af4be21afce4adb85bc7c20402d31de6952193fa20497" },
    ],
    EMw: [
      { seed: 0, digest: "65e52f140db3630a5bc417eabfcc2db7d068bae14f0811a1add4caa309b3cb47" },
      { seed: 1, digest: "6e5d21197c29cc4d70f026fa6d2af14b3e9f4d487fb0f8c122c055b5f9a56a4a" },
    ],
  },
};
export function spillPack(site: string, kit: Mark = "G") {
  return millPack(site, kit, installed, spillOpening);
}
