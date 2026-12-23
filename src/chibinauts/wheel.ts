// Chibinauts team, Guide wheel from 0dc15b99. See src/chibinauts/art/README.md.
import { describe as wordProperties } from "../games/edition/words.ts";

export const wheel = { x: 338, y: 267, radius: 145, paddles: 12, blade: 13 };
const gravity = 790,
  rate = 240;
export type Sample = {
  angle: number;
  stampX: number;
  stampY: number;
  x: number;
  y: number;
  jammed: boolean;
  contact: boolean;
  splash: boolean;
  landed: boolean;
  width: number;
  height: number;
};

// Millwater's loading guide aims a paddle at the bottom of the print.
// The unladen wheel is driven by a descending stream with 253 px of head.
// Both ingredients get the same drive, paddle spacing, gravity and ledge.
// Exaggerate cork for the opening illustration, independent of the playable course.
function simulateWheel(word: "cork" | "log") {
  const stamp =
    word === "cork" ? { ...wordProperties("wooden block"), w: 44, h: 36 } : wordProperties(word);
  const width = stamp.w * 1.34,
    height = stamp.h * 1.34;
  const { radius, paddles, blade } = wheel;
  const clearance = 2 * radius * Math.sin(Math.PI / paddles) - blade;
  const outlet = 0.66;
  const targetX = wheel.x + radius * Math.cos(outlet),
    targetY = wheel.y + radius * Math.sin(outlet);
  let angle = outlet + Math.PI / paddles;
  let omega = 0;
  let vx = 0,
    vy = 0;
  let x = targetX,
    y = targetY - height;
  let jammed = false,
    contact = false,
    splash = false,
    landed = false;
  const states: Sample[] = [];
  const mass = width * height * stamp.density;
  const drive = Math.sqrt(2 * gravity * 253) / radius;
  for (let i = 0; i < rate * 6; i++) {
    if (!jammed) {
      omega = Math.min(drive, omega + 2.1 / rate);
      angle -= omega / rate;
    }
    if (!contact && angle <= outlet) {
      contact = true;
      // At engagement the press clutch releases the spun-up drive. A piece
      // bridging adjacent blades locks the axle and absorbs the excess energy.
      const captured = Math.min(1, clearance / width);
      const energy = 0.5 * drive * drive * radius * radius * 90000;
      const speed = Math.sqrt((2 * energy * captured) / (90000 + mass));
      vx = speed * Math.sin(outlet);
      vy = -speed * Math.cos(outlet);
      jammed = width > clearance;
      angle = outlet;
      omega = jammed ? 0 : speed / radius;
    }
    if (contact && !landed && !splash) {
      const sole = y + (jammed ? 0 : height);
      vy += gravity / rate;
      x += vx / rate;
      y += vy / rate;
      if (x >= 724 && sole <= 271 && sole + vy / rate >= 271) {
        y = 271 - (jammed ? 0 : height);
        landed = true;
      } else if (y >= 478) {
        y = 478;
        splash = true;
      }
    }
    const riding = contact && !jammed;
    states.push({
      angle,
      stampX: riding ? x : targetX,
      stampY: riding ? y + height : targetY,
      x,
      y,
      contact,
      jammed,
      splash,
      landed,
      width: Math.min(width, 330),
      height,
    });
  }
  return states;
}
const cache = new Map<string, Sample[]>();
export function wheelAt(word: "cork" | "log", seconds: number) {
  let frames = cache.get(word);
  if (!frames) {
    frames = simulateWheel(word);
    cache.set(word, frames);
  }
  return frames[Math.floor(Math.max(0, seconds % 6) * rate)];
}
