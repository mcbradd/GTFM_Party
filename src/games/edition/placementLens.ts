import type { Point } from "./river";

// Sample the live course in backing pixels, keeping the aim point centered
// even when the finger is near a bank or the edge of the viewport.
export function placementLens(field: HTMLElement, source: CanvasRenderingContext2D) {
  const lens = document.createElement("canvas");
  lens.width = 320;
  lens.height = 200;
  lens.className = "placement-lens";
  lens.setAttribute("aria-hidden", "true");
  lens.hidden = true;
  field.append(lens);
  const ctx = lens.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return (point?: Point, valid = false) => {
    lens.hidden = !point;
    if (!point) return;
    lens.classList.toggle("right", point.x < 500);
    const { a: scale, e: left, f: top } = source.getTransform();
    ctx.fillStyle = "#102636";
    ctx.fillRect(0, 0, 320, 200);
    ctx.drawImage(
      source.canvas,
      left + (point.x - 66) * scale,
      top + (point.y - 41.25) * scale,
      132 * scale,
      82.5 * scale,
      0,
      0,
      320,
      200,
    );
    ctx.beginPath();
    for (const sign of [-1, 1]) {
      ctx.moveTo(160 + sign * 11, 100);
      ctx.lineTo(160 + sign * 28, 100);
      ctx.moveTo(160, 100 + sign * 11);
      ctx.lineTo(160, 100 + sign * 28);
    }
    ctx.strokeStyle = "#102636";
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = "#fff8df";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#102636";
    ctx.beginPath();
    ctx.arc(286, 166, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = valid ? "#8affcc" : "#ff846a";
    ctx.beginPath();
    if (valid) {
      ctx.moveTo(271, 166);
      ctx.lineTo(282, 177);
      ctx.lineTo(301, 154);
    } else {
      ctx.moveTo(274, 154);
      ctx.lineTo(298, 178);
      ctx.moveTo(298, 154);
      ctx.lineTo(274, 178);
    }
    ctx.stroke();
    lens.dataset.valid = String(valid);
  };
}
