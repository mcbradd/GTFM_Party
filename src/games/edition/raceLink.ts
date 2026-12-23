import { groundY } from "./landform";

// Preserve module initialization order.

import { ceiling } from "./collapse";
import { courseBounds, type Idea, type Point, type Prop, type river } from "./river";
import {
  type CourseGeneration,
  courseGenerations,
  currentCourseGeneration,
  isCourseProfile,
} from "./terrain";
import { coursePiece, legacyPlaceName, legacySharedPiece } from "./words";

type Scene = ReturnType<typeof river>;
const prefix = /^#race=([1-9]\d*)\./;

// Versions 4 and 5 need word migration, but all three older formats
// reconstruct the same tower. Choose it before creating any colliders.
export function replayGeneration(hash: string): CourseGeneration | undefined {
  const header = prefix.exec(hash);
  const version = Number(header?.[1]);
  return version === 4 || version === 5
    ? 6
    : courseGenerations.find((generation) => generation === version);
}

function layoutFrom(hash: string) {
  const header = prefix.exec(hash);
  if (!header || replayGeneration(hash) === undefined) return;
  const data = JSON.parse(decodeURIComponent(hash.slice(header[0].length)));
  if (Array.isArray(data) && data.length === 5) return { version: Number(header[1]), data };
}

type XY = [number, number];
export type RaceLayout = [
  profile: number,
  parcel: XY | number | null,
  pieces: ([string, number, number] | [string, number, number, string, number])[],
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
  if (at.y < ceiling + piece.h / 2) return "Move the piece down until it fits inside the course.";
}

// Fixed copies share a landing. Moving copies can carry a single
// checkpoint to six different places, so they need a separate marker.
export function canCarryParcel(item: Idea) {
  return !item.perRacer || (item.perRacer.fixed && !item.perRacer.outputs.spin);
}

export function parcelClear(scene: Scene, at: Point) {
  return (
    (!scene.terrain.landscape || at.y + 14 < groundY(scene.terrain.landscape, at.x, 28)) &&
    !scene.terrain.shelves.some(
      (p) =>
        at.x + 14 > p.x && at.x - 14 < p.x + p.width && at.y + 14 > p.y && at.y - 14 < p.y + 12,
    ) &&
    !scene.terrain.path?.solids.some(
      ({ x, y, width, bottom }) =>
        at.x + 14 > x && at.x - 14 < x + width && at.y + 14 > y && at.y - 14 < bottom,
    )
  );
}

export function courseHash(
  layout: RaceLayout,
  switches = false,
  snacks = 0,
  generation: CourseGeneration = currentCourseGeneration,
) {
  return (
    "#race=" + generation + "." + encodeURIComponent(JSON.stringify([...layout, switches, snacks]))
  );
}

export function raceLink(scene: Scene, generation = scene.terrain.generation) {
  const marker = (at: Point | undefined, carrier?: Prop) =>
    carrier ? scene.props.indexOf(carrier) : at ? pair(at) : null;
  const layout: RaceLayout = [
    scene.terrain.seed,
    marker(scene.parcel, scene.parcelCarrier),
    scene.props.map((p) =>
      p.placementGroup
        ? [p.name, ...pair(p.body.translation()), p.placementGroup.source, p.placementGroup.index]
        : [p.name, ...pair(p.body.translation())],
    ),
  ];
  const hash = courseHash(layout, scene.requireSwitch, scene.snackGoal, generation);
  return location.origin + location.pathname + hash;
}

function point(value: unknown): Point {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite))
    throw new Error("Invalid course coordinates");
  return { x: value[0], y: value[1] };
}

// Only an explicit replay can select its map from the link. Online layouts
// must match the seed already sent by P1 for the current turn.
export function replayProfile(hash: string) {
  try {
    const index = layoutFrom(hash)?.data[0];
    if (isCourseProfile(index)) return index;
  } catch {
    return;
  }
}

// Only call on a fresh world. Discard the whole world on any rejected row.
export function openRace(scene: Scene, hash: string) {
  try {
    const layout = layoutFrom(hash);
    if (!layout || replayGeneration(hash) !== scene.terrain.generation) return false;
    const [profile, parcel, rows, switches, count] = layout.data;
    if (
      profile !== scene.terrain.seed ||
      typeof switches !== "boolean" ||
      !Number.isInteger(count) ||
      count < 0 ||
      !Array.isArray(rows)
    )
      return false;
    if (!scene.staging) scene.lineUp();
    for (const row of rows) {
      if (!Array.isArray(row) || (row.length !== 3 && row.length !== 5)) return false;
      const [name, x, y, source, index] = row;
      const at = point([x, y]);
      if (typeof name !== "string" || name.length > 256) return false;
      let savedName = layout.version < 6 ? legacyPlaceName(name, layout.version) : name;
      let idea = coursePiece(savedName);
      // Earlier slides were motion signs or flat ice paths. New slopes
      // save their fixed anchor explicitly. Keep old footprints on replay.
      if (idea?.slideRate && idea.name !== savedName && /\bslides?$/.test(savedName)) {
        savedName = /\bice slides?$/.test(savedName)
          ? savedName.replace(/ice slides?$/, "ice path")
          : savedName.replace(/slides?$/, "slide conveyor");
        idea = coursePiece(savedName);
      }
      // Earlier fire and torch cards lack a collectible prefix. New
      // physical versions always save their fixed anchor.
      if (
        idea?.art === "hearth" &&
        idea.name !== name &&
        (idea.word === "fire" || idea.word === "torch")
      ) {
        savedName = "collectible " + name;
        idea = coursePiece(savedName);
      }
      if (!idea || idea.name !== savedName || boundaryHint(at, idea)) return false;
      // Replay the original request locally. Never trust supplied claims.
      if (row.length === 5) {
        if (typeof source !== "string" || source.length > 256 || !Number.isInteger(index))
          return false;
        const group = coursePiece(source);
        if (!group?.placementGroup || index < 0 || index >= group.placementGroup.inputs.length)
          return false;
        const expected = index === 0 ? group : coursePiece(group.nextBuilds![index - 1]);
        if (expected?.name === idea.name) {
          idea.placementGroup = { ...group.placementGroup, index };
        } else {
          // A legacy shared item pays its own word cost on replay.
          if (
            expected?.perRacer?.name !== idea.name ||
            !legacySharedPiece(source, index, idea.name)
          )
            return false;
        }
      }
      scene.drop(idea, at);
    }
    if (scene.props.some((p) => !scene.fits(p, p.body.translation(), p))) return false;
    if (parcel !== null) {
      const item = Number.isInteger(parcel) ? scene.props[parcel] : undefined;
      if (item && !canCarryParcel(item)) return false;
      const at = item ? scene.parcelSpot(item) : point(parcel);
      if (
        at.x < scene.bounds.left + 20 ||
        at.x > scene.bounds.right - 20 ||
        at.y < ceiling + 28 ||
        at.y > 296 ||
        (!item && !parcelClear(scene, at))
      )
        return false;
      scene.setParcel(at, item);
    }
    if (count > scene.snackCount()) return false;
    scene.snackGoal = count;
    scene.requireSwitch = switches;
    if (switches && !scene.requireSwitch) return false;
    scene.refreshRaceWind();
    return true;
  } catch {
    return false;
  }
}
