import { fingerprint } from "../contracts/bytes.ts";
import { type Opening, readOpening } from "../contracts/c3.ts";
import {
  bloomChannel,
  notch,
  openX,
  pad,
  padChannel,
  padHigh,
  padLow,
  petal,
  rinseX,
  shutterX,
  stemX,
} from "./fen.ts";
import { type Installed, mm, type Pair } from "./millPack.ts";
import { type PanelPlan, panelPlan, reed } from "./panel.ts";
import { fenLayout, fenPack, fenRoad, stock } from "./panelPack.ts";
import type { Mark } from "./survey.ts";

function frog(plan: PanelPlan) {
  const { kit, pool } = plan;
  const { padY } = padChannel(plan).read();
  const sweeps = [
    { name: "pad-run", ...pad, y: (padLow + padHigh) / 2, height: padHigh - padLow + pad.height },
    ...(kit === "S" ? [{ name: "reed-run", x: 41, y: 21, width: 4.5, height: 3 }] : []),
  ];
  const bodies: Opening["bodies"] = [
    ["sap", mm(pad.x), mm(padY + 0.2), "sticky"],
    ["hopper", mm(pad.x), mm(padY + 0.4), "trapped"],
    ["flies", mm(pad.x), 26000, "feeding"],
    ["root", mm(pool), 27000, "dry"],
    ["rinse", mm(rinseX), 29000, "ready"],
    ["rain", mm(pad.x), 31000, plan.bright ? "dry" : "wet"],
    ["pad", mm(pad.x), mm(padY), "loaded"],
    ["notch", 46000, mm(notch), "marked"],
  ];
  const dependencies: Opening["dependencies"] = [
    ["aperture", "rain", "admit"],
    ["rain", "flies", "disperse"],
    ["rain", "pad", "soak"],
    ["rain", "sap", "dilute"],
    ["rinse", "rain", "spray"],
    ["sap", "hopper", "stick"],
    ["flies", "hopper", "lure"],
    ["root", "flies", "shelter"],
    ["hopper", "pad", "weigh"],
  ];
  if (kit === "G") {
    bodies.push(["ice", mm(pad.x), 28000, "frozen"]);
    dependencies.push(["mirror", "ice", "melt"], ["ice", "rain", "drip"]);
  } else if (kit === "L") {
    dependencies.push(["nectar", "flies", "feed"], ["nectar", "sap", "wick"]);
  } else {
    bodies.push(["raft", 41000, 20000, "tied"]);
    dependencies.push(["reed", "raft", "launch"], ["raft", "pad", "lift"]);
  }
  return {
    bodies,
    dependencies,
    sweeps,
    gauge: {
      target: "pad",
      initial: mm(notch - padY),
      off: -100,
      on: 100,
      unit: "mm-below-notch",
      missing: "inactive",
    },
  };
}

function flower(plan: PanelPlan) {
  const { kit, pool } = plan;
  const { reedX } = bloomChannel(plan).read();
  const sweeps = [
    { name: "petal-run", ...petal, x: (stemX + openX) / 2, width: openX - stemX + petal.width },
    ...(kit === "S"
      ? [{ name: "reed-run", ...reed, x: reedX - 0.2, width: reed.width + 0.4 }]
      : []),
  ];
  const bodies: Opening["bodies"] = [
    ["shutter", mm(shutterX), 29000, "wide"],
    ["beam", mm(pool), 31000, plan.bright ? "bright" : "shadow"],
    ["bloom", mm(pool), 27000, "closed"],
    ["petal", mm(stemX), mm(petal.y), "folded"],
  ];
  const dependencies: Opening["dependencies"] = [
    ["shutter", "aperture", "narrow"],
    ["aperture", "beam", "sweep"],
    ["beam", "bloom", "close"],
    ["bloom", "petal", "extend"],
  ];
  if (kit === "G") dependencies.push(["mirror", "beam", "redirect"]);
  else if (kit === "L") {
    bodies.push(["moths", mm(pool + 4), 30000, "perched"]);
    dependencies.push(["nectar", "moths", "draw"], ["moths", "beam", "block"]);
  } else {
    bodies.push(["raft", mm(reedX), mm(reed.y), "tied"]);
    dependencies.push(["reed", "raft", "launch"]);
  }
  return {
    bodies,
    dependencies,
    sweeps,
    gauge: {
      target: "bloom",
      initial: 0,
      off: 800,
      on: 950,
      unit: "per-mille",
      missing: "inactive",
    },
  };
}

