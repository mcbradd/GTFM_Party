// Survey points are measured from the entrance, so the two returning
// commissions approach the same settlement from its opposite side.
type Survey = [number, number, number][];
const layouts: Survey[] = [
  // Two level loading docks with a jump to the working machine.
  [
    [247, 256, 160],
    [741, 252, 161],
  ],
  // A staircase above the lower parcel quay.
  [
    [203, 255, 99],
    [323, 203, 103],
    [737, 211, 160],
  ],
  // Keep the switch clear and put the bypass on the far side.
  [
    [310, 248, 105],
    [689, 204, 82],
    [786, 255, 109],
  ],
  // A fruit stall roof over the first snack, then a wide landing.
  [
    [285, 178, 124],
    [690, 240, 122],
    [810, 181, 84],
  ],
  // Launch step below the high parcel, long high road beyond it.
  [
    [207, 251, 134],
    [676, 192, 99],
    [786, 250, 115],
  ],
  // Descending return line, with a low approach to the last fruit.
  [
    [201, 174, 112],
    [309, 196, 112],
    [663, 254, 110],
  ],
];
export type Span = {
  x: number;
  y: number;
  width: number;
  material: string;
  speed: number;
  travelX: number;
  travelY: number;
};
const trades = ["timber", "lift", "cable", "stall", "vent", "light", "belt", "ice", "crate"];

// Scouts contribute the material of the stop they actually reached. A
// contested load splits into narrower crates. The Atlas itself controls
// whether those spans run as ferries, counterweights or powered belts.
export function terrain(land: number, variant: number, seed: number): Span[] {
  const route = seed < 9 ** 5 ? -1 : (Math.floor(seed / 9 ** 5) - 1) % 3;
  const orders = Array.from({ length: 5 }, (_, i) => Math.floor(seed / 9 ** (4 - i)) % 9);
  const forward = variant !== 3 && variant !== 5;
  return layouts[variant].map(([start, height, length], i) => {
    const supplier = route < 0 ? land : orders[i];
    const material = trades[supplier];
    const offset = [0, 12, -9, 18, 5, -12, -4, 15, 0][land];
    const width =
      length * (supplier === 8 ? 0.63 : supplier === 1 ? 0.78 : supplier === 3 ? 1.08 : 0.94);
    const travelX = supplier === 0 || supplier === 2 || route === 0 ? 12 : 0;
    const travelY =
      supplier === 1 || supplier === 3 || supplier === 5 || route === 1
        ? height < 234
          ? 24
          : 12
        : 0;
    const speed =
      (supplier === 6 || route === 2 ? 120 : supplier === 4 ? 69 : 0) * (forward ? 1 : -1);
    return {
      x: (forward ? start : 1000 - start) + (i % 2 ? -offset : offset),
      y: Math.min(260, height - (land === 1 ? 4 : land === 5 ? 10 : 0)),
      width,
      material,
      speed,
      travelX,
      travelY,
    };
  });
}
