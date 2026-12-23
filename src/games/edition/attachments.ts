import R from "@dimforge/rapier2d-deterministic-compat";
import type { Point, Prop } from "./river";

// Terrain knots use a fixed body at the world origin. Prop knots rotate
// with their actual contact, even after the other end is put down.
type End = { body: R.RigidBody; item?: Prop; local: Point };
export type Binding = {
  first: End;
  second?: End;
  length: number;
  joints: R.ImpulseJoint[];
  complete: boolean;
  lockedByWrap?: boolean;
};

export function anchorPosition({ body, local }: End): Point {
  const p = body.translation();
  const a = body.rotation();
  return {
    x: p.x + local.x * Math.cos(a) - local.y * Math.sin(a),
    y: p.y + local.x * Math.sin(a) + local.y * Math.cos(a),
  };
}

// Return the number of ends this target accepts, or zero for an invalid pair.
// A loop tightens immediately on an animal. Ordinary rope always has two ends.
export function requiredEnds(source: Prop, target: Prop) {
  if (
    source === target ||
    target.pickupOnly ||
    target.spent ||
    target.passage ||
    target.burning ||
    !target.rigidity ||
    target.binding ||
    target.bound ||
    !target.body.collider(0).isEnabled()
  )
    return 0;
  switch (source.attachmentPoint) {
    case "Held":
      return 0;
    case "Single":
      if (/^(nail|screw|pin|thumbtack)$/.test(source.useKey) && target.rigidity >= 9) return 0;
      return 1;
    case "Multiple":
      if (source.useKey === "lasso" && target.animal && !source.binding) return 1;
      return 2;
  }
}

export function wraps(source: Prop, target: Prop) {
  return (
    source.binding?.first.item === target ||
    (source.useKey === "lasso" && requiredEnds(source, target) === 1)
  );
}

export function attachmentLabel(source: Prop, target: Prop) {
  if (wraps(source, target)) return "Tie up";
  return source.attachmentPoint === "Single" ? "Attach" : source.binding ? "Tie end" : "Tie";
}

export function contactEnd(item: Prop, from: Point): End {
  const p = item.body.translation();
  const hit = item.body.collider(0).projectPoint(from, false)?.point ?? p;
  const a = item.body.rotation();
  const x = hit.x - p.x,
    y = hit.y - p.y;
  return {
    item,
    body: item.body,
    local: {
      x: x * Math.cos(a) + y * Math.sin(a),
      y: y * Math.cos(a) - x * Math.sin(a),
    },
  };
}

export function untie(world: R.World, source: Prop) {
  const binding = source.binding;
  if (!binding) return;
  for (const joint of binding.joints) if (joint.isValid()) world.removeImpulseJoint(joint, true);
  if (binding.first.item?.bound === source) {
    const target = binding.first.item;
    target.bound = undefined;
    if (binding.lockedByWrap) target.body.lockRotations(false, true);
  }
  if (binding.complete) source.body.collider(0).setSensor(false);
  source.binding = undefined;
}

export function tie(world: R.World, source: Prop, end: End, drop: () => void) {
  const target = end.item;
  const count = target
    ? requiredEnds(source, target)
    : source.attachmentPoint === "Multiple"
      ? 2
      : 0;
  if (!count) return false;
  const hand = source.body.translation();
  const first = source.binding?.first ?? end;
  const at = anchorPosition(first);
  const origin = { x: 0, y: 0 };
  if (count === 2 && !source.binding) {
    // Pay out one gallery of slack from a fixed knot. A tow line on a
    // moving body still draws taut at the original hand distance.
    const length = first.body.isFixed()
      ? 500
      : Math.max(48, Math.hypot(at.x - hand.x, at.y - hand.y));
    const joint = world.createImpulseJoint(
      R.JointData.rope(length, first.local, origin),
      first.body,
      source.body,
      true,
    );
    source.binding = { first, length, joints: [joint], complete: false };
    if (first.body.isFixed()) drop();
    return true;
  }

  const b = anchorPosition(end);
  const length = Math.hypot(b.x - at.x, b.y - at.y);
  if (source.binding && first.body.isFixed() && length > source.binding.length) return false;
  // Replace the loose end with a knot. Dropping the coil alone preserves
  // its tie, so remove the temporary joint explicitly on completion.
  untie(world, source);
  drop();
  source.body.setTranslation(at, true);
  source.body.setRotation(first.body.rotation(), true);
  source.body.setLinvel(first.body.linvel(), true);
  source.body.collider(0).setSensor(true);
  const pin = world.createImpulseJoint(
    R.JointData.fixed(first.local, 0, origin, 0),
    first.body,
    source.body,
    true,
  );
  const binding: Binding = { first, length, joints: [pin], complete: true };
  source.binding = binding;
  if (source.attachmentPoint === "Single") return true;
  binding.second = end;
  if (target && target === first.item) {
    target.bound = source;
    if (!target.fixed && target.body.effectiveWorldInvInertia() > 0) {
      binding.lockedByWrap = true;
      target.body.setAngvel(0, true);
      target.body.lockRotations(true, true);
    }
  } else {
    if (!end.body.isFixed() || !first.body.isFixed())
      binding.joints.push(
        world.createImpulseJoint(
          R.JointData.rope(binding.length, first.local, end.local),
          first.body,
          end.body,
          true,
        ),
      );
  }
  return true;
}
