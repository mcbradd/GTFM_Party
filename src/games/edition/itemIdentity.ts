import type { Idea, Prop } from "./river";

// Shared silhouettes describe mechanics. A single local callout identifies the
// exact noun and owner without filling everyone else's field with labels.
export function identity(item: Idea) {
  if (item.lootKind === "card") return "Card";
  if (item.pickupOnly) return "Pickup";
  if (item.climbPath) return "Climb";
  if (item.liftRate) return "Lift";
  if (item.spray) return "Spray";
  if (item.hasWind) return "Wind";
  if (item.hasMagnet) return "Magnet";
  if (item.doorway) return "Gate";
  if (item.trigger) return "Device";
  if (item.mountAction) return item.mountAction;
  if (item.handling === "carry") return "Carry";
  if (item.handling === "push") return "Push";
  return "Object";
}
export function itemTag(
  c: CanvasRenderingContext2D,
  item: Idea,
  at: { x: number; y: number },
  owner?: number,
) {
  const title = item.word;
  const role = identity(item);
  const ownerTag = owner === undefined ? "" : "  ·  P" + (owner + 1);
  const subtitle = role + ownerTag + "  ·  " + item.attachmentPoint + "  ·  Rigidity " + item.rigidity + "/10";
  c.save();
  c.translate(Math.round(at.x), Math.round(at.y));
  c.font = "bold 14px system-ui";
  const natural = c.measureText(title).width;
  c.font = "bold 11px system-ui";
  const width = Math.ceil(
    Math.max(c.measureText(subtitle).width + 20, Math.min(290, natural + 24)),
  );
  c.fillStyle = "#102632";
  c.strokeStyle = "#ffdf82";
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-width / 2, -44, width, 41, 8);
  c.fill();
  c.stroke();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#fffaf0";
  c.font = "bold 14px system-ui";
  c.fillText(title, 0, -30, width - 16);
  c.font = "bold 11px system-ui";
  c.fillStyle = "#ffdf82";
  c.fillText(subtitle, 0, -13, width - 12);
  c.restore();
  return { title, role, font: 14 * Math.min(1, (width - 16) / Math.max(1, natural)) };
}
export function focusedTag(c: CanvasRenderingContext2D, item: Prop, top: number) {
  const p = item.body.translation();
  const t = c.getTransform();
  const half = c.canvas.width / (2 * t.a);
  const center = half - t.e / t.a;
  if (Math.abs(p.x - center) > half + item.w / 2) return;
  const margin = Math.min(148, half);
  const x = Math.max(center - half + margin, Math.min(center + half - margin, p.x));
  const above = p.y - item.h / 2 - 6;
  const y = above - 44 < top ? p.y + item.h / 2 + 53 : above;
  itemTag(c, item, { x, y }, item.creator);
}
