import { openRace, raceLink, replayGeneration, replayProfile } from "./raceLink";
import { courseBounds, river } from "./river";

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
