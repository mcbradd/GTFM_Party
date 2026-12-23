import type { generateTerrain } from "./terrain";

type Terrain = ReturnType<typeof generateTerrain>;

export function terrainReceipt(terrain: Terrain) {
  const { generation, seed, start, flag, near, far, path, shelves, ledges } = terrain;
  // Identify the generated geometry even when a revision keeps the same link format.
  // This checksum covers the starting course and excludes maker props and renderer state.
  const geometry = JSON.stringify([
    start,
    flag,
    near,
    far,
    path,
    shelves,
    ledges,
    ...(generation >= 9 ? [terrain.water, terrain.riverbed, terrain.house, terrain.wheel] : []),
    ...(generation >= 10 ? [terrain.shoals] : []),
    ...(terrain.landscape ? [terrain.landscape] : []),
  ]);
  let checksum = 0x811c9dc5;
  for (let i = 0; i < geometry.length; i++) {
    checksum = Math.imul(checksum ^ geometry.charCodeAt(i), 0x01000193);
  }
  return {
    id: `v${generation}-${seed}-${(checksum >>> 0).toString(16).padStart(8, "0")}`,
    river: far - near,
    creek: path ? path.creek.right - path.creek.left : undefined,
    offset: terrain.upperOffset,
  };
}

// Keep the display and clipboard on the same allowlist. No room, player or draft data.
export function terrainReport(terrain: Terrain): [string, string][] {
  const receipt = terrainReceipt(terrain);
  const land = terrain.landscape;
  const units = (n: number) => `${n} units`;
  return [
    ["Current map seed", String(terrain.seed)],
    ["Terrain ID", receipt.id],
    [land ? "Lake width" : "First river", units(receipt.river)],
    land
      ? ["Elevation change", units(land.start.y - land.finish.y)]
      : ["Second creek", receipt.creek === undefined ? "None" : units(receipt.creek)],
    land
      ? ["Obstacles", land.challenges.map((challenge) => challenge.kind).join(" → ")]
      : ["Upper pier offset", units(receipt.offset)],
  ];
}
