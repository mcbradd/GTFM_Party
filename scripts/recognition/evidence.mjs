import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { read, save, key } from "../item-resolution/tasks.mjs";
import { snapshot } from "./check.mjs";
import { scene } from "./scene.mjs";

const root = "report/item-qa";
export const hash = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
export const folder = (path) => {
  mkdirSync(path, { recursive: true });
  return path;
};
export function load(dir, revision) {
  const file = join(dir, "report.json");
  copyFileSync(root + "/report.json", file);
  const report = read(file);
  assert.equal(report.meta.revision, revision);
  const catalog = read(root + "/catalog.json");
  const data = snapshot(
    report,
    key(catalog.forms),
    new Map(Object.entries(read("scripts/item-resolution/reviewed-art.json"))),
  );
  data.model = { name: report.model.model, revision: report.model.revision };
  data.revision = revision;
  data.digest = report.meta.digest;
  data.reportHash = hash(file);
  return data;
}
export function packet(dir, data, indices) {
  const byInput = Object.groupBy(data.rows, (r) => r.input),
    images = new Set();
  const capture = (r) => {
    for (const frame of Object.values(r.views)) {
      const file = frame.key + ".png";
      if (images.has(file)) continue;
      const source = join(root, "images", file);
      assert.equal(hash(source).slice(0, 24), frame.key, "Damaged capture");
      copyFileSync(source, join(dir, file));
      images.add(file);
    }
    return r;
  };
  const records = indices.map((i) => {
    const r = data.rows[i],
      swap = r.recognition.idle.swap;
    const rivals = swap
      ? byInput[swap.label]?.filter(
          (x) => x.kind === "noun" && x.family === r.family,
        )
      : [];
    if (swap) assert(rivals?.length === 1, "Ambiguous rival for " + r.input);
    const peer = data.rows.find(
      (x) =>
        x.kind === "noun" &&
        x.family === r.family &&
        x.role !== r.role &&
        x.useKey !== r.useKey &&
        x.id !== rivals[0]?.id,
    );
    return {
      warning: data.warnings.find((w) => w.index === i),
      target: capture(r),
      rival: rivals[0] && capture(rivals[0]),
      otherAction: peer && capture(peer),
      shared: data.rows
        .filter((x) => x.id !== i && x.views.idle.key === r.views.idle.key)
        .map((x) => [x.input, x.useKey]),
    };
  });
  const file = join(dir, "packet.json");
  save(file, {
    revision: data.revision,
    model: data.model,
    reportHash: data.reportHash,
    threshold: data.threshold,
    digest: data.digest,
    warnings: data.warnings,
    records,
  });
  const escapeText = (s) =>
    String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  const card = (title, r) =>
    r
      ? `<section><b>${title} · ${escapeText(r.input)} · ${escapeText(r.role)}</b><div>${["idle", "later", "shown", "identity"].map((k) => '<img alt="' + k + '" src="' + r.views[k].key + '.png">').join("")}</div></section>`
      : "";
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><meta charset=utf-8><title>GTFM_Party · Recognition</title>
 <style>body{font:16px system-ui;color:#162d3a;margin:4%;background:#fff7e3}article{margin:2em 0;padding:1em;background:white;border:2px solid;border-radius:12px}div{background:#a1d4e0;margin:6px 0 16px;display:flex;align-items:center;flex-wrap:wrap}img{max-width:100%}</style><h1>GTFM_Party · Recognition</h1><p>${data.warnings.length} raw alerts · ${records.length} cases shown · Idle, later, shown and focus label</p>${records.map(({ target: t, rival: r, otherAction: p, warning: w }) => "<article><h2>" + escapeText(t.input) + "</h2><p>" + escapeText(w?.review?.reason ?? (w ? "Open" : "Comparison")) + " · " + escapeText(t.source) + "</p>" + card("Selected", t) + card("Swap", r) + card("Different action", p) + "</article>").join("")}`,
  );
  return file;
}
export async function captureScene(dir, row) {
  const path = folder(join(dir, String(row.id)));
  const result = await scene(row, path);
  for (const frame of result.frames) frame.hash = hash(join(path, frame.file));
  save(join(path, "scene.json"), result);
  return result;
}
export function contacts(before, after, row) {
  const facts = (s) => s.frames.map(({ hash, ...frame }) => frame);
  assert.deepEqual(facts(before), facts(after), "Changed contact");
  assert.notEqual(
    before.frames[0].hash,
    after.frames[0].hash,
    "No visible race change",
  );
  const frames = after.frames,
    last = frames.at(-1);
  if (after.pickup) {
    assert.deepEqual(
      frames.map((f) => f.credited),
      ["000000", "101010", "111111"],
    );
    assert.deepEqual(row.simulation.pickup, ["101010", "111111"]);
    return "Two pickup waves. All six can collect independently.";
  }
  if (
    row.role === "Object" &&
    last.standing.length === 6 &&
    row.logic.attributes.courseSurface &&
    last.standing.every(Boolean) &&
    last.present
  )
    return "All six racers landed together and are supported by this surface.";
  const first = frames[0];
  if (last.mode?.[0] && ["Climb", "Drive", "Ride"].includes(last.mode[0])) {
    assert(last.present && last.mode.slice(1).every((x) => x === null));
    return (
      "P1 entered " + last.mode[0] + " mode. No other racer attempted to board."
    );
  }
  if (last.contact) {
    if (
      (row.role === "Device" || row.role === "Wind") &&
      first.off !== last.off
    )
      return "P1 toggled the shared device " + (last.off ? "off." : "on.");
    if (row.role === "Pickup" && last.used[0] && last.spent && !first.spent)
      return "P1 used the pickup. The item is spent.";
    if (
      row.role === "Push" &&
      last.location &&
      last.location[0] - first.location[0] > 1
    )
      return "P1 made physical contact and the object moved right. Self-propulsion may contribute.";
  }
  throw Error(
    "Unproven interaction for " + row.input + " — keep open and add a fixture",
  );
}
