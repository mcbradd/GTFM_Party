// Playwright installs this before the real painter runs. Read the inset's
// clipped rectangle, viewport, exact dots and displaced seat numbers from
// the canvas, without importing the game or reading simulation state.
export function observeMap() {
  const proto = CanvasRenderingContext2D.prototype;
  const { rect, clip, save, restore, strokeRect, fillRect, fillText } = proto;
  let area,
    depth = 0;
  proto.save = function () {
    if (this.canvas.id === "worldView") depth++;
    return save.call(this);
  };
  proto.rect = function (x, y, w, h) {
    if (this.canvas.id === "worldView") {
      const { a, d, e, f } = this.getTransform();
      area = {
        depth,
        bounds: { left: x, top: y, width: w, height: h },
        left: a * x + e,
        top: d * y + f,
        right: a * (x + w) + e,
        bottom: d * (y + h) + f,
        dots: [],
        marks: [],
      };
    }
    return rect.call(this, x, y, w, h);
  };
  proto.clip = function (...args) {
    if (area && this.canvas.id === "worldView" && area.depth === depth) area.clipped = true;
    return clip.apply(this, args);
  };
  proto.strokeRect = function (x, y, w, h) {
    if (area?.clipped && this.canvas.id === "worldView") area.view = { x, y, w, h };
    return strokeRect.call(this, x, y, w, h);
  };
  proto.fillRect = function (x, y, w, h) {
    if (area?.view && this.canvas.id === "worldView" && w === 3 && h === 3)
      area.dots.push({
        x: (x + w / 2 - area.view.x) / area.view.w,
        y: (y + h / 2 - area.view.y) / area.view.h,
        u: (x + w / 2 - area.bounds.left) / area.bounds.width,
        v: (y + h / 2 - area.bounds.top) / area.bounds.height,
      });
    return fillRect.call(this, x, y, w, h);
  };
  proto.fillText = function (text, x, y, ...args) {
    if (area?.view && this.canvas.id === "worldView") area.marks.push({ text, x, y });
    return fillText.call(this, text, x, y, ...args);
  };
  proto.restore = function () {
    if (this.canvas.id === "worldView") {
      // The landscape saves/restores inside the inset. Publish only the
      // completed outer clip, after its seat markers have been drawn.
      if (area?.depth === depth) {
        if (area.view) window.raceMap = area;
        area = undefined;
      }
      depth--;
    }
    return restore.call(this);
  };
}
