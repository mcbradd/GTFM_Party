import { openRace, replayGeneration, replayProfile } from "./raceLink";
import { courseBounds, river } from "./river";

// Use after Rapier initializes. The same admission path serves saved scenes,
// shared course links and each seat receiving the maker's online course.
export function validCourse(hash: string) {
  if (hash.length > 9000) return false;
  const profile = replayProfile(hash);
  if (profile === undefined) return false;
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
    return openRace(scene, hash);
  } finally {
    scene.dispose();
  }
}
