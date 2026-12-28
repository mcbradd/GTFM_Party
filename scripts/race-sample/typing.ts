import assert from "node:assert/strict";

export function observeTyping(source: string) {
  const mask = /^([ \t]*)masks\[s\.i\] = \[typingBit, *0, *0\];$/gm;
  assert.equal(source.match(mask)?.length ?? 0, 1, "Expected exactly one CPU typing mask");
  return source.replace(
    mask,
    "$&\n$1(scene.draws ??= []).push({seat:s.i,phrase,eligible,x:Math.round(p.x),y:Math.round(p.y),tick:ticks,wpm:speeds[s.i],due:drafts[s.i].due,corrections:timing.corrections});",
  );
}

export function controlMapDraw(source: string) {
  const signature = /^function drawMapSeed\(current\?: number\) \{$/gm;
  assert.equal(source.match(signature)?.length ?? 0, 1, "Expected exactly one authority draw");
  return source.replace(signature, "$& return globalThis.sampleProfile++;");
}

export function legacyTerrain(source: string, generation: number) {
  const marker = `export const currentCourseGeneration = ${generation};`;
  assert.equal(source.split(marker).length, 2, "Expected exactly one generation declaration");
  return source.replace(marker, "export const currentCourseGeneration = 10;");
}
