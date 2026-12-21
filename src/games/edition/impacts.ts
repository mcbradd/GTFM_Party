import R from "@dimforge/rapier2d-deterministic-compat";
import type { Point } from "./river";

type Runner = {
  body: R.RigidBody;
  shape: R.Collider;
  finished: boolean;
  layer: number;
  mode?: unknown;
};
type Mark = Point & {
  kind: "solid" | "splash" | "bump" | "pickup";
  life: number;
};

// Rapier resolves normal and friction impulses. Record first contact once per
// pair (including impacts with static geometry), not once per resting frame.
export function impacts() {
  const queue = new R.EventQueue(true);
  const marks: Mark[] = [];
  const touching = new Set<number>();
  const submerged = new WeakSet<R.RigidBody>();
  function mark(point: Point, kind: Mark["kind"]) {
    marks.push({ x: point.x, y: point.y, kind, life: 18 });
  }
  function step(world: R.World) {
    for (const m of marks) m.life--;
    while (marks.length && !marks[0].life) marks.shift();
    world.step(queue);
    queue.drainCollisionEvents((a, b, started) => {
      if (!started) return;
      const left = world.getCollider(a),
        right = world.getCollider(b);
      if (!left || !right) return;
      let hit: Point | null = null;
      world.contactPair(left, right, (manifold) => {
        if (manifold.numSolverContacts())
          hit ??= manifold.solverContactPoint(0);
      });
      const p = left.translation(),
        q = right.translation();
      mark(hit ?? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, "solid");
    });
  }

  function waterEntry(body: R.RigidBody, bottom: number, water: number) {
    if (bottom < water) {
      submerged.delete(body);
      return;
    }
    if (submerged.has(body)) return;
    submerged.add(body);
    mark({ x: body.translation().x, y: water }, "splash");
    const v = body.linvel();
    if (v.y > 0 && body.isDynamic())
      body.setLinvel({ x: v.x * 0.94, y: v.y * 0.64 }, true);
  }

  // Soft player contacts allow overtaking. Accumulate before applying so
  // a six-way collision cannot give the last seat an advantage. Coincident
  // spawns separate freely and never push someone off their starting mark.
  function bump(racers: Runner[]) {
    const impulses = racers.map(() => 0);
    for (let i = 0; i < racers.length; i++)
      for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i],
          b = racers[j],
          key = i * 6 + j;
        const p = a.body.translation(),
          q = b.body.translation();
        if (
          a.finished ||
          b.finished ||
          a.layer !== b.layer ||
          a.mode ||
          b.mode ||
          Math.abs(p.x - q.x) > 28 ||
          Math.abs(p.y - q.y) > 48 ||
          !a.shape.contactCollider(b.shape, 0)
        ) {
          touching.delete(key);
          continue;
        }
        if (touching.has(key)) continue;
        touching.add(key);
        if (p.x === q.x && p.y === q.y) continue;
        const delta = a.body.linvel().x - b.body.linvel().x;
        const push = Math.max(-65, Math.min(65, delta * 0.16));
        impulses[i] -= push;
        impulses[j] += push;
        mark({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, "bump");
      }
    impulses.forEach((impulse, i) => {
      if (!impulse) return;
      const body = racers[i].body,
        v = body.linvel();
      body.setLinvel({ x: v.x + impulse, y: v.y }, true);
    });
  }
  return { marks, mark, step, waterEntry, bump, dispose: () => queue.free() };
}
