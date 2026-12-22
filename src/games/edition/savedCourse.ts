import { openRace, raceLink, replayGeneration, replayProfile } from "./raceLink";
import { courseBounds, type Prop, river } from "./river";

// Use after Rapier initializes. The same admission path serves saved scenes,
// shared course links and each seat receiving the maker's online course.
function useCourse<T>(hash: string, read: (scene: ReturnType<typeof river>) => T): T | undefined {
  if (hash.length > 9000) return;
  const profile = replayProfile(hash);
  if (profile === undefined) return;
  const scene = river(
    undefined,
    undefined,
    undefined,
    courseBounds,
    profile,
    false,
    replayGeneration(hash),
  );
  try {
    if (openRace(scene, hash)) return read(scene);
  } finally {
    scene.dispose();
  }
}

export function validCourse(hash: string) {
  return useCourse(hash, () => true) ?? false;
}

// Compare a printed layout with the actual shared starting scene. A collider's
// Float32 translation can differ from the authored decimal in a preset.
export function normalizedCourse(hash: string) {
  return useCourse(hash, (scene) => new URL(raceLink(scene)).hash);
}

function pieceStamp(piece: Prop) {
  const { x, y } = piece.body.translation();
  return JSON.stringify([
    piece.name,
    x,
    y,
    piece.placementGroup?.source,
    piece.placementGroup?.index,
  ]);
}

function objective(scene: ReturnType<typeof river>) {
  return [
    scene.terrain.seed,
    scene.terrain.generation,
    scene.requireSwitch,
    scene.requireSwitch ? scene.raceDevices().map(pieceStamp).sort() : null,
    scene.snackGoal,
    scene.parcel,
    scene.parcelCarrier ? pieceStamp(scene.parcelCarrier) : null,
  ];
}

// Opening actual and preset layouts normalizes authored decimals to the same
// collider precision. Additional pieces are allowed while the original
// objective and supports remain in place.
export function preservesCourse(actual: string, preset: string) {
  const expected = useCourse(preset, (scene) => ({
    goal: JSON.stringify(objective(scene)),
    pieces: scene.props.map(pieceStamp),
  }));
  if (!expected) return false;
  return (
    useCourse(actual, (scene) => {
      if (expected.goal !== JSON.stringify(objective(scene))) return false;
      const items = scene.props.map(pieceStamp);
      return expected.pieces.every((piece) => {
        const index = items.indexOf(piece);
        if (index < 0) return false;
        items.splice(index, 1);
        return true;
      });
    }) ?? false
  );
}
