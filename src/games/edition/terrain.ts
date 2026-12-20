export type Biome = {
  name: string;
  layers: readonly { name: string; color: string; parallax: number }[];
  // Distance from the far lip, height above the water-side path and span.
  profiles: readonly (readonly [offset: number, height: number, width: number][])[];
};

export const millwaterTerrain: Biome = {
  name: "Millwater",
  layers: [
    { name: "Quay", color: "#fff1cd", parallax: 0 },
    { name: "Sluice", color: "#f5ba4e", parallax: 0.08 },
    { name: "Wheel deck", color: "#82e6d8", parallax: 0.16 },
    { name: "Flume", color: "#bdd6ff", parallax: 0.25 },
  ],
  profiles: [
    [
      [20, 58, 355],
      [88, 120, 260],
      [144, 180, 184],
    ],
    [
      [60, 65, 350],
      [120, 120, 275],
      [202, 182, 170],
    ],
    [
      [12, 52, 328],
      [48, 120, 240],
      [115, 178, 150],
    ],
    [
      [65, 56, 370],
      [154, 110, 250],
      [220, 177, 165],
    ],
    [
      [42, 64, 328],
      [112, 128, 254],
      [162, 189, 196],
    ],
    [
      [24, 54, 348],
      [70, 115, 254],
      [108, 169, 188],
    ],
  ],
};

export function generateTerrain(
  round: number,
  bank: number,
  gap: number,
  biome = millwaterTerrain,
) {
  const index = round % biome.profiles.length;
  const near = 500 - gap / 2,
    far = 500 + gap / 2;
  const ledges = biome.profiles[index].map(([offset, height, width], i) => ({
    x: far + offset,
    y: bank - height,
    width,
    layer: i + 1,
  }));
  const summit = ledges[ledges.length - 1];
  // Project the footprint downwards. A fixed object uses the very same
  // first contact as a falling one, without changing its world position.
  function layerBelow(x: number, bottom: number, width = 0) {
    for (let i = ledges.length - 1; i >= 0; i--) {
      const p = ledges[i];
      if (bottom <= p.y + 1 && x + width / 2 >= p.x && x - width / 2 <= p.x + p.width)
        return p.layer;
    }
    return 0;
  }
  return {
    index,
    biome,
    near,
    far,
    ledges,
    layerBelow,
    start: { x: near - 205, y: bank - 26 },
    flag: { x: summit.x + summit.width / 2, y: summit.y - 54 },
  };
}
