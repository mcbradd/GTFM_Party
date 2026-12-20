import { courseBounds, type Point, type Prop, type river } from "./river";
import { coursePiece } from "./words";

type Scene = ReturnType<typeof river>;
const prefix = "#race=1.";
const switchPrefix = "#race=2.";
const snackPrefix = "#race=3.";
type XY = [number, number];
export type RaceLayout = [
  start: XY,
  flag: XY | number,
  parcel: XY | number | null,
  pieces: [string, number, number][],
];
const pair = ({ x, y }: Point): XY => [x, y];

// Reserve the same staging strip on both banks. A maker and all five
// peers must accept the same dimensions, including a centered long plank.
const margin = 170;
export function boundaryHint(at: Point, piece: { w: number; h: number }) {
  if (piece.w > courseBounds.right - courseBounds.left - 2 * margin)
    return "Too wide for the course. Try short or tiny.";
  if (at.x - piece.w / 2 < courseBounds.left + margin)
    return "Move right until the whole piece is inside the build area.";
  if (at.x + piece.w / 2 > courseBounds.right - margin)
    return "Move left until the whole piece is inside the build area.";
  if (at.y + piece.h / 2 > 365) return "Move the piece higher, above the bottom of the build area.";
  if (at.y < piece.h / 2) return "Move the piece down until it fits inside the course.";
}

export function courseHash(layout: RaceLayout, switches = false) {
  return (switches ? switchPrefix : prefix) + encodeURIComponent(JSON.stringify(layout));
}

export function raceLink(scene: Scene) {
  const marker = (at: Point | undefined, carrier?: Prop) =>
    carrier ? scene.props.indexOf(carrier) : at ? pair(at) : null;
  const layout: RaceLayout = [
    pair(scene.startPoint),
    marker(scene.flag, scene.flagCarrier)!,
    marker(scene.parcel, scene.parcelCarrier),
    scene.props.map((p) => [p.name, ...pair(p.body.translation())]),
  ];
  const hash = scene.snackGoal
    ? snackPrefix +
      encodeURIComponent(JSON.stringify([...layout, scene.requireSwitch, scene.snackGoal]))
    : courseHash(layout, scene.requireSwitch);
  return location.origin + location.pathname + hash;
}

function point(value: unknown): Point {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite))
    throw new Error("Invalid course coordinates");
  return { x: value[0], y: value[1] };
}

// Only call on a fresh world. Discard the whole world on any rejected row.
export function openRace(scene: Scene, hash: string) {
  const snacks = hash.startsWith(snackPrefix);
  if ((!snacks && !hash.startsWith(switchPrefix) && !hash.startsWith(prefix)) || hash.length > 8192)
    return false;
  try {
    const layout = JSON.parse(decodeURIComponent(hash.slice(prefix.length)));
    if (!Array.isArray(layout) || layout.length !== (snacks ? 6 : 4)) return false;
    const switches = snacks ? layout[4] : hash.startsWith(switchPrefix);
    if (typeof switches !== "boolean") return false;
    const [origin, goal, parcel, rows] = layout;
    if (!Array.isArray(rows) || rows.length > 8) return false;
    // Validate marker bounds and separation before adding pieces. Once the
    // route is set, staging fits checks each contact with the same resting
    // tolerance as the maker's preview, including edits beside the flag.
    if (!scene.staging) scene.lineUp();
    const start = point(origin);
    const fixedFlag = Number.isInteger(goal) ? undefined : point(goal);
    if (scene.routeError(start) || (fixedFlag && scene.routeError(fixedFlag, start))) return false;
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== 3) return false;
      const [name, ...coords] = row;
      const at = point(coords);
      if (typeof name !== "string" || name.length > 256) return false;
      const idea = coursePiece(name);
      if (!idea || idea.name !== name || boundaryHint(at, idea)) return false;
      scene.drop(idea, at);
    }
    if (fixedFlag) scene.setRoute(start, fixedFlag);
    else {
      const carrier = scene.props[goal];
      if (!carrier) return false;
      scene.setRoute(start, scene.flagSpot(carrier), carrier);
    }
    // Validate as edits so the starter plank can rest flush against both banks.
    if (scene.props.some((p) => !scene.fits(p, p.body.translation(), p))) return false;
    if (parcel !== null) {
      const item = Number.isInteger(parcel) ? scene.props[parcel] : undefined;
      const at = item ? scene.parcelSpot(item) : point(parcel);
      if (
        at.x < scene.bounds.left + 20 ||
        at.x > scene.bounds.right - 20 ||
        at.y < 28 ||
        at.y > 296
      )
        return false;
      scene.setParcel(at, item);
    }
    if (snacks) {
      const count = layout[5];
      if (!Number.isInteger(count) || count < 1 || count > scene.snackCount()) return false;
      scene.snackGoal = count;
    }
    scene.requireSwitch = switches;
    if (switches && !scene.requireSwitch) return false;
    scene.refreshRaceWind();
    return true;
  } catch {
    return false;
  }
}
