import assert from "node:assert/strict";

type Markers = { loose: number[]; holders: number[] };

// The painter numbers loose carryables in creation order. Lifting one
// replaces its number with the holder's seat. Read only worldView labels,
// in the same way observe-race-map reads the inset in a published build.
export function observeSandbox() {
  const proto = CanvasRenderingContext2D.prototype;
  const { fillText } = proto;
  let frame: Markers = { loose: [], holders: [] };
  proto.fillText = function (text, ...args) {
    if (this.canvas.id === "worldView" && /^\d+$/.test(text)) {
      if (this.font === "bold 15px system-ui") frame.loose.push(Number(text));
      if (this.font === "bold 16px system-ui") frame.holders.push(Number(text));
    }
    return fillText.call(this, text, ...args);
  };
  function snapshot() {
    (window as Window & { sandboxPaint?: Markers }).sandboxPaint = frame;
    frame = { loose: [], holders: [] };
    requestAnimationFrame(snapshot);
  }
  requestAnimationFrame(snapshot);
}

// A replacement resets the seat's build count. It does not destroy crates.
// Reconstruct every carried ID from the cards and require the complete
// original sequence exactly once across the field and all hands.
export function sandboxWorld(markers: Markers, cards: string[], count: number) {
  const pickups: [number, number][] = [];
  for (const card of cards) {
    const pickup = /\b(?:Holding item|Drop)\b(?: (\d+))?/.exec(card);
    if (!pickup) continue;
    const seat = Number(/^P([1-6])\b/.exec(card)?.[1]);
    assert.ok(seat && !pickups.some(([other]) => other === seat), card);
    if (count > 1) assert.ok(pickup[1], card);
    pickups.push([seat, Number(pickup[1] ?? 1)]);
  }
  assert.deepEqual(
    markers.holders,
    pickups.map(([seat]) => seat),
    "Wrong held crate badges",
  );
  const held = pickups.map(([, id]) => id);
  assert.equal(new Set(held).size, held.length, "Two holders for one crate");
  assert.ok(
    held.every((id) => id >= 1 && id <= count),
    "Unknown held crate",
  );
  const ids = Array.from({ length: count }, (_, i) => i + 1);
  // No loose number is painted when there is only one carryable.
  if (count !== 1 || held.length) {
    assert.deepEqual(
      markers.loose,
      ids.filter((id) => !held.includes(id)),
      "Missing or duplicate crate",
    );
  } else assert.deepEqual(markers.loose, []);
  return pickups;
}
