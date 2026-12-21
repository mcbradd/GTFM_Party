import R from "@dimforge/rapier2d-deterministic-compat";
import type { Point, Prop } from "./river";

type End = { item: Prop; local: Point };
export type Binding = {
  first: End;
  second?: End;
  length: number;
  joints: R.ImpulseJoint[];
  complete: boolean;
  lockedByWrap?: boolean;
};

export function anchorPosition({ item, local }: End): Point {
  const p = item.body.translation();
  const a = item.body.rotation();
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
  if (binding.first.item.bound === source) {
    const target = binding.first.item;
    target.bound = undefined;
    if (binding.lockedByWrap) target.body.lockRotations(false, true);
  }
  if (binding.complete) source.body.collider(0).setSensor(false);
  source.binding = undefined;
}

export function tie(world: R.World, source: Prop, target: Prop, drop: () => void) {
  const count = requiredEnds(source, target);
  if (!count) return false;
  const hand = source.body.translation();
  const end = contactEnd(target, hand);
  const first = source.binding?.first ?? end;
  const at = anchorPosition(first);
  const origin = { x: 0, y: 0 };
  if (count === 2 && !source.binding) {
    const length = Math.max(48, Math.hypot(at.x - hand.x, at.y - hand.y));
    const joint = world.createImpulseJoint(
      R.JointData.rope(length, first.local, origin),
      target.body,
      source.body,
      true,
    );
    source.binding = { first, length, joints: [joint], complete: false };
    return true;
  }

  // Drop removes the temporary hand tether before either permanent joint
  // is made. The knot is a sensor so it cannot wedge the two bodies apart.
  const length = source.binding?.length ?? 0;
  drop();
  source.body.setTranslation(at, true);
  source.body.setRotation(first.item.body.rotation(), true);
  source.body.setLinvel(first.item.body.linvel(), true);
  source.body.collider(0).setSensor(true);
  const pin = world.createImpulseJoint(
    R.JointData.fixed(first.local, 0, origin, 0),
    first.item.body,
    source.body,
    true,
  );
  const binding: Binding = { first, length, joints: [pin], complete: true };
  source.binding = binding;
  if (source.attachmentPoint === "Single") return true;
  binding.second = end;
  if (target === first.item) {
    target.bound = source;
    if (!target.fixed && target.body.effectiveWorldInvInertia() > 0) {
      binding.lockedByWrap = true;
      target.body.setAngvel(0, true);
      target.body.lockRotations(true, true);
    }
  } else {
    const b = anchorPosition(end);
    binding.length = Math.max(length, Math.hypot(b.x - at.x, b.y - at.y));
    if (!target.fixed || !first.item.fixed)
      binding.joints.push(
        world.createImpulseJoint(
          R.JointData.rope(binding.length, first.local, end.local),
          first.item.body,
          target.body,
          true,
        ),
      );
  }
  return true;
}
