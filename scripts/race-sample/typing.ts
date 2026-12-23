import assert from "node:assert/strict";

export function observeTyping(source: string) {
  const marker = "          masks[s.i] = [typingBit,0,0];";
  assert.ok(source.includes(marker), "typing mask");
  return source.replace(marker, `
          masks[s.i] = [typingBit,0,0];
          (scene.draws ??= []).push({seat:s.i,phrase,eligible,x:Math.round(p.x),y:Math.round(p.y),tick:ticks,wpm:speeds[s.i],due:drafts[s.i].due,corrections:timing.corrections});`);
}