export async function fenOpening(
  encounter: "B" | "C",
  site: string,
  pair: Pair,
  seed: number,
  kit: Mark,
): Promise<Opening> {
  const layout = await fenRoad(site, kit);
  const plan = await panelPlan(seed, kit);
  const { bodies, dependencies, sweeps, gauge } = encounter === "B" ? frog(plan) : flower(plan);
  bodies.push([stock[kit], mm(plan.socketX), 25000, "ready"]);
  const { terrain, terrainMm, volumesMm, gates } = fenLayout(layout, [
    ...sweeps,
    { name: "aperture", x: 48, y: 31, width: 10, height: 5 },
  ]);
  const content = await fingerprint({
    revision: 1,
    terrain,
    bodies,
    volumesMm,
    trace: layout.certificate.trace,
    speed: mm(plan.speed),
    half: plan.half,
  });
  return readOpening({
    board: 1,
    world: "F",
    site,
    plate: "F5",
    kit,
    pair,
    seed,
    revision: 1,
    encounter,
    content,
    terrainMm,
    volumesMm,
    gates,
    streams: { atlas: 0, behavior: 1, terrain: 1, relationships: 1, bots: 0, decoration: 0 },
    road: structuredClone(layout.certificate),
    bodies,
    dependencies,
    gauge,
    edits: [],
  });
}
const installed: Record<"B" | "C", Installed> = {
  B: {
    G: {
      EFc: [
        { seed: 0, digest: "f61a8fe3876e6d29043d9d969aee96363e062709d43e0f611ebe785943f2bd60" },
        { seed: 1, digest: "899aef420bc02d931e99e8c4817a52651ab8628394eb64d1bb2abc538f805a1f" },
      ],
    },
    L: {
      EFc: [
        { seed: 0, digest: "2cc3a0b57324c2a6f45a5ab3e050dc8fd47321fa61699e4567e882669553a06e" },
        { seed: 1, digest: "9754fd7edf2e0fbacb0b2f13d9b4c8d94eab8b1b52034a6ebc1ad5cc6f1c71da" },
      ],
    },
    S: {
      EFc: [
        { seed: 0, digest: "bba664a9bed449a5502b411bc7d81b1ffd410969e2f0388460f18acef26fef67" },
        { seed: 1, digest: "f624be1232aa6405e2ade4a44f3fa085334728c84d75f2785b6acc425c79cbaf" },
      ],
    },
  },
  C: {
    G: {
      EFc: [
        { seed: 0, digest: "5eea50f36c106144bd23ec7674c138f2eb856f3539d578f0f15372dc14f5585c" },
        { seed: 1, digest: "b053b972a53549f8edee3041d92e455ce031dc735c18727d2ddc371f726d9a0f" },
      ],
    },
    L: {
      EFc: [
        { seed: 0, digest: "f8520a16a3ea74961fde1ca47a711f8da409771f37dbc885a21fa27b842075e3" },
        { seed: 1, digest: "8d6c4da86cb4f40cb94c0274ac6a1ed1de5789e85abcadaa2fa3384b8bf0d1b4" },
      ],
    },
    S: {
      EFc: [
        { seed: 0, digest: "81ac3541f70634b380fb2663f01b5936a8ac65cfe06865c2e6a7d662035ddad5" },
        { seed: 1, digest: "eed50cec0c027e744124c66c72b1a34471632a6cdbe26dabad7c467c57d40269" },
      ],
    },
  },
};
export function padPack(site: string, kit: Mark) {
  return fenPack(site, kit, installed.B, (...args) => fenOpening("B", ...args));
}
export function bloomPack(site: string, kit: Mark) {
  return fenPack(site, kit, installed.C, (...args) => fenOpening("C", ...args));
}
