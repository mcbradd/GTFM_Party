// Keep these groups in initialization order.
import { anchorPosition } from "./attachments";
import { brace, rails, response } from "./placementArt";

// Equipment types

import type { ChalkPlacement } from "./chalkApproach";
import { flightTools, highTools, type Tool } from "./raceTools";

// Movement and illustration helpers

import {
  cablePoint,
  faceOffset,
  isEscalator,
  spiralOffset,
  stairLift,
  stepOffset,
} from "./actions";
import { rigs } from "./airspace";
import { markings } from "./english";
import { drinkArt } from "./illustrations/drinks";
import { foodArt } from "./illustrations/food";
import { motorArt } from "./illustrations/motors";
import { portrait } from "./illustrations/portrait";
import { hasIllustratedTrait, traitArt } from "./illustrations/traits";

// Surface, time and wildlife details

import { surfaceArt } from "./illustrations/surfaces";
import { timeDials } from "./illustrations/time";
import { illustration, vignette } from "./illustrations/vignette";
import { wildlife } from "./illustrations/wildlife";

// Airframes

import { airframe } from "./illustrations/flight";

// Equipment and props

import { equipment } from "./illustrations/equipment";
import { propArt } from "./illustrations/propArt";

// Marine art

import { marineArt } from "./illustrations/marine";

// Finishing passes and landscape

import { finishProp, fullProp } from "./illustrations/finishing";
import { focusedTag } from "./itemIdentity";
import { landscapeBack, landscapeFront } from "./landscapeArt";
import { courier, millwater, pressColors } from "./millwater";
import type { PartyOptions } from "./product";

// Chibinauts items

import { drawItem } from "../../chibinauts/art/items";

// Brushes and race overlays

import { ivory as cream, ink, red } from "../../chibinauts/art/brush";
import { suits } from "./raceSuits";
import { type RaceMarker, raceTags } from "./raceTags";
import { recognitionArt } from "./recognitionArt";
import {
  bank,
  type Idea,
  outlet,
  type Point,
  type Prop,
  plume,
  type river,
  ropeOffset,
} from "./river";
import { glowReaches } from "./sensors";
import { coursePiece } from "./words";

export const seatColors = pressColors;
export function painter(c: CanvasRenderingContext2D, crew?: PartyOptions["crew"]) {
  const seatColors = crew?.colors ?? pressColors;
  const expedition = crew?.draw ?? courier;
  function box(x: number, y: number, w: number, h: number, color: string | CanvasPattern, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function disk(x: number, y: number, r: number, color: string | CanvasPattern) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function path(color: string | CanvasPattern, ...coords: number[]) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.closePath();
    c.fill();
  }
  const patterns = new Map<string, CanvasPattern>();
  function finish(o: Idea, base: string) {
    if (!o.pattern) return base;
    const key = o.pattern + base;
    const cached = patterns.get(key);
    if (cached) return cached;
    const tile = document.createElement("canvas");
    tile.width = tile.height = o.pattern === "rainbow" ? 48 : 16;
    const brush = tile.getContext("2d")!;
    brush.fillStyle = base;
    brush.fillRect(0, 0, tile.width, tile.height);
    brush.fillStyle = ["#484559", "#434551", "#283868"].includes(base) ? cream : ink;
    if (o.pattern === "striped") {
      brush.fillRect(0, 0, 6, 16);
    } else if (o.pattern === "checked") {
      brush.fillRect(0, 0, 8, 8);
      brush.fillRect(8, 8, 8, 8);
    } else if (o.pattern === "spotted") {
      for (const x of [4, 12]) {
        brush.beginPath();
        brush.arc(x, x, 3, 0, Math.PI * 2);
        brush.fill();
      }
    } else {
      [red, "#ff9627", "#ffdf46", "#5ecd65", "#329af5", "#b471f9"].forEach((band, i) => {
        brush.fillStyle = band;
        brush.fillRect(i * 8, 0, 8, 48);
      });
    }
    const result = c.createPattern(tile, "repeat")!;
    patterns.set(key, result);
    return result;
  }
  function parcel(at: Point, time: number) {
    drawItem(c, at.x, at.y + 14 + 3 * Math.sin(time / 220), 34, 28, "parcel");
  }
  function lockMark(x: number, y: number) {
    c.save();
    c.translate(x, y);
    disk(0, 0, 15, ink);
    box(-6, -10, 12, 14, cream, 6);
    box(-3, -7, 6, 9, ink, 3);
    box(-9, -2, 18, 12, "#ffcf58", 3);
    disk(0, 3, 2.5, ink);
    c.restore();
  }
  function flag(at: Point, time: number, hudEdge = 0) {
    c.save();
    c.translate(at.x, at.y);
    if (at.x > 925) c.scale(-1, 1);
    const top = Math.min(6, Math.max(-38, hudEdge - at.y + 6));
    box(-4, top, 8, 54 - top, ink, 4);
    box(-2, top, 3, 52 - top, "#f5ba4e", 2);
    disk(0, top, 7, ink);
    disk(0, top, 5, "#f5ba4e");
    const tip = top + 22 + Math.sin(time / 280) * 4;
    path(ink, 2, top + 2, 67, tip, 2, top + 44);
    path(red, 5, top + 6, 58, tip, 5, top + 40);
    disk(20, top + 23, 7, cream);
    c.restore();
  }
  function flames(width: number, height: number, time: number) {
    const count = Math.max(1, Math.ceil(width / 19));
    const span = width / count;
    c.save();
    c.translate(0, 3 - height / 2);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * span - width / 2;
      const phase = i * 4.1 + time / 135;
      const tip = x + Math.cos(phase) * 5;
      const size = 22 + Math.sin(phase) * 6;
      const r = span * 0.61;
      path(
        "#e34421",
        x - r,
        0,
        x - r * 0.7,
        -size * 0.6,
        x - 2,
        -size * 0.38,
        tip,
        -size,
        x + r,
        -size * 0.4,
        x + r,
        0,
      );
      path(
        "#ffcb35",
        x - r * 0.7,
        0,
        x - r * 0.3,
        -size * 0.52,
        x + 2,
        -5,
        x + r * 0.5,
        -size * 0.72,
        x + r * 0.64,
        0,
      );
      disk(tip, -size - 5, 1.7, "#f95924");
    }
    c.restore();
  }
  function object(...args: Parameters<typeof paintObject>) {
    if (args[0].fieldTool) return paintObject(...args);
    if (args[0].attachmentPoint === "Multiple") {
      // Once both knots are tied, the binding below draws any remaining coil.
      const line: Idea & Pick<Prop, "binding"> = args[0];
      if (!line.binding?.complete) paintObject(...args);
      return;
    }
    paintObject(...args);
    const [o, p, angle, time] = args;
    if (
      /^(sand ?storm|hiking trail|salt marsh|patio deck|pavement|freight lift|cargo lift)$/.test(
        o.word,
      )
    ) {
      // Retain the support surface and the direction indicators.
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      if (o.art === "gust") {
        for (let i = 0; i < 24; i++) {
          const t = (time / 1100 + i * 0.47) % 1;
          disk(
            o.w / 2 + 4 + 90 * t,
            (((i * 23) % 97) / 97 - 0.5) * o.h,
            2 + (i % 3),
            i % 2 ? "#976935" : "#eebe62",
          );
        }
      } else if (o.liftRate) {
        const y = o.h * 0.29;
        box(-14, y - 13, 28, 25, ink, 3);
        box(-11, y - 10, 22, 19, "#d59c51", 1);
        path(ink, -11, y - 9, 10, y + 6, 10, y + 9, -11, y - 6);
      } else if (o.word === "salt marsh") {
        for (let i = 0; i < 9; i++) {
          const x = -o.w * 0.44 + i * o.w * 0.11;
          box(x, -o.h / 2 - 12, 3, 13, "#35614b", 1);
          path("#66a351", x, -o.h / 2, x - 7, -o.h / 2 - 14, x, -o.h / 2 - 6, x + 9, -o.h / 2 - 17);
          box(x - 1, -o.h / 2 - 19, 5, 10, "#945328", 2);
        }
      } else if (o.word === "hiking trail") {
        const x = -o.w * 0.32,
          y = -o.h / 2;
        box(x, y - 37, 5, 37, "#724420", 1);
        path(ink, x - 14, y - 36, x + 16, y - 36, x + 27, y - 27, x + 16, y - 18, x - 14, y - 18);
        path(
          cream,
          x - 9,
          y - 29,
          x + 10,
          y - 29,
          x + 10,
          y - 33,
          x + 19,
          y - 27,
          x + 10,
          y - 21,
          x + 10,
          y - 25,
          x - 9,
          y - 25,
        );
      } else {
        const paving = o.word === "pavement";
        for (let i = 1; i < (paving ? 4 : 10); i++)
          box(
            o.w * (i / (paving ? 4 : 10) - 0.5),
            -o.h / 2 + 1,
            2,
            o.h - 2,
            paving ? "#606670" : "#835233",
            0,
          );
      }
      c.restore();
    }
    c.save();
    c.translate(p.x, p.y);
    c.rotate(angle);
    finishProp(c, o, time);
    if (o.word === "wings" && !o.fieldTool && !o.sampleColor) {
      c.save();
      c.scale(o.w / 76, o.h / 52);
      equipment(c, "wings", time, "#ffbc38");
      c.restore();
    }
    if (o.h <= 32 && !o.sampleColor) surfaceArt(c, o.word, o.w, o.h, time);
    if (o.modifiers.length) traitArt(c, o, time);
    if (o.concept === "time" && o.hasBelt) timeDials(c, o.word, o.w, o.h, time);
    c.restore();
    const pair = !o.miniature && illustration(o.concept, o.word);
    if (pair) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const label = [o.emblem, o.icon && o.word].filter(Boolean).join(" ");
      if (o.concept === "money") {
        c.scale(o.w / 51, o.h / 46);
      } else if (o.art === "stairs") c.translate(o.w * 0.28, o.h * 0.29);
      else if (o.art === "highrise" || o.art === "treehouse") c.translate(-o.w * 0.26, -o.h * 0.23);
      else if (o.art === "bed") c.translate(o.w * 0.25, -o.h * 0.12);
      else if (o.w > 3 * o.h) {
        c.translate(-o.w * 0.3, 0);
        c.scale(0.74, 0.74);
      } else if (o.w < 100 && o.h >= 60) c.translate(0, -o.h * 0.15);
      else if (o.art === "stone") c.scale(0.74, 0.74);
      else {
        const factor = Math.min(1, o.w / 126, o.h / 48);
        c.scale(factor, factor);
        c.translate(-35, 0);
      }
      vignette(c, pair, time);
      c.restore();
      if (!o.art || o.art === "cushion") {
        if (label) {
          const stacked = o.w < 100 && o.h >= 60;
          const wide = o.w > 3 * o.h;
          const x = stacked || wide ? 0 : o.w * 0.21;
          const y = stacked ? Math.min(o.h * 0.31, 38) : 0;
          const w = wide ? 124 : stacked ? o.w - 6 : o.w * 0.55;
          c.save();
          c.translate(p.x, p.y);
          c.rotate(angle);
          box(x - w / 2, y - 9, w, 18, ink, 5);
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillStyle = cream;
          c.font = "bold 13px system-ui";
          c.fillText(label, x, y + 1, w - 5);
          c.restore();
        }
        return;
      }
    }
    if (!o.icon && !o.emblem) return;
    // Keep the collision outline, device lights and pickup caption clear.
    const label = [o.emblem, o.icon && o.word].filter(Boolean).join(" ");
    const icon = o.emblem ? markings.get(o.emblem.split(" ")[0])?.icon : o.icon;
    const width = Math.min(140, Math.max(44, o.w - 6));
    const height = Math.min(20, Math.max(12, o.h - 4));
    c.save();
    c.translate(p.x, p.y);
    c.rotate(angle);
    if (o.miniature || !o.icon || o.art === "highrise") c.translate(0, -o.h / 2 - 6);
    box(-width / 2, -height / 2, width, height, ink, 5);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = cream;
    c.font = "bold " + Math.floor(height * 0.78) + "px system-ui";
    c.fillText(label, 8, 1, width - 21);
    c.fillStyle = o.color ?? "#ffd372";
    c.fillText(icon ?? "", -width / 2 + 10, 1 + Math.sin(time / 230), 14);
    c.restore();
  }
  function cardArt(model: Idea, time: number) {
    const gold = model.sampleColor ? (model.color ?? "#ffbf32") : "#ffbf32";
    if (model.word === "star") {
      c.rotate(Math.sin(time / 340) * 0.14);
      path(cream, 13, -13, 15, -19, 17, -13, 22, -11, 17, -9, 15, -4, 13, -9, 8, -11);
      path(ink, 0, -20, 6, -7, 20, -6, 10, 4, 12, 18, 0, 11, -12, 18, -10, 4, -20, -6, -6, -7);
      path(gold, 0, -14, 4, -5, 14, -4, 7, 3, 8, 13, 0, 8, -8, 13, -7, 3, -14, -4, -4, -5);
      disk(-3, -3, 2 + Math.sin(time / 170), cream);
    } else if (model.word === "crown" || model.word === "royal crown") {
      path(ink, -19, 14, -24, -13, -11, -5, 0, -17, 11, -5, 24, -13, 19, 14);
      path(gold, -16, 11, -20, -7, -10, 0, 0, -12, 10, 0, 20, -7, 16, 11);
      disk(0, 3, 4, red);
      box(-18, 7, 36, 2, ink);
    } else if (model.word === "trophy") {
      for (const x of [-13, 13]) {
        disk(x, -7, 8, ink);
        disk(x, -7, 5, cream);
      }
      box(-3, 0, 6, 14, ink);
      box(-12, 11, 24, 6, ink, 2);
      path(ink, -15, -18, 15, -18, 11, 0, 0, 7, -11, 0);
      path(gold, -12, -15, 12, -15, 8, -2, 0, 4, -8, -2);
      box(-7, -13, 3, 8, cream, 1);
    } else if (model.reading) {
      box(-17, -19, 34, 38, ink, 4);
      box(-14, -16, 28, 32, model.color ?? "#4990c6", 2);
      box(-13, 10, 27, 5, cream, 1);
      box(-10, -16, 2, 26, ink);
      box(-4, -9, 14, 4, cream);
    } else {
      const scale = Math.min(55 / model.w, 35 / model.h);
      c.scale(scale, scale);
      paintObject(model, { x: 0, y: 0 }, 0, time);
    }
  }
  const bridgeAngles = new WeakMap<Idea, { angle: number; time: number }>();
  // Use the same silhouette on the pickup, word menu and active racer.
  const badges = new Map<Tool, Idea>();
  function toolArt(role: Tool, time: number, color: string, extension = 0) {
    if (suits.has(role)) {
      // The same illustrated animal identifies a loose kit, the worn
      // harness and the powered flight above the player's head.
      if (!badges.has(role)) badges.set(role, coursePiece(role)!);
      c.save();
      disk(0, 0, 18, ink);
      disk(0, 0, 16, color);
      c.scale(0.57, 0.57);
      cardArt(badges.get(role)!, time);
      c.restore();
      return;
    }
    const gold = "#ffd464",
      water = "#7ce5ff";
    const wave = Math.sin(time / 78);
    function rod(x: number, y: number, a: number, b: number, width = 4, fill = gold) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(a, b);
      c.lineWidth = width + 3;
      c.strokeStyle = ink;
      c.stroke();
      c.lineWidth = width;
      c.strokeStyle = fill;
      c.stroke();
    }
    function wheel(x: number, y: number) {
      disk(x, y, 9, ink);
      disk(x, y, 6, cream);
      disk(x, y, 3, color);
    }
    switch (role) {
      case "step":
        for (const x of [-11, 11]) rod(x, -19, x, 22);
        for (const y of [-14, -3, 8, 19]) rod(-10, y, 10, y, 3);
        break;
      case "climb":
        for (const side of [-1, 1]) {
          const y = side * wave * 10;
          box(side * 18 - 6, y - 7, 12, 14, ink, 4);
          box(side * 18 - 4, y - 5, 8, 10, gold, 3);
        }
        break;
      case "fan":
        c.rotate(time / 64);
        for (let i = 0; i < 4; i++) {
          box(0, -6, 19, 12, ink, 6);
          box(1, -4, 16, 8, water, 4);
          c.rotate(Math.PI / 2);
        }
        disk(0, 0, 6, ink);
        disk(0, 0, 4, gold);
        break;
      case "rotor":
      case "drone": {
        const twin = role === "drone";
        if (twin) rod(-17, 0, 17, 0, 4, cream);
        else {
          rod(-21, -3, 0, 2, 4, color);
          rod(-22, -7, -22, 2, 3, gold);
          rod(-5, 7, -5, 12, 2, cream);
          rod(-10, 12, 15, 12, 2, cream);
        }
        for (const x of twin ? [-17, 17] : [0]) {
          const span = (twin ? 11 : 24) * (0.55 + 0.45 * Math.abs(Math.cos(time / 57)));
          rod(x, 0, x, -10, 3, cream);
          rod(x - span, -10, x + span, -10, 3, gold);
          disk(x, -10, 3, ink);
        }
        box(-11, -6, 24, 16, ink, 8);
        box(-9, -4, 20, 12, color, 6);
        if (twin) {
          disk(0, 5, 6, ink);
          disk(0, 5, 3, water);
        } else box(1, -4, 10, 8, water, 5);
        break;
      }
      case "vault":
        rod(-11, 13 + extension, 10, -18, 4);
        break;
      case "bounce":
      case "float":
        disk(0, 0, 14, ink);
        disk(0, 0, 11, color);
        disk(-4, -4, 3, cream);
        if (role === "float") disk(0, 0, 6, ink);
        else rod(-9, 5, 7, -7, 2, cream);
        break;
      case "spring":
        for (let i = 0; i < 4; i++)
          rod(i % 2 ? 9 : -9, i * 6 - 10, i % 2 ? -9 : 9, i * 6 - 4, 3, water);
        break;
      case "lift":
        rod(0, 6, 0, 26, 2);
        disk(0, -5, 16, ink);
        disk(0, -5, 13, color);
        disk(-4, -10, 4, cream);
        break;
      case "flap":
      case "glide":
      case "sail":
        for (const d of [-1, 1]) {
          c.save();
          c.scale(d, 1);
          c.rotate(wave * 0.38);
          path(ink, 0, 5, 27, -14, 23, 3, 3, 11);
          path(cream, 4, 5, 24, -10, 21, 1, 4, 8);
          c.restore();
        }
        break;
      case "thrust":
      case "waterjet":
        path(ink, -8, 6, -8, -5, 0, -16, 8, -5, 8, 6);
        box(-5, -5, 10, 9, cream, 2);
        path(role === "thrust" ? gold : water, -5, 7, 0, 19 + wave * 5, 5, 7);
        break;
      case "ferry":
      case "surf":
      case "skate":
        path(ink, -24, -6, 24, -6, 16, 6, -16, 6);
        path(color, -20, -4, 20, -4, 15, 3, -15, 3);
        if (role === "ferry") box(-9, -12, 18, 8, cream, 2);
        break;
      case "roll":
      case "pedal":
      case "race":
        if (role === "race") box(-20, -12, 40, 16, color, 5);
        rod(-12, 0, 12, 0);
        for (const d of [-1, 1]) wheel(d * 13, 3);
        break;
      case "paddle":
        c.rotate(wave * 0.65);
        rod(0, -18, 0, 12);
        box(-5, 6, 10, 14, gold, 2);
        break;
      case "brake":
      case "stride":
      case "swim":
      case "dive":
        for (const d of [-1, 1]) rod(d * 8, 0, d * 15, 4 + wave * 3, 6, water);
    }
  }
  // A powered rig belongs to the racer, even when the Demo camera
  // follows another seat. Leave the number and the landing edge clear.
  function flight(
    role: Tool,
    p: Point,
    facing: number,
    time: number,
    color: string,
    markers: RaceMarker[],
  ) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(facing, 1);
    if (role === "flap") {
      markers.push({ ...p, left: 48, right: 48, height: 28 });
      c.scale(1.9, 1.55);
      equipment(c, "wings", time, color, true);
    } else if (role === "thrust") {
      c.translate(-24, 0);
      box(-3, 3, 21, 6, ink, 3);
      c.scale(1.2, 1.55);
      toolArt(role, time, color);
      disk(0, -1, 3, color);
    } else if (role === "fan") {
      c.translate(-23, 8);
      box(-2, -3, 20, 6, ink, 3);
      disk(0, 0, 20, ink);
      disk(0, 0, 18, color);
      toolArt(role, time, color);
    } else {
      const balloon = role === "lift";
      const y = balloon ? -37 : -49;
      markers.push({ x: p.x, y: p.y - 48, left: 39, right: 39, height: 20 });
      for (const sign of [-1, 1]) {
        path(ink, sign * 4, -47, sign * 15, -9, sign * 12, -9, sign, -47);
      }
      c.translate(0, y);
      if (balloon) equipment(c, "balloon", time, color, true);
      else {
        c.scale(1.3, 1.15);
        toolArt(role, time, color);
      }
    }
    c.restore();
  }
  function chalkBag(x: number, y: number, unit: number) {
    c.save();
    c.translate(x, y);
    c.scale(unit, unit);
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(-7, -10);
    c.lineTo(7, -10);
    c.lineTo(4, -5);
    c.bezierCurveTo(13, 2, 12, 10, 3, 10);
    c.lineTo(-3, 10);
    c.bezierCurveTo(-12, 10, -13, 2, -4, -5);
    c.closePath();
    c.fillStyle = cream;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.stroke();
    box(-6, -6, 12, 3, ink, 1);
    box(-5, 0, 10, 5, "#278478", 2);
    c.restore();
  }
  function coil(o: Idea, p: Point, angle: number, selected = false) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(angle);
    c.scale(o.w / 28, o.h / 16);
    if (selected) box(-17, -11, 34, 22, "#ffce50", 8);
    c.lineCap = "round";
    for (const y of [3, 0, -3]) {
      c.beginPath();
      c.ellipse(-2, y, 9, 2.8, 0, 0, Math.PI * 2);
      if (y === 3) c.quadraticCurveTo(9, 7, 12, 5);
      c.lineWidth = 5;
      c.strokeStyle = ink;
      c.stroke();
      c.lineWidth = 2.5;
      c.strokeStyle = o.color ?? "#ffcf72";
      c.stroke();
    }
    if (/^(grappling hook|grapnel|harpoon)$/.test(o.useKey)) {
      path(ink, 8, 6, 12, -6, 17, 1, 14, 1, 13, 7);
      path(cream, 11, 5, 12, -2, 14, 0, 13, 0, 12, 5);
    }
    c.restore();
  }
  function paintObject(
    o: Idea,
    p: Point,
    angle: number,
    time: number,
    selected = false,
    burning = o.flame,
    rainDistance?: (source: Prop, x: number) => number,
    riderFacing?: number,
  ) {
    if (o.attachmentPoint === "Multiple") return coil(o, p, angle, selected);
    if (o.climbingChalk) return chalkBag(p.x, p.y, Math.min(o.w, o.h) / 22);
    if (o.fieldTool) {
      c.save();
      c.translate(p.x, p.y);
      c.scale(o.w / 44, o.h / 44);
      if (!equipment(c, o.word, time, red)) toolArt(o.fieldTool, time, red);
      c.restore();
      return;
    }
    if (o.miniature) {
      const model = o.miniature;
      c.save();
      c.translate(p.x, p.y);
      c.scale(o.w / 72, o.h / 60);
      if (selected) box(-40, -34, 80, 68, "#ffce50", 11);
      box(-36, -30, 72, 60, ink, 8);
      box(-33, -27, 66, 41, cream, 6);
      c.save();
      c.beginPath();
      c.rect(-33, -27, 66, 41);
      c.clip();
      c.translate(0, -6);
      const pair = illustration(o.concept, o.word);
      if (pair) vignette(c, pair, time);
      else if (o.concept !== "person" || !portrait(c, o.word, time)) cardArt(model, time);
      c.restore();
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = cream;
      c.font = "bold 13px system-ui";
      c.fillText(o.word, 0, 21, 65);
      c.restore();
      return;
    }
    if (o.rocketMotor) {
      const vx = "body" in o ? (o as Prop).body.linvel().x : o.speed;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      c.scale((riderFacing ?? o.speed) < 0 ? -1 : 1, 1);
      c.translate(-o.w / 2, 0);
      const scale = Math.min(1, o.w / 70, o.h / 18);
      c.scale(scale, scale);
      if (Math.abs(vx) > 12) {
        const length = Math.min(42, Math.abs(vx) / 9) + 4 * Math.sin(time / 42);
        path("#ff682f", -6, -7, -17 - length, 0, -6, 7);
        path("#ffe784", -6, -4, -14 - length / 2, 0, -6, 4);
      }
      box(-10, -8, 18, 16, ink, 3);
      box(-7, -5, 11, 10, "#88a1ba", 2);
      c.restore();
    }
    if (o.smoky) {
      const { x, y, radius: r } = plume(o, p, angle);
      c.save();
      c.globalAlpha *= 0.8;
      disk(x, y, r, "#565466");
      for (let i = 0; i < 7; i++) {
        const a = (i * 2 * Math.PI) / 7 + time * 0.00034;
        disk(
          x + Math.cos(a) * r * 0.69,
          y + Math.sin(a) * r * 0.69,
          r * 0.43,
          i % 2 ? "#828093" : "#69677d",
        );
      }
      c.restore();
    }
    if (o.noise) {
      c.save();
      c.translate(p.x, p.y);
      for (let i = 0; i < 2; i++) {
        const progress = (time / 1650 + i * 0.5) % 1;
        c.beginPath();
        c.arc(0, 0, o.noise * progress, 0, 2 * Math.PI);
        c.lineWidth = 2;
        c.strokeStyle = `rgba(255,255,221,${(1 - progress) * 0.77})`;
        c.stroke();
      }
      c.setLineDash([4, 9]);
      c.strokeStyle = "#25526a88";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 0, o.noise, 0, 2 * Math.PI);
      c.stroke();
      c.restore();
    }
    if (o.rain) {
      c.save();
      c.translate(p.x, p.y);
      for (let i = 0; i < o.w; i += 11) {
        const limit = rainDistance?.(o as Prop, p.x + i - o.w / 2) ?? 480 - p.y;
        for (let y = o.h / 2 + ((time * 0.29 + i * 13) % 56); y + 10 < limit; y += 56)
          box(i - o.w / 2, y, 2, 10, "#3585d8", 1);
      }
      c.restore();
    }
    if (o.airflow) {
      const jet = outlet(o);
      const lengths = (o as Partial<Prop>).streams;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle + jet.angle);
      c.translate(jet.offset, 0);
      for (let i = 0; i < jet.count; i++) {
        const y = jet.side(i);
        const length = lengths?.[i] ?? jet.reach;
        c.globalAlpha *= 0.65;
        box(0, y - 1, length, 2, "#ecffff", 1);
        c.globalAlpha /= 0.65;
        for (let x = (time * 0.22 * o.airflow + i * 23) % 68; x + 9 < length; x += 68) {
          path("#127987", x, y - 5, x + 9, y, x, y + 5, x + 3, y);
        }
      }
      c.restore();
    }
    if (o.glow) {
      const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, o.glow);
      glow.addColorStop(0, "#fff6a1bd");
      glow.addColorStop(1, "#fff6a100");
      c.fillStyle = glow;
      c.fillRect(p.x - o.glow, p.y - o.glow, o.glow * 2, o.glow * 2);
    }
    if (o.winged) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const size = Math.min(1.25, Math.max(0.45, o.w / 70));
      c.scale(size, size);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.translate((o.w * 0.36) / size, 0);
        c.rotate(o.flying && !o.sleeping ? Math.sin(time / 105) * 0.4 : 0.8);
        path(ink, -6, 6, 2, -10, 38, -31, 34, -14, 26, -5, 30, -4, 17, 8, 4, 12);
        path(cream, -3, 4, 4, -8, 34, -26, 31, -15, 13, -2, 24, -3, 15, 5, 4, 9);
        c.restore();
      }
      c.restore();
    }
    if (o.thrust) {
      const jet = outlet(o);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle + jet.angle);
      c.translate(-jet.offset, 0);
      const length = 23 + o.thrust * 0.045 + Math.sin(time / 31) * 4;
      path(red, 0, -10, -length, 0, 0, 10);
      path("#ffe553", 0, -6, -length * 0.7, 0, 0, 6);
      box(-7, -11, 9, 22, ink, 2);
      box(-6, -8, 5, 16, "#9bbdcc", 2);
      c.restore();
    }
    if (o.art === "drawbridge" && o.doorway) {
      const previous = bridgeAngles.get(o);
      const target = o.passage ? 1.31 : 0;
      const step = previous ? Math.max(0, time - previous.time) * 0.006 : 0;
      const tilt = previous
        ? previous.angle + Math.max(-step, Math.min(step, target - previous.angle))
        : target;
      bridgeAngles.set(o, { angle: tilt, time });
      const span = o.w / 2,
        h = o.h,
        beam = finish(o, o.color ?? (o.metal ? "#90aaba" : "#cf8646"));
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.translate(-span, 0);
        // The moving deck and its edge stripe rotate about each pier.
        box(-11, -12, 22, 26, ink, 4);
        box(-7, -9, 14, 20, selected ? "#ffce50" : "#788999", 2);
        c.rotate(-tilt);
        box(0, -h / 2, span, h, ink, 2);
        box(2, 2 - h / 2, span - 4, h - 4, beam);
        for (let x = 15; x < span - 10; x += 18) {
          box(x, 2 - h / 2, 2, h - 4, ink);
          box(x + 3, 2 - h / 2, 10, 2, cream);
        }
        box(0, -h / 2, span, 2, cream);
        box(span - 9, -h / 2, 6, h, "#ffcb45");
        disk(0, 0, 9, ink);
        disk(0, 0, 6, o.passage ? red : "#65ee9e");
        disk(0, 0, 2, ink);
        c.restore();
      }
      c.restore();
    } else if (o.doorway) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const w = o.w,
        h = o.gateHeight || o.h;
      if (o.gateHeight) {
        // The upper facade is shorter than the route drawn over the whole building.
        drawBody(
          { ...o, climbPath: undefined, h: o.h - h },
          { x: 0, y: -h / 2 },
          0,
          time,
          selected,
          false,
        );
        c.translate(0, (o.h - h) / 2);
      }
      const trim = o.gateTint?.color ?? finish(o, o.color ?? "#8698b2");
      if (selected) box(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, "#ffce5080", 5);
      if (!o.passage) {
        box(-w / 2, -h / 2, w, h, ink, 4);
        box(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, trim, 2);
        const n = Math.max(1, Math.floor(h / 16));
        for (let i = 1; i < n; i++) box(-w / 2 + 2, -h / 2 + (h * i) / n, w - 4, 3, ink);
      } else {
        c.setLineDash([5, 6]);
        c.strokeStyle = "#237961";
        c.lineWidth = 2;
        c.strokeRect(-w / 2, -h / 2, w, h);
      }
      if (o.gateHeight) {
        // Recessed jambs stay visible behind racers in the open passage.
        for (const side of [-1, 1]) {
          const x = side * (w / 2 - 6);
          box(x - 6, -h / 2, 12, h, ink, 2);
          box(x - 4, -h / 2, 8, h - 2, trim, 1);
          for (let y = 16 - h / 2; y < h / 2; y += 16) box(x - 4, y, 8, 2, ink);
          path(ink, x - 5 * side, -h / 2 + 6, x - 5 * side, 22 - h / 2, x - 20 * side, 6 - h / 2);
        }
      }
      box(-w / 2 - 3, -h / 2 - 2, w + 6, 12, ink, 3);
      box(-w / 2, -h / 2 + 1, w, 6, o.passage ? "#65ee9e" : trim, 2);
      if (burning) flames(w, h, time);
      c.restore();
    } else if (o.shaped) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const r = o.w / 2;
      const frame = (size: number, color: string) => {
        if (o.round) disk(0, 0, size, color);
        else box(-size, -size, size * 2, size * 2, color, 2);
      };
      if (selected) {
        frame(r + 5, ink);
        frame(r + 4, "#ffce50");
      }
      if (burning) flames(o.w, o.h, time);
      frame(r, ink);
      frame(r - Math.min(3, r / 4), o.material === "wood" ? "#d59755" : "#badbe2");
      // Keep the identity art visible inside the new collision silhouette.
      const scale = o.round ? 0.63 : 0.82;
      c.scale(scale, scale);
      drawBody(o, { x: 0, y: 0 }, 0, time, false, false, riderFacing);
      c.restore();
    } else drawBody(o, p, angle, time, selected, burning, riderFacing);
    if (o.attachedLift) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      drawLift(o.attachedLift.w, o.h, o.attachedLift.color ?? ink);
      c.restore();
    }
    if (o.attachedSteps === "spiral") {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      drawClimb("spiral", o.w, o.h, "#5086ac");
      c.restore();
    } else if (o.attachedSteps) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const left = stepOffset(o.w, 0),
        right = stepOffset(o.w, 1),
        bottom = o.h / 2;
      path(
        ink,
        left - 8,
        bottom,
        left - 8,
        bottom - 8,
        right - 8,
        -bottom,
        right + 8,
        -bottom,
        right + 8,
        12 - bottom,
        left + 8,
        bottom,
      );
      path(
        o.motorTint?.color ?? "#d08343",
        left - 5,
        bottom - 4,
        right - 6,
        3 - bottom,
        right + 5,
        6 - bottom,
        left + 5,
        bottom - 2,
      );
      const steps = o.attachedSteps !== "ramp";
      const speed = stairLift(o);
      const count = steps ? Math.max(2, Math.round(o.h / 15)) : 1;
      const span = steps ? Math.max(16, (o.w - 20) / count + 5) : 20;
      const phase = ((((time * speed * count) / (1000 * o.h)) % 1) + 1) % 1;
      for (let i = speed ? 0 : 1; i <= count; i++) {
        const progress = i === count ? 1 : (i + phase) / count;
        const x = stepOffset(o.w, progress),
          y = bottom - o.h * progress;
        const width = i === count ? 20 : span;
        box(x - width / 2, y, width, 8, ink, 2);
        box(x - width / 2 + 2, y + 2, width - 4, 3, "#ffda6c", 1);
      }
      c.restore();
    }
    // A gated climb spans the entrance and facade. Vertical routes
    // follow the center line, while face routes start at either edge.
    if (
      o.modifiers.includes("climbable") &&
      (o.gateHeight || (o.climbPath === "face" && (!o.art || o.art === "stone")))
    ) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      drawFaceHolds(o.climbPath === "vertical" ? 0 : o.w, o.h);
      c.restore();
    }
    if (typeof o.attachedClimb === "object") {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const { art, w, color } = o.attachedClimb;
      if (art === "ladder") drawLadder(Math.min(o.w, w), o.h, color ?? "#ffbd40", false);
      else drawClimb(art, Math.min(o.w, w), o.h, color ?? "#7aca38");
      c.restore();
    } else if (o.attachedClimb && o.art !== "ladder") {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const rope = o.attachedClimb === "rope ladder";
      drawLadder(Math.min(rope ? 32 : 38, o.w), o.h, rope ? "#db9f5a" : "#ffbd40", rope);
      c.restore();
    }
    if (o.modifiers.includes("saddled")) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      c.translate(0, -o.h * 0.29);
      const scale = Math.min(1, o.w / 58, o.h / 34);
      c.scale(scale, scale);
      box(-18, -7, 36, 20, ink, 6);
      box(-15, -4, 30, 14, "#b93e34", 4);
      box(-20, -10, 40, 9, ink, 4);
      box(-17, -8, 34, 4, "#c88045", 2);
      box(-3, -1, 6, 14, ink);
      box(-6, 9, 12, 8, ink, 3);
      box(-4, 11, 8, 4, "#ffd65d", 2);
      c.restore();
    }
    if (o.coating) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const color = { oily: "#453753", muddy: "#814322", gluey: "#b4dc41" }[o.coating];
      const r = Math.min(o.h / 5, 6);
      const y = -o.h / 2 + r;
      box(-o.w * 0.43, y - r, o.w * 0.86, r * 2, color, r);
      for (const i of [-3, 0, 2]) {
        const x = (o.w * i) / 9;
        box(x - r * 0.7, y, 1.4 * r, (i === 0 ? 3 : 2) * r, color, r);
        disk(x, y, r * 0.35, cream);
      }
      c.restore();
    }
    if (o.wet) {
      for (const i of [-1, 0, 1]) {
        const dx = i * o.w * 0.34;
        const x = p.x + dx * Math.cos(angle);
        const y = p.y + dx * Math.sin(angle) + ((time / 850 + i * 0.3 + 1) % 1) * 16;
        disk(x, y, 4, "#146999");
        disk(x, y - 1, 3, "#51dcff");
        disk(x - 1, y - 2, 1, cream);
      }
    }
    if (o.powerSource || o.needsPower || o.energized) {
      const y =
        p.y - (Math.abs(Math.cos(angle)) * o.h) / 2 - (Math.abs(Math.sin(angle)) * o.w) / 2 - 13;
      if (o.windPowered) {
        const color = o.energized ? "#e7ffff" : "#62869b";
        for (const i of [-1, 0, 1]) box(p.x - 20 + i * 3, y + 5 * i - 1, 35, 2, color, 1);
      }
      if (o.solar) {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          disk(
            p.x + Math.cos(a) * 12,
            y + Math.sin(a) * 12,
            2,
            o.energized ? "#ffe347" : "#62869b",
          );
        }
      }
      disk(p.x, y, 10, ink);
      const x = p.x;
      path(
        o.energized ? "#ffe347" : "#99a7b0",
        x + 2,
        y - 8,
        x - 6,
        y + 1,
        x - 1,
        y + 1,
        x - 3,
        y + 8,
        x + 6,
        y - 2,
        x + 1,
        y - 2,
      );
    }
    if (o.broken) {
      const x = p.x - o.w / 2 + 5,
        y = p.y - o.h / 2 + 5;
      disk(x, y, 13, ink);
      disk(x, y, 10, "#f45638");
      path(
        cream,
        x - 2,
        y - 9,
        x + 4,
        y - 9,
        x,
        y - 2,
        x + 6,
        y - 2,
        x - 3,
        y + 10,
        x,
        y + 2,
        x - 6,
        y + 2,
      );
    }
    if (o.locked || (o.open && !o.rewards && o.art !== "drawbridge")) {
      const x = p.x,
        height = o.gateHeight || o.h,
        y = p.y + (o.h - height) / 2 + (o.passage ? -height / 2 + 4 : 2);
      const shackle = o.locked && !o.passage ? x : x + 12;
      box(shackle - 9, y - 17, 18, 20, ink, 8);
      box(shackle - 5, y - 13, 10, 15, cream, 5);
      box(x - 13, y - 6, 26, 21, ink, 5);
      box(x - 10, y - 3, 20, 15, o.open ? "#66d895" : (o.lockTint?.color ?? "#ffca42"), 3);
      if (o.lockTint && !o.open) disk(x, y + 2, 4, cream);
      disk(x, y + 2, 3, ink);
      box(x - 2, y + 2, 4, 7, ink);
    }
    if (o.thirsty || o.hungry || o.fed) {
      const x = p.x + (o.powerSource || o.needsPower ? 26 : 0);
      const y = p.y - (Math.abs(Math.cos(angle)) * o.h + Math.abs(Math.sin(angle)) * o.w) / 2 - 16;
      disk(x, y, 13, ink);
      disk(x, y, 11, cream);
      if (o.thirsty) {
        path("#147db9", x, y - 9, x + 6, y + 1, x - 6, y + 1);
        disk(x, y + 2, 6, "#147db9");
        disk(x - 2, y + 2, 2, cream);
      } else if (o.fed) {
        path(
          "#438240",
          x - 8,
          y,
          x - 5,
          y - 3,
          x - 1,
          y + 1,
          x + 5,
          y - 6,
          x + 8,
          y - 3,
          x - 1,
          y + 7,
        );
      } else {
        if (o.maturesTo) {
          disk(x + 12, y - 6, 8, ink);
          path(
            "#baf688",
            x + 12,
            y - 12,
            x + 17,
            y - 6,
            x + 14,
            y - 6,
            x + 14,
            y - 1,
            x + 10,
            y - 1,
            x + 10,
            y - 6,
            x + 7,
            y - 6,
          );
        }
        disk(x - 3, y + 2, 5, red);
        disk(x + 3, y + 2, 5, red);
        path("#45863e", x, y - 2, x + 2, y - 8, x + 8, y - 7, x + 5, y - 3);
      }
    }
    if (o.mood && !o.animal && !o.art && o.noun !== "bird" && o.noun !== "fish") {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const r = Math.min(8, o.w / 6, o.h / 4);
      for (const side of [-1, 1]) {
        const x = side * r * 1.2;
        disk(x, 0, r, ink);
        disk(x, 0, r * 0.85, cream);
        disk(x + Math.sign(o.speed) * r * 0.28, 0, r * 0.46, ink);
        if (o.mood === "angry")
          path(
            ink,
            x - side * r,
            0,
            x + side * r,
            -r,
            x + side * r,
            -r * 1.45,
            x - side * r,
            -r * 0.6,
          );
      }
      c.restore();
    }
    if (o.launchSpeed || (o.jumpSpeed && !o.fixed)) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const y = o.launchSpeed ? -o.h / 2 : o.h / 2 - 5;
      const n = o.launchSpeed && o.w > 65 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const x = ((i - (n - 1) / 2) * o.w) / 4;
        path(ink, x - 9, y + 3, x, y - 7, x + 9, y + 3, x + 9, y + 9, x, y + 2, x - 9, y + 9);
        path("#ffec67", x - 6, y + 3, x, y - 4, x + 6, y + 3, x + 6, y + 5, x, y, x - 6, y + 5);
      }
      c.restore();
    }
    if (o.wheels) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      const radius = Math.min(o.h * (o.art === "bike" ? 0.32 : 0.24), o.w * 0.17);
      const speed = "body" in o ? (o as Prop).body.linvel().x : o.speed;
      for (const side of [-1, 1]) {
        c.save();
        c.translate(side * o.w * 0.3, o.h / 2 - radius);
        disk(0, 0, radius, ink);
        disk(0, 0, radius * 0.65, cream);
        c.rotate((time * speed) / 1000 / radius);
        box(-radius * 0.57, -radius * 0.1, radius * 1.14, radius * 0.2, ink);
        disk(0, 0, radius * 0.27, ink);
        c.restore();
      }
      c.restore();
    }
    if (o.hasBelt && !isEscalator(o)) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      c.scale(Math.sign(o.conveyor) || 1, 1);
      const h = Math.min(16, o.h);
      const y = -o.h / 2;
      box(-o.w / 2, y, o.w, h, ink, 4);
      const step = Math.min(25, o.w);
      const phase = o.friction ? ((time * Math.abs(o.conveyor)) / 1000) % step : 0;
      for (let x = -o.w / 2 + phase; x + 11 < o.w / 2; x += step) {
        path(
          o.conveyor ? (o.friction ? "#ffdb4c" : "#9feeff") : "#b9b8ac",
          x,
          y + 2,
          x + 5,
          y + 2,
          x + 11,
          y + h / 2,
          x + 5,
          y + h - 2,
          x,
          y + h - 2,
          x + 6,
          y + h / 2,
        );
      }
      c.restore();
    }
    if (o.sparkle) {
      for (let i = 0; i < 5; i++) {
        const x = p.x + Math.sin(9 * i + time / 1200) * o.w * 0.48;
        const y = p.y + Math.cos(5 * i + time / 1800) * o.h * 0.55;
        const r = 4 + 3 * Math.sin(time / 220 + 3 * i);
        path(
          "#ffffea",
          x - r,
          y,
          x - 1,
          y - 1,
          x,
          y - r * 1.4,
          x + 1,
          y - 1,
          x + r,
          y,
          x + 1,
          y + 1,
          x,
          y + r * 1.4,
          x - 1,
          y + 1,
        );
      }
    }
    if (!o.fragile) return;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(angle);
    c.scale(Math.min(o.w, o.h * 2) / 40, o.h / 40);
    path(ink, -4, -19, 5, -4, 0, -2, 6, 16, -6, -4, -1, -6);
    path(cream, -1, -18, 9, -3, 4, -1, 6, 9, 0, -2, 5, -4);
    c.restore();
  }
  function drawLift(w: number, h: number, color: string | CanvasPattern) {
    const left = -w / 2,
      top = -h / 2;
    box(left, top, w, h, "#13294188", 5);
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 6);
      box(x - 6, top, 12, h, ink, 3);
      box(x - 3, top + 3, 6, h - 6, color, 2);
      box(side * w * 0.19 - 1, top, 2, h, "#b6cfda");
    }
    for (const y of [top, -top - 9]) {
      box(left, y, w, 9, ink, 3);
      box(left + 3, y + 2, w - 6, 4, color, 1);
    }
    for (const side of [-1, 1]) {
      const y = side * Math.min(24, h * 0.17);
      c.save();
      c.translate(0, y);
      c.scale(Math.min(1, w / 58), side);
      path(ink, -13, -6, 0, 7, 13, -6, 13, 1, 0, 14, -13, 1);
      path(cream, -10, -3, 0, 6, 10, -3, 10, 1, 0, 10, -10, 1);
      c.restore();
    }
  }
  function drawFaceHolds(w: number, h: number) {
    const rows = Math.max(2, Math.round(h / 24));
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.5) / rows;
      const offset = faceOffset(w, t);
      const y = h * (0.5 - t);
      for (const x of offset < 7 ? [0] : [-offset, offset]) {
        box(x - 7, y - 4, 14, 9, ink, 4);
        box(x - 5, y - 2, 10, 5, i % 2 ? "#ffc451" : "#8de4dd", 3);
      }
    }
  }
  function drawLadder(w: number, h: number, color: string | CanvasPattern, rope = false) {
    const inset = Math.min(rope ? 3 : 6, w / 6);
    const n = Math.max(3, Math.floor(h / 18));
    for (let i = 0; i < n; i++) {
      const y = -h / 2 + ((i + 0.5) * h) / n;
      box(-w / 2 + inset, y - 4, w - 2 * inset, 8, ink, 3);
      box(-w / 2 + inset, y - 2, w - 2 * inset, 4, cream, 2);
    }
    for (const x of [-w / 2, w / 2 - 2 * inset]) {
      box(x, -h / 2, 2 * inset, h, ink, 4);
      box(x + 2, -h / 2 + 2, 2 * inset - 4, h - 4, color, 3);
      if (rope) for (let i = 0; i < n; i++) disk(x + inset, -h / 2 + ((i + 0.5) * h) / n, 2, cream);
    }
  }
  function drawClimb(art: Idea["art"], w: number, h: number, color: string | CanvasPattern) {
    if (art === "spiral") {
      const n = Math.max(6, Math.round(h / 13));
      box(-6, -h / 2, 12, h, ink, 4);
      box(-3, -h / 2, 5, h, color);
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          x = spiralOffset(w, t),
          y = (h - 9) * (0.5 - t);
        const left = Math.min(0, x - w * 0.17),
          right = Math.max(0, x + w * 0.17);
        box(left, y - 4.5, right - left, 9, ink, 3);
        box(left + 2, y - 2.5, right - left - 4, 5, color, 2);
        box(x - w * 0.13, y - 2.5, w * 0.26, 2, cream);
      }
      // The top landing supports the full width when the player exits.
      box(-w / 2, -h / 2, w, 9, ink, 3);
      box(-w / 2 + 2, -h / 2 + 2, w - 4, 5, color, 2);
      box(-w / 2 + 4, -h / 2 + 2, w - 8, 2, cream);
      return true;
    }
    if (art === "rope" || art === "vine" || art === "pole") {
      const vine = art === "vine";
      const shaft = vine ? w * 0.28 : art === "rope" ? w * 0.7 : w;
      box(-shaft / 2, -h / 2, shaft, h, ink, 4);
      box(-shaft / 2 + 2, -h / 2 + 2, shaft - 4, h - 4, color, 3);
      const n = Math.max(1, Math.floor(h / (vine ? 21 : 30)));
      for (let i = 0; i < n; i++) {
        const y = -h / 2 + ((i + 0.5) * h) / n;
        if (vine) {
          c.save();
          c.translate(0, y);
          c.scale(((i % 2 ? 1 : -1) * w) / 46, Math.min(1, h / n / 21));
          path(ink, 0, 5, 6, -6, 23, -10, 19, 3, 10, 8);
          path(color, 4, 3, 9, -4, 20, -7, 16, 1, 10, 5);
          c.restore();
        } else if (art === "rope") {
          disk(0, y, w / 2, ink);
          disk(0, y, w / 2 - 2, color);
          path(cream, -w / 4, y, w / 4, y - 3, w / 4, y, -w / 4, y + 3);
        } else {
          box(-w / 2, y - 2, w, 4, ink);
          box(-w / 2 + 2, y - 1, w - 4, 2, cream);
        }
      }
      return true;
    }
    if (art === "net" || art === "scaffold") {
      const frame = art === "scaffold";
      const nx = frame ? 1 : Math.max(2, Math.round(w / 22));
      const ny = Math.max(2, Math.round(h / (frame ? 44 : 22)));
      c.translate(-w / 2, -h / 2);
      for (let i = 0; i <= nx; i++) {
        const x = ((w - 7) * i) / nx;
        box(x, 0, 7, h, ink, 3);
        box(x + 2, 2, 3, h - 4, color);
      }
      for (let i = 0; i <= ny; i++) {
        const y = ((h - 7) * i) / ny;
        if (frame && i < ny) {
          const bottom = y + (h - 7) / ny;
          for (const flip of [1, -1]) {
            c.save();
            if (flip < 0) {
              c.translate(w, 0);
              c.scale(-1, 1);
            }
            path(ink, 3, y, w - 3, bottom - 1, w - 3, bottom + 6, 3, y + 7);
            path(color, 5, y + 2, w - 5, bottom + 1, w - 5, bottom + 4, 5, y + 5);
            c.restore();
          }
        }
        box(0, y, w, 7, ink, 3);
        box(2, y + 2, w - 4, 3, frame ? "#ffc665" : color);
      }
      return true;
    }
    return false;
  }
  function drawBody(
    o: Idea,
    p: Point,
    angle: number,
    time: number,
    selected = false,
    burning = o.flame,
    riderFacing?: number,
  ) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(angle);
    const { w, h } = o;
    if (selected) {
      box(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10, ink, 8);
      box(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, "#ffce50", 7);
    }
    if (burning) flames(w, h, time);
    const color = finish(
      o,
      o.color ?? (o.bouncy ? "#fb6590" : o.heavy ? "#89929c" : o.floating ? "#59dce5" : "#e99b49"),
    );
    if (
      !o.modifiers.length &&
      /^(plank|log|crate|barrel|basket|parcel|package|bell|sled|paper|letter|tray|raft|cork|magnet)$/.test(
        o.word,
      )
    ) {
      drawItem(c, 0, h / 2, w, h, o.word);
      c.restore();
      return;
    }
    if (o.servingTemperature === "hot" && o.vessel !== "kettle") {
      for (let i = 0; i < 3; i++) {
        const phase = (time / 1050 + i / 3) % 1;
        disk(
          (i - 1) * w * 0.18 + Math.sin(phase * 6) * 2,
          -h / 2 - 2 - phase * 12,
          2 + phase,
          "#ffffffe0",
        );
      }
    }
    if (
      ((!o.pattern || (o.word === "shuttle" && o.pattern === "checked")) &&
        motorArt(c, o, time, riderFacing)) ||
      ((!o.pattern || !o.modifiers.some((m) => m === "striped" || m === "spotted")) &&
        wildlife(c, o, time, riderFacing)) ||
      (!o.pattern &&
        (airframe(c, o, time, riderFacing) ||
          marineArt(c, o, time, riderFacing) ||
          fullProp(c, o, time) ||
          propArt(c, o, time) ||
          drinkArt(c, o, time) ||
          foodArt(c, o, time) ||
          recognitionArt(c, o.word, w, h, time, o.sampleColor ? o.color : undefined)))
    ) {
      c.restore();
      return;
    }
    if (o.dish) {
      c.scale(w / 60, h / 40);
      const bowl = o.dish !== "plate";
      const rim = bowl ? -5 : 7;
      const liquid = o.dish === "soup";
      if (liquid) {
        path(ink, 8, 0, 19, -20, 24, -18, 13, 0);
        path("#bed6e1", 11, -2, 20, -18, 22, -17, 13, -2);
        box(-27, -13, 54, 14, ink, 6);
        box(-23, -10, 46, 10, color, 4);
      } else {
        for (let i = -2; i <= 2; i++) {
          const y = rim - (bowl ? 5 : 13) + Math.abs(i) * 2;
          const x = 9 * i;
          box(x - 7, y - 8, 14, rim - y + 11, ink, 6);
          box(x - 5, y - 5, 10, rim - y + 7, color, 4);
        }
      }
      for (const x of [-14, -4, 7, 14])
        box(x, rim - (liquid ? 4 : 5 + Math.cos(x) * 3), 5, 4, x < 0 ? cream : "#e35933", 2);
      path(ink, -29, rim, 29, rim, 15, 20, -15, 20);
      path("#87c7de", -24, rim + 3, 24, rim + 3, 14, 17, -14, 17);
      box(-30, rim, 60, 8, ink, 4);
      box(-27, rim + 2, 54, 3, cream, 2);
      c.restore();
      return;
    }
    if (o.art === "hearth") {
      if (w < h) {
        c.scale(w / 20, h / 72);
        box(-5, -32, 10, 68, ink, 4);
        box(-2, -25, 4, 58, "#bb7540", 2);
        box(-10, -36, 20, 25, ink, 5);
        for (const y of [-33, -26, -19]) box(-7, y, 14, 5, burning ? "#ffb249" : color, 2);
      } else {
        c.scale(w / 74, h / 26);
        for (const side of [-1, 1]) {
          c.save();
          c.rotate(side * 0.21);
          box(-31, -8, 62, 15, ink, 6);
          box(-28, -5, 56, 9, color, 4);
          disk(24 * side, -1, 4, "#f5c781");
          c.restore();
        }
        for (let i = -2; i <= 2; i++) {
          box(i * 14 - 8, 2, 16, 11, ink, 5);
          box(i * 14 - 6, 4, 12, 6, i % 2 ? "#82879a" : "#abb4ba", 3);
        }
      }
      c.restore();
      return;
    }
    if (drawClimb(o.art, w, h, color)) {
      c.restore();
      return;
    }
    if (o.art === "treehouse") {
      c.scale(w / 142, h / 188);
      box(-15, -35, 30, 129, ink, 5);
      box(-11, -33, 22, 125, "#935934", 4);
      for (const side of [-1, 1]) {
        disk(42 * side, -46, 29, ink);
        disk(42 * side, -46, 25, color);
        disk(53 * side, -24, 17, ink);
        disk(53 * side, -24, 13, color);
      }
      box(-49, -83, 98, 72, ink, 4);
      box(-45, -81, 90, 65, "#c77c3a", 2);
      for (let y = -71; y < -14; y += 11) box(-44, y, 88, 2, "#915330");
      for (const side of [-1, 1]) {
        box(28 * side - 11, -58, 22, 26, ink, 2);
        box(28 * side - 8, -55, 16, 19, "#ffd66b");
        box(28 * side - 1, -55, 2, 19, ink);
      }
      box(-59, -94, 118, 16, ink, 4);
      box(-55, -91, 110, 8, "#de5942", 2);
      box(-62, -19, 124, 11, ink, 3);
      box(-59, -16, 118, 5, "#f5bc62", 2);
      if (o.climbPath === "vertical" && !o.attachedLift && !o.attachedClimb) {
        for (const x of [-12, 8]) box(x, -94, 4, 188, ink);
        for (let y = -90; y < 92; y += 16) {
          box(-13, y, 26, 7, ink, 2);
          box(-11, y + 2, 22, 3, "#ffd266", 1);
        }
      }
      c.restore();
      return;
    }
    if (o.art === "fence" || o.art === "mesh") {
      c.translate(-w / 2, -h / 2);
      if (o.art === "mesh") {
        c.save();
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        c.strokeStyle = color;
        c.lineWidth = 2;
        c.beginPath();
        for (let x = -h; x <= w; x += 16) {
          c.moveTo(x, 0);
          c.lineTo(x + h, h);
          c.moveTo(x, h);
          c.lineTo(x + h, 0);
        }
        c.stroke();
        c.restore();
        for (const x of [0, w - 8]) {
          box(x, 0, 8, h, ink, 3);
          box(x + 2, 2, 4, h - 4, color);
        }
      } else {
        const count = Math.max(1, Math.round(w / 18));
        const step = w / count;
        for (let i = 0; i < count; i++) {
          const x = i * step;
          path(ink, x, h, x, 8, x + step / 2, 0, x + step - 1, 8, x + step - 1, h);
          box(x + 3, 8, step - 7, h - 10, color, 2);
        }
      }
      const bars = Math.max(2, Math.floor(h / 38));
      for (let i = 0; i < bars; i++) {
        const y = 4 + ((h - 14) * i) / (bars - 1);
        box(0, y, w, 10, ink, 2);
        box(2, y + 2, w - 4, 5, color, 1);
        if (o.climbPath === "face")
          for (const side of [-1, 1])
            disk(w / 2 + side * faceOffset(w, 1 - y / h), y + 4, 3, "#ffd266");
      }
      c.restore();
      return;
    }
    if (o.art === "fireStation") {
      c.scale(w / 142, h / 164);
      box(-71, -82, 142, 164, ink, 4);
      box(-68, -79, 136, 158, color, 3);
      for (let y = -71; y < 78; y += 9) box(-68, y, 136, 1, "#49293666");
      box(-69, -80, 138, 5, cream);
      box(-69, -6, 138, 6, cream);
      for (const side of [-1, 1]) {
        const x = side * 37;
        for (const dx of [-12, 12]) {
          box(x + dx - 10, -49, 20, 32, ink, 4);
          box(x + dx - 7, -45, 14, 24, "#ffdb76", 2);
          box(x + dx - 7, -35, 14, 3, ink);
        }
        box(x - 25, 9, 50, 73, ink, 4);
        box(x - 22, 13, 44, 65, "#93acbb", 3);
        for (let y = 20; y < 77; y += 9) box(x - 22, y, 44, 2, "#54667b");
        box(x - 18, 22, 36, 12, ink, 2);
        for (const dx of [-10, 0, 10]) box(x + dx - 4, 24, 8, 8, "#afdff6", 1);
        box(x - 15, -70, 30, 12, ink, 5);
        box(x - 12, -67, 24, 6, Math.sin(time / 210) * side > 0 ? "#ffed91" : "#e65437", 3);
      }
      c.restore();
      return;
    }
    if (o.art === "masonry" || o.art === "keep" || o.art === "clockTower" || o.art === "highrise") {
      c.translate(-w / 2, -h / 2);
      const city = o.art === "highrise",
        clock = o.art === "clockTower",
        castle = o.art === "keep";
      const cap = castle ? Math.min(13, h * 0.1) : 0;
      box(0, cap, w, h - cap, ink, 3);
      box(3, cap + 3, w - 6, h - cap - 6, color, 1);
      const cols = Math.max(2, Math.round(w / (city ? 24 : 31)));
      const rows = Math.max(2, Math.round((h - cap) / (city ? 29 : 18)));
      const dx = (w - 8) / cols,
        dy = (h - cap - 8) / rows;
      for (let i = 0; i < rows; i++) {
        const y = cap + 4 + i * dy;
        if (!city) box(3, y, w - 6, 2, "#162a4044");
        for (let j = 0; j < cols; j++) {
          const x = 4 + j * dx;
          if (city) {
            box(x + 2, y + 3, dx - 4, dy - 6, ink, 2);
            box(x + 4, y + 5, dx - 8, dy - 11, (i * 3 + j * 7) % 5 < 2 ? "#ffd673" : "#91d3e9", 1);
            box(x, y + dy - 4, dx, 3, "#15335299");
          } else box(x + ((i % 2) * dx) / 2, y, 2, dy, "#162a4044");
        }
      }
      if (castle) {
        const n = Math.max(3, Math.round(w / 25)),
          step = w / (n - 0.38);
        for (let i = 0; i < n; i++) {
          box(step * i, 0, step * 0.62, cap + 4, ink, 1);
          box(step * i + 2, 3, step * 0.62 - 4, cap, color, 1);
        }
        for (const f of [0.24, 0.76]) {
          box(w * f - 5, h * 0.29, 10, 22, ink, 5);
          box(w * f - 2, h * 0.29 + 3, 4, 13, "#ffd673", 2);
        }
        const door = Math.min(36, w * 0.36, h * 0.25);
        box((w - door) / 2, h - door * 1.3, door, door * 1.3, ink, door / 2);
        box((w - door) / 2, h - door * 0.65, door, door * 0.65, ink);
        for (let i = 1; i < 5; i++)
          box((w - door) / 2 + (i * door) / 5 - 1, h - door, 2, door, "#ad835d");
      }
      if (clock) {
        const r = Math.min(w * 0.37, h * 0.23),
          y = r + 10;
        disk(w / 2, y, r, ink);
        disk(w / 2, y, r * 0.87, cream);
        box(w / 2 - 2, y - r * 0.7, 4, r * 0.7, ink);
        box(w / 2, y - 2, r * 0.55, 4, ink);
        disk(w / 2, y, 3, red);
      }
      box(0, cap, w, 5, ink, 2);
      box(2, cap, w - 4, 2, cream);
      if (o.climbPath === "face") {
        const steps = Math.max(2, Math.floor(h / 32));
        for (let i = 0; i < steps; i++) {
          const y = (h * (i + 0.5)) / steps;
          for (const side of [-1, 1]) {
            const x = w / 2 + side * faceOffset(w, 1 - y / h);
            box(x - 7, y - 4, 14, 8, ink, 3);
            box(x - 5, y - 3, 10, 4, "#ffc451", 2);
          }
        }
      }
      c.restore();
      return;
    }
    if (o.landform) {
      const left = -w / 2,
        top = -h / 2;
      const ice = o.cold;
      const lava = o.landform === "volcano" && burning;
      box(left, top, w, h, ink, 7);
      box(left + 3, top + 3, w - 6, h - 6, color, 4);
      const bands = Math.max(2, Math.round(h / 24));
      for (let i = 0; i < bands; i++) {
        const y = top + 3 + (i * (h - 6)) / bands;
        const depth = (h - 6) / bands;
        const x = Math.sin(i * 4.6) * w * 0.3;
        path(
          i % 2 ? "#15274538" : "#ffdb902a",
          left + 3,
          y,
          x,
          y + depth * 0.46,
          -left - 3,
          y,
          -left - 3,
          y + depth,
          left + 3,
          y + depth,
        );
        path("#16243355", x, y + depth * 0.46, x + 5, y + depth * 0.4, x + 3, y + depth);
      }
      const cap = ice
        ? "#ddfaff"
        : lava
          ? "#ff9024"
          : o.landform === "hill"
            ? "#84bd48"
            : o.landform === "dune"
              ? "#ffda81"
              : "#ffffff55";
      box(left + 3, top + 3, w - 6, 6, cap, 2);
      const count = Math.max(3, Math.round(w / 17));
      for (let i = 0; i < count; i++) {
        const x = left + 3 + (i * (w - 6)) / count;
        const width = (w - 6) / count;
        const drop = lava
          ? 15 + 8 * Math.sin(time / 180 + i)
          : ice
            ? 10 + ((i * 17) % 15)
            : 4 + ((i * 7) % 6);
        path(cap, x, top + 8, x + width * 0.6, top + 8 + drop, x + width, top + 8);
      }
      if (o.climbPath === "face") {
        for (let i = 0; i < bands; i++) {
          const t = (i + 0.5) / bands;
          for (const side of [-1, 1]) {
            const x = side * faceOffset(w, t),
              y = -top - h * t;
            box(x - 7, y - 3, 14, 8, ink, 3);
            box(x - 5, y - 2, 10, 4, ice ? "#72d8ff" : "#ffc451", 2);
          }
        }
      }
      c.restore();
      return;
    }
    if (o.art === "holds") {
      box(-w / 2, -h / 2, w, h, ink, 9);
      box(3 - w / 2, 3 - h / 2, w - 6, h - 6, color, 6);
      if (o.climbPath === "face") drawFaceHolds(w, h);
      c.restore();
      return;
    }
    if (o.liftRate && !o.attachedLift) {
      drawLift(w, h, color);
      c.restore();
      return;
    }
    if (o.art === "ladder") {
      drawLadder(w, h, color);
      c.restore();
      return;
    }
    if (o.art === "escalator") {
      const speed = stairLift(o);
      const steps = Math.max(4, Math.round(h / 14));
      const rise = h / steps,
        run = (w - 20) / steps;
      const phase = ((((time * speed) / (1000 * rise)) % 1) + 1) % 1;
      c.translate(-w / 2, h / 2);
      path(ink, 0, 0, w - 20, -h, w, -h, w, 0);
      path(color, 10, -3, w - 18, -h + 4, w - 4, -h + 4, w - 4, -3);
      c.save();
      c.beginPath();
      c.rect(0, -h, w, h);
      c.clip();
      for (let i = 0; i < steps; i++) {
        const x = (i + phase) * run,
          y = -(i + phase) * rise;
        box(x, y, run + 2, rise + 1, ink, 1);
        box(x + 1, y + 2, run, 3, speed ? "#ffca55" : cream);
      }
      c.restore();
      box(w - 20, -h, 20, 8, ink, 2);
      box(w - 20, -h + 1, 19, 3, cream);
      path(
        ink,
        2,
        0,
        2,
        -19,
        w - 20,
        -h - 19,
        w - 3,
        -h - 19,
        w - 3,
        -h + 1,
        w - 7,
        -h + 1,
        w - 7,
        -h - 14,
        w - 18,
        -h - 14,
        6,
        -14,
        6,
        0,
      );
      c.translate(w - 28, -21);
      disk(0, 0, 13, ink);
      if (speed) {
        c.rotate(speed > 0 ? -0.65 : Math.PI - 0.65);
        path("#82f7be", -7, -3, 0, -3, 0, -8, 9, 0, 0, 8, 0, 3, -7, 3);
      } else box(-6, -6, 12, 12, "#ffc354", 2);
      c.restore();
      return;
    }
    if (o.cableRate) {
      const span = w - 40;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-span / 2, 0);
      c.quadraticCurveTo(0, 12, span / 2, 0);
      c.strokeStyle = ink;
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.stroke();
      for (const side of [-1, 1]) {
        const x = side * (w / 2 - 10);
        box(x - 10, -8, 20, 16, ink, 4);
        box(x - 8, -6, 16, 12, color, 3);
        disk(x, 0, 4, ink);
        disk(x, 0, 2, cream);
      }
      if (o.climbPath === "cable" && !o.broken) {
        const at = cablePoint(o, 0);
        box(at.x - 2, 0, 4, 15, ink);
        box(at.x - 11, 13, 22, 7, ink, 3);
        box(at.x - 9, 15, 18, 3, color, 1);
        for (let i = 0; i < 2; i++) {
          const x = at.x + 14 + i * 9;
          path(ink, x, 9, x + 7, 14, x, 19, x, 16, x + 3, 14, x, 12);
        }
      }
      c.restore();
      return;
    }
    if (o.art === "ramp") {
      const x = w / 2,
        y = h / 2,
        lip = Math.min(20, x);
      if (o.slideRate) {
        // Match the center line followed by each rider's feet.
        const run = w - 20;
        const length = Math.hypot(run, h);
        for (const t of [0.35, 0.7, 1]) {
          const post = run * (t - 0.5);
          box(post - 5, y - h * t, 10, h * t, ink, 3);
          box(post - 2, y - h * t, 4, h * t, "#89a9b4", 2);
          box(post - 8, y - 5, 16, 5, ink, 2);
        }
        box(x - lip, -y, lip, 10, ink, 3);
        box(x - lip, -y + 2, lip - 2, 5, color, 2);
        c.translate(-run / 2, y);
        c.rotate(-Math.atan2(h, run));
        box(-8, -8, length + 16, 17, ink, 8);
        box(-6, -6, length + 12, 13, color, 6);
        box(0, -5, length, 2, cream, 1);
        for (let d = 16; d < length - 10; d += 30)
          path(cream, d - 5, 1, d + 2, -2, d + 5, -2, d, 1, d + 5, 4, d + 2, 4);
        c.restore();
        return;
      }
      path(ink, -x, y, x - lip, -y, x, -y, x, y);
      path(color, -x + 10, y - 3, x - lip + 1, -y + 3, x - 3, -y + 3, x - 3, y - 3);
      for (let i = 1; i < 5; i++) {
        const top = y - (h * i) / 5;
        box(-x + ((w - lip) * i) / 5, top, 4, y - top, ink);
      }
      path(
        cream,
        -x + 11,
        y - 4,
        x - lip + 1,
        -y + 2,
        x - 2,
        -y + 2,
        x - 2,
        -y + 5,
        x - lip + 2,
        -y + 5,
      );
      c.restore();
      return;
    }
    if (o.art === "stairs") {
      const n = Math.max(3, Math.round(h / 16));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w * i) / n,
          y = h / 2 - (h * (i + 1)) / n;
        box(x, y, w / n + 1, h / 2 - y, ink, 2);
        box(x + 2, y + 2, w / n - 3, h / 2 - y - 4, color, 2);
        box(x, y + 2, w / n, 3, cream, 1);
      }
      c.restore();
      return;
    }
    if (o.objectSpec) {
      const { idle, active } = o.objectSpec;
      const frame = o.reacting && Math.sin(time / 95) > -0.45 ? active : idle;
      c.scale(w / 8, h / 8);
      frame.split("/").forEach((row, y) => {
        for (let x = 0; x < 8; x++) {
          const pixel = row[x];
          if (pixel === ".") continue;
          c.fillStyle = pixel === "x" ? ink : pixel === "+" ? cream : color;
          c.fillRect(x - 4, y - 4, 1.03, 1.03);
        }
      });
      c.restore();
      return;
    }
    if (o.magnetic) {
      c.strokeStyle = "#fffbaf";
      c.lineWidth = 2;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc((side * w) / 2, 0, 14, side > 0 ? -1 : Math.PI - 1, side > 0 ? 1 : Math.PI + 1);
        c.stroke();
      }
    }
    if (o.tempting) {
      const y = -h / 2 - 14 + Math.sin(time / 180) * 2;
      disk(-4, y, 5, red);
      disk(4, y, 5, red);
      path(red, -9, y, 9, y, 0, y + 10);
    }
    if (o.scary) {
      const y = -h / 2 - 5;
      for (const side of [-1, 1])
        path(ink, side * 6, y, side * 12, y - 12, side * 13, y - 6, side * 23, y - 9, side * 14, y);
    }
    if (o.hatchesTo) {
      c.scale(w / 40, h / 40);
      disk(0, 0, 20, ink);
      disk(0, 0, 17, color);
      disk(-6, -7, 4, cream);
      disk(8, 1, 3, "#935848");
      disk(-6, 9, 3, "#935848");
      disk(-10, 2, 2, "#935848");
      c.restore();
      return;
    }
    if (o.nursery) {
      if (o.nursery === "nest") {
        c.scale(w / 90, h / 36);
        path(ink, -45, -14, 45, -14, 31, 16, -31, 16);
        path(color, -40, -11, 40, -11, 29, 13, -29, 13);
        for (let i = -3; i <= 3; i++)
          path("#85492b", i * 10 - 5, -17, i * 10 + 2, -16, i * 9 + 6, 12);
        box(-40, -7, 80, 5, "#ffcb70", 2);
        box(-34, 4, 68, 4, "#ffcb70", 2);
      } else {
        c.scale(w / 60, h / 50);
        box(-30, -25, 60, 50, ink, 7);
        box(-27, -22, 54, 44, color, 5);
        box(-22, -17, 44, 30, ink, 4);
        for (const x of [-14, -7, 0, 7, 14])
          box(x - 2, -13, 4, 22, o.broodRange ? "#ffd559" : "#a6a4b1", 2);
        disk(18, 17, 3, cream);
      }
      c.restore();
      return;
    }
    if (o.repairTool) {
      if (o.repairTool === "kit") {
        c.scale(w / 76, h / 45);
        box(-15, -22, 30, 17, ink, 5);
        box(-10, -18, 20, 10, cream, 2);
        box(-38, -14, 76, 36, ink, 5);
        box(-35, -11, 70, 30, color, 3);
        box(-36, -1, 72, 4, ink);
        for (const x of [-22, 14]) box(x, -4, 8, 10, cream, 1);
      } else if (o.repairTool === "driver") {
        c.scale(w / 74, h / 18);
        box(-36, -4, 70, 8, ink, 2);
        box(-34, -2, 65, 4, "#c1d6df");
        box(-36, -9, 38, 18, ink, 6);
        box(-33, -6, 32, 12, color, 4);
        box(-29, -2, 23, 3, cream, 1);
      } else {
        c.scale(w / 74, h / 24);
        box(-29, -6, 56, 12, ink, 4);
        disk(-27, 0, 10, ink);
        disk(24, 0, 12, ink);
        disk(24, 0, 9, color);
        disk(-27, 0, 7, color);
        box(-27, -3, 50, 6, color);
        disk(-27, 0, 4, ink);
        path(ink, 37, -6, 37, 6, 25, 6, 21, 0, 25, -6);
      }
      c.restore();
      return;
    }
    if (o.lootKind) {
      c.scale(w / 40, h / 40);
      if (o.word === "pearl") {
        disk(0, 0, 20, ink);
        disk(0, 0, 17, color);
        disk(-5, -6, 6, cream);
      } else if (o.lootKind === "coin") {
        disk(0, 0, 20, ink);
        disk(0, 0, 17, color);
        disk(0, 0, 13, ink);
        disk(0, 0, 11, color);
        path(cream, 0, -9, 5, 0, 0, 9, -5, 0);
      } else {
        path(ink, -20, -6, -11, -20, 11, -20, 20, -6, 0, 20);
        path(color, -16, -6, -9, -16, 9, -16, 16, -6, 0, 15);
        path(cream, -16, -6, -9, -16, -4, -6);
        path(cream, -4, -6, 4, -6, 0, 12);
        box(-16, -7, 32, 2, ink);
      }
      c.restore();
      return;
    }
    if (o.lootContainer) {
      c.scale(w / 74, h / 54);
      const safe = o.lootContainer === "safe";
      const trim = safe ? "#c7d2dd" : "#ffc24f";
      if (o.pack === "lunch" || o.pack === "basket") {
        box(-18, -35, 36, 14, ink, 6);
        box(-13, -30, 26, 8, cream, 3);
      }
      if (o.pack === "purse") {
        path(ink, -21, -27, 21, -27, 14, -14, 31, 4, -31, 4, -14, -14);
        box(-32, -3, 64, 30, ink, 12);
        path(color, -15, -24, 15, -24, 10, -13, 27, 5, -27, 5, -10, -13);
        box(-28, 1, 56, 22, color, 9);
        if (o.open) box(-27, -23, 54, 42, ink, 12);
        else {
          box(-18, -17, 36, 8, ink, 4);
          box(-15, -15, 30, 3, cream, 2);
          disk(0, 8, 12, ink);
          disk(0, 8, 9, trim);
          path(cream, 0, 1, 4, 8, 0, 15, -4, 8);
        }
      } else {
        box(-37, -27, 74, 54, ink, safe ? 4 : 10);
        box(-34, -24, 68, 48, color, 6);
      }
      if (safe) {
        box(-29, -20, 58, 40, ink, 3);
        if (!o.open) {
          box(-26, -17, 52, 34, trim, 2);
          disk(0, 0, 14, ink);
          disk(0, 0, 9, color);
          box(-2, -12, 4, 10, cream);
        } else box(-36, -21, 10, 44, trim, 3);
      } else if (o.pack === "basket" || o.pack === "lunch") {
        if (o.pack === "basket") {
          box(-34, -23, 68, 46, color, 5);
          for (let y = -15; y < 23; y += 9)
            for (let x = -31 + (y % 2 ? 0 : 6); x < 26; x += 13) box(x, y, 10, 5, "#ffc479", 1);
        }
        box(-37, -20, 74, 11, ink, 3);
        box(-34, -18, 68, 6, cream, 2);
        for (let x = -32; x < 30; x += 12) box(x, -18, 6, 6, "#f35545");
        if (o.open) box(-32, -22, 64, 38, ink, 5);
        else box(-7, -14, 14, 12, trim, 2);
      } else if (o.pack !== "purse") {
        for (const x of [-26, 18]) box(x, -24, 8, 48, trim, 2);
        box(-36, -7, 72, 5, ink);
        if (o.open) box(-32, -18, 64, 19, ink, 5);
        else box(-8, -10, 16, 14, trim, 2);
      }
      if (o.rewards && o.open) {
        const count = o.rewards.length;
        const slot = count === 1 ? 32 : 54 / count;
        o.rewards.forEach((reward, i) => {
          c.save();
          c.translate(0, (safe ? 0 : -6) + (i - (count - 1) / 2) * slot);
          const scale = Math.min(0.9, 50 / reward.w, (slot - 1) / reward.h);
          c.scale(scale, scale);
          drawBody(reward, { x: 0, y: 0 }, 0, time);
          c.restore();
        });
      } else if (o.open) {
        for (const x of [-17, -6, 5, 16]) {
          const y = (safe ? 9 : -5) - (Math.abs(x) % 5);
          disk(x, y, 7, "#d99020");
          disk(x, y - 2, 6, "#ffdf51");
          disk(x - 2, y - 4, 2, cream);
        }
      }
      c.restore();
      return;
    }
    if (o.keyRing && o.rewards) {
      c.scale(w / 54, h / 24);
      disk(-16, 0, 11, ink);
      disk(-16, 0, 8, color);
      disk(-16, 0, 5, ink);
      const slot = 26 / o.rewards.length;
      o.rewards.forEach((key, i) => {
        c.save();
        c.translate(6, slot * (i + 0.5) - 13);
        c.scale(40 / key.w, Math.min(18, slot) / key.h);
        drawBody(key, { x: 0, y: 0 }, 0, time);
        c.restore();
      });
      c.restore();
      return;
    }
    if (o.keyType) {
      c.scale(w / 54, h / 24);
      if (o.keyType === "card") {
        box(-27, -12, 54, 24, ink, 4);
        box(-24, -10, 48, 20, color, 2);
        box(-24, -6, 48, 5, ink);
        box(-20, 2, 13, 5, cream, 1);
      } else {
        disk(-15, 0, 12, ink);
        box(-8, -5, 35, 10, ink, 2);
        for (const x of [10, 20]) box(x, 0, 7, 11, ink, 1);
        disk(-15, 0, 9, color);
        box(-8, -2, 32, 4, color);
        for (const x of [12, 22]) box(x, 0, 3, 8, color);
        if (o.keyType === "master")
          path(cream, -15, -8, -12, -3, -7, 0, -12, 3, -15, 8, -18, 3, -23, 0, -18, -3);
        else disk(-16, 0, 5, ink);
      }
      c.restore();
      return;
    }
    if (o.art === "mask") {
      c.scale(w / 70, h / 40);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path(ink, 0, -12, 19, -17, 35, -20, 32, 5, 22, 16, 10, 16, 0, 20);
        path(color, 0, -8, 19, -13, 31, -15, 28, 4, 20, 12, 10, 12, 0, 16);
        c.translate(15, 0);
        c.rotate(o.scary ? -0.42 : 0.18);
        box(-10, -6, 20, 12, ink, 6);
        box(-7, -3, 14, 6, cream, 3);
        c.restore();
      }
      path("#ffcf58", 0, -9, 4, -3, 0, 5, -4, -3);
      c.restore();
      return;
    }
    if (o.art === "biscuit") {
      c.scale(w / 40, h / 22);
      for (const side of [-1, 1]) {
        for (const dy of [-4, 4]) {
          disk(side * 13, dy, 7, ink);
          disk(side * 13, dy, 5, color);
        }
      }
      box(-13, -6, 26, 12, ink, 3);
      box(-14, -4, 28, 8, color, 3);
      for (const dx of [-6, 0, 6]) disk(dx, 0, 1.3, ink);
      c.restore();
      return;
    }
    if (o.art === "canvas") {
      c.scale(w / 100, h / 70);
      box(-50, -35, 100, 70, ink, 4);
      box(-47, -32, 94, 64, "#c08e5d", 3);
      box(-43, -28, 86, 56, color, 2);
      if (o.unpainted) {
        c.setLineDash([4, 4]);
        c.strokeStyle = "#ae9f89";
        c.lineWidth = 2;
        c.strokeRect(-35, -20, 70, 40);
      } else {
        path("#ffffff55", -43, 18, -12, -9, 5, 7, 17, -4, 43, 22, 43, 28, -43, 28);
        disk(26, -15, 7, "#ffffff88");
      }
      c.restore();
      return;
    }
    if (o.paintTool && !o.role) {
      if (o.paintTool === "drop") {
        c.scale(w / 40, h / 40);
        path(ink, 0, -21, 16, 0, -16, 0);
        disk(0, 3, 17, ink);
        path(color, 0, -16, 12, 0, -12, 0);
        disk(0, 3, 14, color);
        disk(-5, 0, 4, cream);
      } else if (o.paintTool === "can") {
        c.scale(w / 48, h / 50);
        box(-24, -25, 48, 50, ink, 6);
        box(-21, -21, 42, 42, "#c3d0d4", 3);
        box(-21, -13, 42, 27, color);
        box(-18, -21, 36, 5, color, 2);
        box(6, -19, 8, 14, color, 4);
        box(-16, -12, 5, 25, "#ffffff77", 2);
      } else {
        c.scale(w / 100, h / 20);
        box(-50, -7, 79, 14, ink, 6);
        box(-47, -4, 71, 8, o.paintTool === "pen" ? color : "#d09a57", 4);
        if (o.paintTool === "pen") {
          path(ink, 26, -7, 50, 0, 26, 7);
          path(cream, 27, -4, 42, 0, 27, 4);
          box(-33, -6, 5, 12, cream);
        } else {
          path(ink, 20, -7, 50, -10, 50, 10, 20, 7);
          path(color, 25, -5, 47, -7, 47, 7, 25, 5);
          box(12, -7, 12, 14, "#93adbb");
        }
      }
      c.restore();
      return;
    }
    if (o.surface) {
      c.scale(w / 60, h / 32);
      if (o.surface === "spill" || o.surface === "sand") {
        path(ink, -30, 14, -28, 3, -13, -11, -4, -16, 10, -14, 26, 2, 30, 14);
        path(color, -27, 11, -25, 4, -12, -8, -4, -13, 9, -11, 23, 3, 26, 11);
        if (o.surface === "sand") {
          for (let i = -4; i <= 4; i++) disk(i * 4, 4 + Math.sin(i * 2) * 4, 1.2, "#915420");
        } else box(-11, -6, 13, 4, cream, 2);
      } else {
        const sponge = o.surface === "sponge";
        box(-30, -16, 60, 32, ink, sponge ? 5 : 14);
        box(-27, -13, 54, 26, color, sponge ? 3 : 12);
        if (sponge) {
          box(-27, 6, 54, 7, "#448e68", 2);
          for (const i of [-3, -1, 0, 2, 3]) disk(i * 7, Math.cos(i * 2) * 5 - 4, 2.5, "#bd8126");
        } else {
          box(-19, -9, 28, 4, cream, 2);
          for (const i of [1, 2, 3]) {
            disk(i * 6, Math.sin(i * 4) * 5, 4, cream);
            disk(i * 6, Math.sin(i * 4) * 5, 3, "#a9deff");
          }
        }
      }
      c.restore();
      return;
    }
    if (o.art === "keys" || o.art === "pointer") {
      c.scale(w / 100, h / 44);
      const mouse = o.art === "pointer";
      const lit = o.powerSource ? "#ffed79" : cream;
      box(-50, -22, 100, 44, ink, mouse ? 21 : 6);
      box(-47, -19, 94, 38, color, mouse ? 19 : 4);
      if (mouse) {
        box(4, -19, 4, 38, ink);
        box(4, -2, 43, 4, ink);
        box(9, -5, 21, 10, ink, 5);
        box(11, -3, 17, 6, lit, 3);
      } else {
        for (let row = 0; row < 3; row++)
          for (let col = 0; col < 9; col++) {
            if (row === 2 && col > 1 && col < 7) continue;
            box(-44 + col * 10, -15 + row * 11, 8, 8, ink, 1);
          }
        box(-24, 7, 48, 8, lit, 2);
      }
      c.restore();
      return;
    }
    if (o.art === "slugger") {
      c.scale(w / 100, h / 20);
      path(ink, -48, -5, -20, -5, 11, -10, 46, -10, 50, -6, 50, 6, 46, 10, 11, 10, -20, 5, -48, 5);
      path(color, -47, -3, -19, -3, 12, -7, 45, -7, 47, -4, 47, 4, 45, 7, 12, 7, -19, 3, -47, 3);
      box(-50, -8, 6, 16, ink, 2);
      for (let i = 0; i < 5; i++) box(-42 + 4 * i, -4, 2, 8, red);
      box(22, -5, 20, 2, cream, 1);
      c.restore();
      return;
    }
    if (o.art === "bat") {
      c.scale(w / 100, h / 48);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.rotate(Math.sin(time / 130) * 0.12);
        path(ink, 8, -7, 27, -18, 50, -19, 42, 5, 32, 2, 26, 12, 18, 10, 10, 19);
        path(color, 10, -4, 28, -15, 46, -16, 40, 1, 30, -2, 25, 8, 18, 6, 11, 14);
        path(ink, 5, -6, 17, -23, 16, 0);
        c.restore();
      }
      disk(0, 3, 17, ink);
      disk(0, 3, 14, color);
      for (const i of [-1, 1]) {
        disk(i * 6, 0, 4, cream);
        disk(i * 6, 1, 2, ink);
        path(cream, i * 7, 7, i * 3, 7, i * 5, 13);
      }
      c.restore();
      return;
    }
    if (o.art === "kiwi") {
      c.scale(w / 60, h / 40);
      for (const x of [-17, -5]) box(x, 8, 4, 12, ink);
      disk(-11, -1, 18, ink);
      disk(-11, -1, 15, color);
      disk(3, -8, 11, ink);
      disk(3, -8, 9, color);
      path("#edac49", 10, -9, 31, 7, 10, -3);
      disk(6, -10, 3, cream);
      disk(7, -10, 2, ink);
      c.restore();
      return;
    }
    if (o.sensor && !o.solar && !o.windPowered) {
      const pressed = o.courseControl === "button" ? !o.switchedOff : o.powerSource;
      const indicator = pressed ? "#ffec5d" : "#56717f";
      c.scale(w / 100, h / 44);
      if (o.sensor === "sundial") {
        box(-50, -22, 100, 44, ink, 20);
        box(-46, -19, 92, 38, color, 18);
        c.save();
        c.scale(1, 0.41);
        for (let i = 0; i < 12; i++) {
          c.rotate(Math.PI / 6);
          box(-2, -40, 4, 7, ink);
        }
        if (o.powerSource) {
          c.rotate(o.lightAngle);
          path(ink, 0, -5, 36, 0, 0, 5);
        }
        c.restore();
        path(ink, -8, 5, 0, -16, 8, 5);
        disk(0, 4, 5, indicator);
      } else if (o.sensor === "abacus") {
        box(-50, -22, 100, 44, ink, 3);
        box(-48, -20, 96, 40, color, 2);
        box(-45, -16, 90, 32, cream);
        for (let row = 0; row < 2; row++) {
          const y = row * 15 - 8;
          box(-45, y - 1, 90, 2, ink);
          for (let i = 0; i < 10; i++) {
            const active = o.readingCount > row * 10 + i;
            box(-43 + i * 7 + (active ? 0 : 17), y - 6, 5.5, 12, active ? red : "#638ea6", 2);
          }
        }
      } else {
        box(-50, 0, 100, 22, ink, 3);
        const y = (o.courseControl === "button" ? pressed : o.readingCount) ? -7 : -22;
        box(-45, y, 90, 28, ink, 4);
        box(-42, y + 4, 84, 20, color, 3);
        for (const x of [-12, 0, 12]) box(x - 3, y + 7, 6, 13, indicator, 2);
      }
      c.restore();
      return;
    }
    if (o.optic) {
      if (o.optic === "giant" || o.optic === "eye") {
        c.scale(w / 84, h / 136);
        for (const side of [-1, 1]) {
          box(side * 16 - 10, 32, 20, 36, ink, 6);
          box(side * 31 - 10, -15, 20, 58, ink, 9);
          box(side * 31 - 7, -12, 14, 51, color, 7);
          disk(side * 31, 34, 6, "#d9af74");
          path(cream, side * 17, -50, side * 35, -68, side * 30, -34);
        }
        box(-27, -23, 54, 69, ink, 10);
        box(-24, -20, 48, 62, color, 7);
        box(-26, 23, 52, 10, ink);
        box(-7, 21, 14, 14, "#f4b334", 3);
        box(-32, -60, 64, 56, ink, 18);
        box(-29, -57, 58, 50, color, 15);
        for (const x of o.optic === "eye" ? [0] : [-12, 12]) {
          const r = x ? 10 : 16;
          disk(x, -34, r, ink);
          disk(x, -34, r - 3, cream);
          const a = outlet(o).angle;
          disk(x + 4 * Math.cos(a), -34 + 4 * Math.sin(a), r / 2.3, ink);
        }
        box(-9, -15, 20, 4, ink, 1);
      } else {
        const vertical = o.outlet === "up" || o.outlet === "down";
        c.rotate(outlet(o).angle);
        c.scale((vertical ? h : w) / 96, (vertical ? w : h) / 46);
        if (o.optic === "scope") {
          box(-47, -11, 62, 22, ink, 4);
          box(-42, -7, 52, 14, color, 2);
          box(-21, -16, 53, 32, ink, 4);
          box(-17, -12, 44, 24, color, 3);
          box(16, -22, 32, 44, ink, 4);
          box(20, -18, 17, 36, color, 2);
          box(40, -17, 5, 34, o.beam ? "#8efff2" : "#5a6977", 2);
        } else {
          box(-41, -23, 23, 10, ink, 3);
          box(-48, -17, 75, 40, ink, 5);
          box(-43, -14, 65, 34, color, 3);
          disk(-13, 2, 16, ink);
          disk(-13, 2, 11, "#4988ad");
          disk(-17, -2, 4, cream);
          path(ink, 21, -7, 48, -15, 48, 17, 21, 11);
          box(40, -9, 5, 20, o.beam ? "#8efff2" : "#5a6977");
        }
      }
      c.restore();
      return;
    }
    if (o.aquatic) {
      c.scale(w / 100, h / 60);
      if ((riderFacing ?? o.speed) < 0) c.scale(-1, 1);
      switch (o.aquatic) {
        case "rod":
          path(ink, -49, -30, 49, -21, 49, -7, -49, 0);
          box(-49, -23, 95, 12, color, 3);
          box(-47, -25, 23, 20, ink, 4);
          box(-5, -19, 10, 26, ink);
          disk(0, 10, 16, ink);
          disk(0, 10, 11, cream);
          disk(0, 10, 6, "#3984aa");
          break;
        case "scope":
          box(-20, -29, 40, 58, ink, 8);
          box(-12, -23, 24, 47, color, 5);
          box(0, -27, 43, 13, ink, 2);
          box(-42, 14, 44, 12, ink, 2);
          box(35, -25, 8, 9, "#9aefff");
          break;
        case "sub":
          box(-8, -28, 9, 19, ink);
          box(-7, -29, 17, 7, ink);
          box(-17, -20, 36, 16, ink, 5);
          box(-49, -13, 14, 39, ink, 7);
          box(-42, -13, 91, 42, ink, 21);
          box(-39, -10, 85, 36, color, 18);
          for (const x of [-18, 2, 22]) {
            disk(x, 6, 9, ink);
            disk(x, 6, 6, "#69bad9");
            disk(x - 2, 4, 2, cream);
          }
          break;
        case "mermaid":
          path(ink, 29, -4, 9, 22, -22, 14, -48, 27, -41, 4, -49, -10, -22, 2, 5, 3, 19, -13);
          path(color, 24, -4, 7, 18, -23, 10, -43, 21, -36, 4, -43, -5, -22, 6, 7, 7, 19, -8);
          disk(25, -10, 20, ink);
          disk(26, -10, 17, "#d26446");
          disk(31, -7, 13, "#f7b87e");
          disk(36, -9, 3, ink);
          break;
        case "squid":
          for (let i = -3; i <= 3; i++) {
            const y = 20 + Math.sin(time / 180 + i) * 5;
            box(i * 13 - 6, -4, 12, y + 8, ink, 5);
            box(i * 13 - 3, -4, 6, y + 5, color, 3);
          }
          box(-43, -30, 86, 43, ink, 21);
          box(-40, -27, 80, 37, color, 20);
          for (const x of [-15, 15]) {
            disk(x, -9, 9, cream);
            disk(x + 2, -9, 5, ink);
          }
          break;
      }
      c.restore();
      return;
    }
    if (o.rotor) {
      if (o.rotor === "toy") {
        c.scale(w / 60, h / 60);
        disk(0, 0, 30, ink);
        disk(0, 0, 27, color);
        for (let i = 0; i < 3; i++) {
          c.rotate((2 * Math.PI) / 3);
          path(cream, -4, -5, -17, -15, -7, -24, 1, -19);
        }
        disk(0, 0, 10, ink);
        disk(0, 0, 6, "#ffc13f");
      } else if (o.rotor === "arm") {
        box(-w / 2, -h / 2, w, h, ink, 6);
        box(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, color, 4);
        for (const side of [-1, 1]) {
          for (let i = 1; i <= 3; i++) {
            const x = (w / 2 - 8 * i) * side;
            path(cream, x - 3, -h / 3, x + 1, -h / 3, x + 4, h / 3, x, h / 3);
          }
        }
        disk(0, 0, Math.min(14, h * 0.53), ink);
        disk(0, 0, Math.min(8, h * 0.31), cream);
      } else if (o.rotor === "racket") {
        c.scale(w / 102, h / 44);
        box(-51, -6, 54, 12, ink, 5);
        box(-48, -3, 31, 6, color, 3);
        box(-7, -22, 58, 44, ink, 19);
        box(-4, -19, 52, 38, color, 17);
        for (let i = -2; i <= 2; i++) {
          box(21 + i * 7, -15, 1.5, 30, cream);
          box(3, i * 5, 38, 1.5, cream);
        }
      } else {
        c.scale(w / 72, h / 46);
        path(ink, -36, 21, -32, 5, -10, -20, 0, -23, 10, -20, 32, 5, 36, 21, 21, 18, 0, 2, -21, 18);
        path(
          color,
          -32,
          17,
          -29,
          7,
          -8,
          -17,
          0,
          -20,
          8,
          -17,
          29,
          7,
          32,
          17,
          22,
          15,
          0,
          -2,
          -22,
          15,
        );
        for (const side of [-1, 1])
          path(cream, side * 15, 4, side * 19, -5, side * 24, 1, side * 20, 10);
      }
      c.restore();
      return;
    }
    if (o.role) {
      c.scale(w / 44, h / 78);
      const cloth = color;
      const gold = "#ffc849";
      const skin = "#df9965";
      for (const side of [-1, 1]) {
        box(side * 8 - 5, 20, 10, 18, ink, 4);
        box(side * 16 - 5, 3, 10, 20, ink, 5);
        disk(side * 16, 19, 3, skin);
      }
      box(-15, -3, 30, 31, ink, 6);
      box(-12, 0, 24, 25, cloth, 4);
      box(-12, 16, 24, 4, ink);
      box(-3, 15, 6, 6, gold, 1);
      box(-17, -27, 34, 33, ink, 12);
      box(-14, -24, 28, 27, skin, 10);
      for (const x of [-6, 6]) disk(x, -10, 2.4, ink);
      switch (o.role) {
        case "pirate":
          path(ink, -22, -32, -11, -30, 0, -39, 11, -30, 22, -32, 16, -17, -16, -17);
          disk(0, -27, 5, cream);
          for (const x of [-2, 2]) disk(x, -27, 1.5, ink);
          box(-17, -20, 34, 4, red);
          disk(6, -10, 5, ink);
          path(ink, -12, -18, -6, -18, 10, -10, 7, -8);
          break;
        case "crown":
          path(gold, -17, -17, -20, -35, -9, -26, 0, -39, 9, -26, 20, -35, 17, -17);
          disk(0, -24, 3, red);
          break;
        case "straw":
        case "veil":
        case "hat":
          box(-15, -34, 30, 16, ink, 6);
          box(-13, -32, 26, 14, gold, 5);
          box(-20, -24, 40, 6, ink, 3);
          box(-22, -22, 44, 5, gold, 2);
          if (o.role === "veil") {
            box(-18, -17, 36, 23, "#f6ffee70", 3);
            for (let x = -16; x <= 16; x += 5) box(x, -17, 1, 22, "#253a43aa");
          }
          break;
        case "wizard":
          path(ink, -17, -19, -5, -38, 12, -39, 6, -34, 17, -19);
          path(cloth, -13, -20, -4, -35, 6, -37, 3, -34, 13, -20);
          box(-22, -22, 44, 5, ink, 2);
          path(cream, -12, -4, 0, 15, 12, -4, 0, 0);
          disk(-2, -27, 3, gold);
          break;
        case "helmet":
        case "visor":
          box(-20, -34, 40, 38, ink, 13);
          box(-17, -31, 34, 32, cloth, 11);
          box(-15, -24, 30, 19, ink, 7);
          if (o.role === "visor") {
            for (const x of [-8, 0, 8]) box(x - 1, -23, 3, 17, cloth);
            box(-4, -39, 8, 10, red, 4);
          } else {
            box(-12, -21, 24, 13, "#5aa7c3", 5);
            box(-9, -19, 11, 4, cream, 2);
          }
          break;
        case "hood":
          box(-20, -33, 40, 37, ink, 15);
          box(-14, -17, 28, 11, skin, 6);
          for (const x of [-6, 6]) disk(x, -11, 2.5, ink);
          break;
        case "suit":
          path(cream, -9, 4, 9, 4, 0, 15);
          box(-2, 4, 4, 10, red);
          for (const x of [-7, 7]) {
            disk(x, -10, 6, ink);
            disk(x, -10, 4, "#abedff");
          }
          box(-14, -31, 28, 13, ink, 5);
          break;
        case "cap":
          box(-17, -32, 34, 14, ink, 6);
          box(-14, -30, 28, 12, cloth, 5);
          box(-16, -21, 37, 5, ink, 2);
          disk(0, -25, 3, gold);
          break;
      }
      c.restore();
      return;
    }
    if (o.electrical) {
      const lit = o.energized ? "#ffe347" : "#788893";
      c.scale(w / 60, h / 60);
      switch (o.electrical) {
        case "battery":
          box(-30, -24, 60, 54, ink, 5);
          box(-27, -13, 54, 39, color, 3);
          for (const x of [-16, 16]) {
            box(x - 6, -30, 12, 9, ink, 2);
            box(x - 6, 4, 12, 4, ink);
          }
          box(14, 0, 4, 12, ink);
          box(-24, -21, 48, 5, lit, 1);
          break;
        case "generator":
          box(-30, -30, 60, 60, ink, 6);
          box(-26, -26, 52, 52, color, 5);
          disk(0, -5, 18, ink);
          disk(0, -5, 15, cream);
          for (const x of [-5, 5]) box(x - 2, -12, 4, 10, ink, 2);
          box(-16, 16, 32, 6, lit, 3);
          break;
        case "switch":
          box(-30, 5, 60, 25, ink, 5);
          box(-26, 10, 52, 15, color, 4);
          c.rotate(o.conductive ? 0.65 : -0.65);
          box(-3, -24, 6, 35, ink);
          disk(0, -22, 9, ink);
          disk(0, -22, 6, o.courseControl && o.conductive ? "#8affcc" : lit);
          break;
        case "gear":
          for (let i = 0; i < 10; i++) {
            c.rotate(Math.PI / 5);
            box(-5, -30, 10, 13, ink, 2);
          }
          disk(0, 0, 24, ink);
          disk(0, 0, 21, color);
          disk(0, 0, 10, ink);
          disk(0, 0, 6, lit);
          break;
        case "signal":
          box(-30, -30, 60, 60, ink, 6);
          box(-24, -28, 48, 56, color, 5);
          for (const i of [-1, 0, 1]) {
            box(-16, i * 18 - 8, 32, 16, ink, 8);
            if ((i === 1 && o.glow) || (i === -1 && !o.glow))
              box(-12, i * 18 - 6, 24, 12, i === 1 ? "#6efe64" : red, 6);
          }
          break;
        case "panel":
          box(-30, -30, 60, 60, ink);
          for (let i = -2; i <= 2; i++)
            for (let j = -1; j <= 1; j++)
              box(i * 11 - 5, j * 19 - 8, 10, 16, o.energized ? "#5ea9da" : color);
          break;
        case "windmill":
          path(ink, -14, 30, -6, -9, 6, -9, 14, 30);
          path(color, -10, 28, -4, -7, 4, -7, 10, 28);
          c.translate(0, -9);
          c.scale(1, 0.69);
          if (o.powerSource) c.rotate(time / 790);
          for (let i = 0; i < 4; i++) {
            c.rotate(Math.PI / 2);
            path(ink, -2, 0, -3, -30, 7, -27, 2, 0);
            path(color, 0, -7, -1, -27, 5, -25);
          }
          disk(0, 0, 6, ink);
          disk(0, 0, 4, lit);
          break;
        case "cable":
          box(-30, -29, 60, 58, ink, 4);
          box(-29, -20, 58, 40, color, 3);
          box(-25, -8, 50, 16, lit);
          break;
      }
      c.restore();
      return;
    }
    if (o.canopy || o.fallSpeed) {
      c.save();
      const rig = o.canopy;
      if (!rig) c.translate(0, -h / 2 - 18);
      c.scale(rig ? w / 100 : Math.min(1, w / 70 + 0.25), rig ? h / 60 : 0.6);
      if (rig === "wing") {
        if (o.speed < 0) c.scale(-1, 1);
        path(ink, -50, -30, 50, 0, -48, 30, -25, 0);
        path(color, -43, -25, 39, 0, -42, 25, -21, 0);
        path(cream, -41, -24, 39, 0, -21, 0);
        path(ink, -21, 0, 39, 0, -24, 6);
      } else {
        const bottom = rig === "jumper" ? 7 : 29;
        if (rig === "umbrella") {
          box(-2, -15, 4, 41, ink);
          box(-2, 24, 13, 6, ink, 3);
          box(7, 20, 4, 8, ink, 2);
        } else {
          for (const x of [-48, -20, 20, 48])
            path(ink, x - 1, -7, x + 1, -7, 2, bottom, -2, bottom);
          if (rig === "jumper") {
            disk(0, 7, 8, ink);
            box(-6, 6, 12, 4, cream, 2);
            box(-7, 14, 14, 12, color, 3);
            for (const x of [-6, 6]) box(x - 3, 23, 6, 7, ink, 2);
          }
        }
        path(ink, -50, -3, -45, -15, -29, -26, -10, -30, 10, -30, 29, -26, 45, -15, 50, -3);
        path(
          rig ? color : red,
          -46,
          -6,
          -42,
          -13,
          -27,
          -23,
          -9,
          -27,
          9,
          -27,
          27,
          -23,
          42,
          -13,
          46,
          -6,
        );
        for (const side of [-1, 1])
          path(cream, side * 8, -27, side * 22, -23, side * 32, -6, side * 15, -6);
      }
      c.restore();
      if (rig) {
        c.restore();
        return;
      }
    }
    if (o.vessel) {
      c.scale(w / 68, h / 53);
      const pot = o.vessel === "kettle";
      if (o.vessel === "bottle") {
        box(-13, -25, 26, 18, ink, 4);
        box(-10, -23, 20, 12, color, 2);
        box(-22, -16, 44, 42, ink, 10);
        box(-18, -13, 36, 36, color, 8);
        box(-18, -4, 36, 16, cream, 2);
        path("#2486bc", 0, -3, -6, 6, 0, 11, 6, 6);
        box(-15, -10, 6, 5, cream, 2);
      } else if (o.vessel === "glass") {
        path(ink, -27, -17, 27, -17, 20, 26, -20, 26);
        path(cream, -23, -14, 23, -14, 17, 23, -17, 23);
        path(color, -21, -9, 21, -9, 16, 21, -16, 21);
        path(ink, 1, 0, 10, -26, 26, -26, 26, -22, 14, -22, 6, 0);
        disk(-11, -5, 5, cream);
        disk(-8, 9, 3, cream);
      } else if (pot) {
        box(-20, -26, 39, 26, ink, 11);
        box(-16, -22, 31, 19, cream, 9);
        path(ink, -16, 20, -34, -10, -34, -15, -24, -15, -13, -2);
        path(color, -16, 14, -30, -11, -26, -11, -10, 3);
        box(-23, -12, 54, 38, ink, 15);
        box(-20, -9, 48, 32, color, 12);
        box(-16, -15, 36, 5, ink, 2);
        disk(2, -17, 4, ink);
        if (o.noise || o.caffeinated)
          for (let i = 0; i < 3; i++) {
            const phase = (time / 800 + i / 3) % 1;
            disk(-29 + Math.sin(phase * 6) * 4, -18 - phase * 20, 2 + 3 * phase, "#ffffffe0");
          }
      } else {
        box(7, -14, 27, 31, ink, 12);
        box(14, -9, 15, 21, cream, 8);
        box(-33, -24, 51, 49, ink, 10);
        box(-29, -20, 43, 41, color, 8);
        box(-26, -18, 37, 8, "#593621", 4);
        box(-25, -7, 4, 20, cream, 2);
      }
      if (o.servingTemperature === "cold") {
        for (const x of [-14, 5]) {
          box(x, -9, 10, 10, "#a2eaff", 2);
          box(x + 1, -8, 6, 3, cream, 1);
        }
      }
      // A small ingredient emblem distinguishes similarly colored drinks.
      if (
        !pot &&
        /juice|smoothie|tea|nectar|lemon|lime|shake|soda|milk|coconut|infusion/.test(o.word)
      ) {
        c.save();
        c.translate(o.vessel === "mug" ? -6 : 0, 6);
        disk(0, 0, 10, cream);
        if (/milk|coconut/.test(o.word)) {
          disk(0, 0, 8, "#774632");
          disk(0, -1, 6, "#fffdf1");
          if (o.word.includes("strawberry")) disk(0, 0, 4, "#cc2546");
        } else if (/tea|infusion/.test(o.word)) {
          path("#327154", -7, 6, -6, -2, 7, -7, 5, 4);
          path(cream, -6, 6, 4, -4, -3, 6);
        } else if (/lemon|lime|soda/.test(o.word)) {
          disk(0, 0, 8, "#7bb143");
          disk(0, 0, 6, "#ffdd62");
          box(-1, -6, 2, 12, cream, 0);
          box(-6, -1, 12, 2, cream, 0);
        } else {
          disk(0, 2, 6, /pear/.test(o.word) ? "#76ae46" : "#db4157");
          path("#266849", 0, -3, 1, -8, 7, -7, 5, -4);
        }
        c.restore();
      }
      if (o.caffeinated) path("#ffeb76", 2, -4, -9, 7, -3, 7, -6, 17, 7, 3, 0, 3);
      c.restore();
      return;
    }
    if (
      o.art === "table" ||
      o.art === "chair" ||
      o.art === "bed" ||
      o.art === "sofa" ||
      o.art === "cushion" ||
      o.art === "shelf" ||
      o.art === "cabinet"
    ) {
      c.scale(w / 120, h / 72);
      const legs = (top: number) => {
        for (const x of [-51, 39]) {
          box(x, top, 12, 36 - top, ink, 2);
          box(x + 3, top, 6, 33 - top, color, 1);
        }
      };
      switch (o.art) {
        case "table":
        case "chair": {
          const seat = o.art === "chair";
          const y = seat ? -4 : -36;
          legs(y + 10);
          if (seat) {
            for (const x of [-52, 40, -20, 8]) box(x, -35, 12, 36, ink, 2);
            box(-57, -36, 114, 18, ink, 4);
            box(-52, -33, 104, 12, color, 3);
          }
          box(-60, y, 120, 18, ink, 4);
          box(-57, y + 3, 114, 11, color, 2);
          box(-53, y + 4, 106, 2, cream, 1);
          break;
        }
        case "shelf":
        case "cabinet": {
          box(-60, -36, 120, 72, ink, 3);
          box(-56, -34, 112, 68, color, 2);
          for (const y of [-30, -9, 12]) {
            box(-51, y, 102, 19, ink, 1);
            if (o.art === "cabinet") {
              box(-48, y + 2, 96, 15, color, 1);
              box(-11, y + 6, 22, 4, ink, 2);
              box(-8, y + 6, 16, 2, "#ffcc55", 1);
            } else {
              const spines = ["#e6654b", "#f2ce68", "#56a499", "#6798d3", cream];
              for (let i = 0; i < 9; i++) {
                const height = 11 + ((i * 5 + y + 32) % 7);
                box(-48 + i * 11, y + 18 - height, 9, height, spines[(i + y + 30) % 5], 1);
                box(-46 + i * 11, y + 15, 5, 1, ink);
              }
            }
          }
          break;
        }
        case "bed": {
          legs(17);
          box(-60, -36, 10, 68, ink, 3);
          box(-56, -29, 115, 55, ink, 6);
          box(-53, -25, 109, 42, cream, 4);
          box(-50, -36, 33, 19, ink, 7);
          box(-47, -33, 27, 13, cream, 5);
          box(-18, -35, 78, 52, ink, 5);
          box(-15, -32, 72, 46, color, 4);
          box(-10, -32, 6, 46, cream);
          break;
        }
        case "sofa":
          legs(18);
          box(-53, -36, 106, 61, ink, 10);
          box(-50, -33, 100, 51, color, 9);
          for (const x of [-40, 0]) {
            box(x, -4, 40, 24, ink, 5);
            box(x + 2, -1, 36, 17, color, 4);
            disk(x + 20, -15, 2, ink);
          }
          for (const x of [-60, 38]) {
            box(x, -13, 22, 40, ink, 6);
            box(x + 3, -10, 16, 32, color, 4);
          }
          break;
        case "cushion":
          box(-60, -36, 120, 72, ink, 18);
          box(-56, -32, 112, 64, color, 15);
          box(-51, 10, 102, 4, cream, 2);
          for (const x of [-33, 0, 33]) disk(x, -9, 3, ink);
          break;
      }
      if (o.bouncy)
        for (const x of [-24, 0, 24]) {
          path(ink, x - 9, -17, x, -30, x + 9, -17);
          path("#ffdf55", x - 5, -19, x, -26, x + 5, -19);
        }
      c.restore();
      return;
    }
    if (o.art === "apple") {
      c.scale(w / 56, h / 56);
      for (const x of [-8, 8]) disk(x, 5, 20, ink);
      for (const x of [-8, 8]) disk(x, 5, 17, color);
      disk(-13, -2, 4, cream);
      path(ink, -2, -10, -6, -25, -1, -26, 2, -10);
      path(ink, 0, -15, 6, -26, 22, -26, 14, -16);
      path("#86d338", 4, -18, 8, -24, 17, -24, 12, -19);
      c.restore();
      return;
    }
    if (o.art === "pizza") {
      c.scale(w / 56, h / 34);
      path(ink, -26, -16, 28, 0, -26, 16);
      path(color, -21, -12, 19, 0, -21, 12);
      box(-28, -17, 10, 34, ink, 4);
      box(-26, -15, 6, 30, "#d98038", 3);
      for (const y of [-5, 5]) disk(-12, y, 3.5, red);
      disk(0, 0, 3, red);
      c.restore();
      return;
    }
    if (o.kitchen) {
      if (o.cookRange) {
        c.strokeStyle = "#fc8035aa";
        c.lineWidth = 2;
        c.setLineDash([5, 7]);
        c.beginPath();
        c.arc(0, 0, o.cookRange, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }
      if (o.kitchen === "chef") {
        c.scale(w / 42, h / 76);
        box(-16, -9, 32, 30, ink, 7);
        box(-13, -7, 26, 26, "#b46f48", 6);
        for (const x of [-9, 9]) {
          disk(x, 33, 5, ink);
          disk(x * 0.6, 5, 2, ink);
        }
        box(-18, 14, 36, 18, ink, 4);
        box(-15, 17, 30, 12, color, 3);
        path(red, -11, 15, 11, 15, 0, 25);
        box(-15, -25, 30, 24, ink, 4);
        box(-12, -24, 24, 20, color, 2);
        for (const x of [-11, 11, 0]) {
          const y = x ? -23 : -28;
          disk(x, y, 10, ink);
          disk(x, y, 8, color);
        }
      } else {
        c.scale(w / 54, h / 30);
        if (o.kitchen === "puffs") {
          for (const x of [-18, -6, 6, 18]) {
            const y = Math.cos(x) * 4;
            disk(x, y, 9, ink);
            disk(x, y, 7, color);
            disk(x - 2, y - 2, 2, cream);
          }
        } else {
          const jar = o.kitchen === "jar";
          box(-27, jar ? -11 : -15, 54, jar ? 26 : 30, ink, 7);
          box(-24, jar ? -9 : -13, 48, jar ? 22 : 26, color, 5);
          switch (o.kitchen) {
            case "oven":
              box(-20, -5, 40, 16, ink, 3);
              box(-17, -3, 34, 12, o.cookRange ? "#e65a25" : "#48637a", 2);
              for (const x of [-15, -5, 5, 15]) {
                disk(x, -9, 2, cream);
                if (o.cookRange) disk(x * 0.7, 4 + Math.sin(x + time / 130), 3, "#ffe268");
              }
              break;
            case "jar":
              box(-23, -15, 46, 5, ink, 2);
              box(-20, -14, 40, 3, red, 1);
              box(-18, -6, 5, 12, cream, 2);
              box(-7, -3, 23, 9, cream, 2);
              disk(4, 1, 3, color);
              break;
            case "loaf":
              for (const x of [-16, -3, 10]) path(cream, x, -4, x + 4, -10, x + 9, -10, x + 4, -4);
              break;
            case "layers":
              box(-24, -12, 48, 8, "#ffdc8c", 4);
              box(-24, 6, 48, 6, "#ffdc8c", 3);
              for (const x of [-13, 0, 13]) disk(x, -8, 1.5, cream);
              break;
            case "cookie":
              for (const x of [-17, -8, 1, 10, 19]) disk(x, Math.sin(x * 0.31) * 6, 3, "#76372c");
              break;
          }
        }
      }
      c.restore();
      return;
    }
    if (o.instrument) {
      c.scale(w / 100, h / 66);
      switch (o.instrument) {
        case "bell":
          disk(0, 24, 9, ink);
          path(
            ink,
            -49,
            24,
            -47,
            15,
            -34,
            4,
            -29,
            -19,
            -13,
            -28,
            13,
            -28,
            29,
            -19,
            34,
            4,
            47,
            15,
            49,
            24,
          );
          path(color, -42, 19, -29, 6, -24, -16, -10, -23, 10, -23, 24, -16, 29, 6, 42, 19);
          disk(0, -27, 6, ink);
          box(-19, -13, 6, 19, cream, 3);
          break;
        case "gong":
          for (const [r, fill] of [
            [32, ink],
            [29, color],
            [22, ink],
            [19, color],
            [8, ink],
          ] as const)
            disk(0, 0, r, fill);
          break;
        case "drum":
          box(-50, -33, 100, 66, ink, 10);
          box(-45, -28, 90, 56, color, 6);
          for (let x = -42; x < 40; x += 28)
            path(
              cream,
              x,
              -17,
              x + 5,
              -17,
              x + 14,
              11,
              x + 23,
              -17,
              x + 28,
              -17,
              x + 16,
              19,
              x + 12,
              19,
            );
          box(-46, -27, 92, 9, cream, 4);
          box(-46, 19, 92, 8, cream, 4);
          break;
        case "keys":
          box(-50, -33, 100, 66, ink, 6);
          box(-46, -29, 92, 27, color, 4);
          for (let i = 0; i < 9; i++) {
            const x = -44 + i * 10;
            box(x, 1, 8, 27, cream, 1);
            if (![2, 6, 8].includes(i)) box(x + 6, 0, 6, 15, ink, 1);
          }
          break;
        case "strings":
          disk(-23, 0, 26, ink);
          disk(-8, 0, 20, ink);
          disk(-23, 0, 22, color);
          disk(-8, 0, 16, color);
          disk(-14, 0, 8, ink);
          box(0, -6, 48, 12, ink, 2);
          box(34, -11, 16, 22, ink, 3);
          for (const y of [-3, 0, 3]) box(-31, y, 72, 1, cream);
          break;
        case "horn":
        case "flute":
          box(-49, -10, 87, 20, ink, 4);
          box(-44, -6, 80, 12, color, 3);
          for (let x = -29; x <= 14; x += 11) disk(x, 0, 3, ink);
          if (o.instrument === "horn") {
            path(ink, 12, -10, 49, -32, 49, 32, 12, 10);
            path(color, 13, -5, 45, -25, 45, 25, 13, 5);
          }
          break;
        case "alarm":
          disk(-30, -21, 12, ink);
          disk(30, -21, 12, ink);
          disk(0, 3, 30, ink);
          disk(0, 3, 26, color);
          disk(0, 3, 20, cream);
          box(-2, -12, 4, 17, ink);
          box(-2, 1, 14, 4, ink);
          break;
        case "speaker":
          box(-50, -33, 100, 66, ink, 8);
          box(-45, -28, 90, 56, color, 5);
          for (const x of [-23, 23]) {
            disk(x, 4, 20, ink);
            disk(x, 4, 13, "#728494");
            disk(x, 4, 7, ink);
          }
          box(-15, -23, 30, 4, cream, 2);
          break;
      }
      c.restore();
      return;
    }
    if (o.art === "robot" || o.art === "ghost") {
      c.scale((o.speed < 0 ? -w : w) / 60, h / 80);
      if (o.art === "robot") {
        for (const x of [-16, 5]) box(x, 14, 12, 26, ink, 4);
        box(-22, -6, 44, 36, ink, 6);
        box(-18, -2, 36, 27, color, 5);
        for (const x of [-30, 21]) box(x, -2, 9, 22, ink, 4);
        disk(0, 11, 7, ink);
        disk(0, 11, 4, o.sleeping ? red : "#84f492");
        box(-2, -38, 4, 12, ink);
        disk(0, -36, 4, red);
        box(-28, -30, 56, 29, ink, 7);
        box(-24, -26, 48, 21, color, 5);
      } else {
        box(-30, -40, 60, 74, ink, 25);
        box(-26, -36, 52, 65, color, 22);
        for (const x of [-19, 0, 19]) {
          disk(x, 28, 11, ink);
          disk(x, 27, 8, color);
          box(x - 8, 1, 16, 25, color);
        }
        disk(3, 3, 6, ink);
      }
      for (const x of [-9, 13]) {
        if (o.sleeping) box(x - 5, -16, 10, 3, ink, 1);
        else {
          disk(x, -15, 7, cream);
          disk(x + 1, -15, 4, ink);
        }
      }
      c.restore();
      return;
    }
    if (o.saddleHeight) {
      const vx = "body" in o ? (o as Prop).body.linvel().x : o.speed;
      c.scale((riderFacing ?? (Math.abs(vx) > 1 ? vx : o.speed)) < 0 ? -w / 100 : w / 100, h / 100);
      const back = 50 - 100 * o.saddleHeight;
      const camel = o.art === "camel" || o.art === "dromedary";
      const gait = Math.sin(time / 96) * Math.min(4, Math.abs(vx) / 36);
      // Far legs move out of phase with the near pair.
      for (const [i, x] of [-32, 10, -20, 20].entries()) {
        const toe = x + (i === 0 || i === 3 ? gait : -gait);
        path(ink, x - 5, 8, x + 5, 8, toe + 3, 47, toe - 4, 47);
        path(color, x - 2, 9, x + 2, 9, toe + 1, 43, toe - 1, 43);
        if (o.art === "okapi") for (const y of [24, 31, 38]) box(toe - 4, y, 8, 3, cream);
        box(toe - 5, 44, 12, 6, ink, 2);
      }
      path(ink, -32, 0, -44, 19, -49, 22, -47, 12, -39, -4);
      if (camel) {
        for (const x of o.art === "camel" ? [-22, 5] : [-8]) {
          disk(x, back + 10, 15, ink);
          disk(x, back + 10, 12, color);
        }
      }
      const rump = camel ? -10 : back;
      box(-41, rump, 70, 19 - rump, ink, 13);
      box(-38, rump + 3, 64, 13 - rump, color, 10);
      path(ink, 6, 4, 22, -40, 37, -36, 30, 4, 21, 13);
      path(color, 10, 3, 24, -36, 34, -34, 27, 3, 20, 10);
      if (o.art === "giraffe")
        for (const x of [24, 33]) {
          box(x - 2, -48, 4, 12, ink);
          disk(x, -47, 3, ink);
        }
      path(ink, 24, -32, 13, -46, 29, -41);
      box(19, -43, 23, 21, ink, 8);
      box(22, -40, 17, 15, color, 6);
      box(31, -35, 19, 14, ink, 6);
      box(34, -32, 13, 8, cream, 4);
      disk(44, -29, 1.6, ink);
      if (o.sleeping) box(24, -35, 8, 2, ink);
      else {
        disk(28, -35, 4.5, cream);
        disk(29, -35, 2.7, ink);
      }
      if (!o.unrideable) {
        box(-14, back - 2, 28, 14, ink, 4);
        box(-11, back + 1, 22, 8, red, 2);
        box(-8, back + 4, 16, 2, cream);
      }
      c.restore();
      return;
    }
    if (o.animal || o.art === "pegasus") {
      const kind = o.animal ?? "horse";
      c.scale(((riderFacing ?? o.speed) < 0 ? -w : w) / 100, h / 68);
      if (kind === "chameleon") {
        const step = Math.sin(time / 103) * 3;
        for (const x of [-14, 12]) {
          box(x - 4, 8, 8, 23, ink, 4);
          box(x - 5 + (x < 0 ? -step : step), 25, 16, 7, ink, 3);
        }
        disk(-31, 9, 19, ink);
        disk(-31, 9, 15, color);
        c.beginPath();
        c.arc(-31, 9, 9, 0, Math.PI * 1.8);
        c.lineWidth = 4;
        c.strokeStyle = ink;
        c.stroke();
        disk(-31, 9, 3, ink);
        path(ink, -28, 13, -22, -12, -11, -22, 8, -26, 30, -14, 33, 14, 10, 20, -16, 18);
        path(color, -24, 11, -18, -10, -8, -19, 8, -22, 26, -11, 28, 11, 10, 16, -16, 14);
        for (const x of [-13, -2, 9]) path("#ffffff75", x, -11, x + 6, -14, x + 3, 9);
        path(ink, 11, -14, 16, -34, 45, -14, 50, 6, 36, 15, 14, 12);
        path(color, 15, -11, 19, -28, 41, -11, 46, 4, 35, 11, 18, 8);
        disk(30, -12, 14, ink);
        disk(30, -12, 11, cream);
        disk(31 + Math.sin(time / 600) * 4, -12 + Math.cos(time / 850) * 3, 6, ink);
        box(30, 5, 15, 3, ink, 2);
        c.restore();
        return;
      }
      if (
        kind === "serpent" ||
        kind === "lizard" ||
        kind === "spider" ||
        kind === "beetle" ||
        kind === "shell"
      ) {
        if (kind === "spider" || kind === "beetle") {
          for (const side of [-1, 1])
            for (let i = 0; i < 4; i++) {
              const x = side * (11 + i * 6);
              path(ink, x, 0, x * 1.5, -25 + i * 11, x * 1.58, 32, x * 1.36, -15 + i * 11);
            }
          disk(-5, 0, 28, ink);
          disk(-5, 0, 24, color);
          if (kind === "beetle") box(-7, -22, 4, 44, ink);
        } else if (kind === "shell") {
          box(-48, -30, 76, 55, ink, 25);
          box(-44, -26, 68, 46, color, 22);
          disk(-10, -5, 16, ink);
          disk(-10, -5, 12, color);
          disk(-10, -5, 7, ink);
          box(-44, 16, 84, 13, ink, 6);
        } else {
          if (kind === "lizard") for (const x of [-29, 6]) box(x, -21, 13, 54, ink, 5);
          path(ink, -50, -14, -21, -7, 26, -19, 31, 20, -29, 26);
          path(color, -44, -7, -21, -2, 24, -14, 25, 15, -26, 21);
        }
        disk(28, 0, 22, ink);
        disk(28, 0, 18, color);
        if (o.sleeping) box(26, -5, 12, 3, ink);
        else {
          disk(32, -6, 8, cream);
          disk(34, -6, 4, ink);
        }
        c.restore();
        return;
      }
      const long = kind === "rabbit";
      const round = kind === "bear" || kind === "mouse" || kind === "ape";
      const snout = kind === "horse" || kind === "hound" || kind === "pig" || kind === "cow";
      if (kind === "cat" || kind === "mouse") {
        c.strokeStyle = ink;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-32, 8);
        c.quadraticCurveTo(-54, 4, -46, -19);
        c.stroke();
      } else disk(-42, 0, 8, ink);
      for (const x of [-35, -21, 10, 24]) box(x, 12, 11, 22, ink, 4);
      box(-42, -15, 78, 40, ink, 16);
      box(-38, -11, 70, 32, color, 13);
      if (kind === "horse" && o.flying) {
        path(ink, 0, 7, -20, 7, -39, -5, -30, -6, -45, -17, -34, -17, -48, -33, -13, -25, 0, -10);
        path(
          cream,
          -4,
          3,
          -19,
          3,
          -28,
          -3,
          -17,
          -3,
          -34,
          -14,
          -21,
          -12,
          -39,
          -27,
          -15,
          -21,
          -4,
          -8,
        );
      }
      if (kind === "cow") disk(-16, 1, 10, ink);
      if (kind === "ape") for (const x of [-44, 27]) box(x, -9, 16, 42, ink, 7);
      if (kind === "elephant") {
        disk(7, -10, 20, ink);
        disk(7, -10, 16, color);
        box(33, -4, 16, 37, ink, 8);
        box(36, -2, 10, 32, color, 5);
        path(cream, 21, 8, 33, 9, 48, 19, 23, 14);
      }
      for (const x of [12, 34]) {
        if (kind === "elephant") continue;
        if (round) disk(x, -20, kind === "mouse" ? 13 : 9, ink);
        else if (long) box(x - 5, -34, 12, 28, ink, 6);
        else if (kind === "hound") box(x - 9, -23, 15, 31, ink, 7);
        else path(ink, x - 9, -12, x - 6, -33, x + 9, -14);
      }
      const top = long ? -14 : -23;
      box(4, top, 40, 20 - top, ink, 13);
      box(8, top + 4, 32, 12 - top, color, 10);
      if (snout) {
        box(26, 0, 24, 17, ink, 7);
        box(29, 3, 18, 11, kind === "pig" ? "#e87387" : cream, 5);
      }
      disk(snout ? 46 : 39, 5, 4, ink);
      if (o.sleeping) box(21, -5, 11, 3, ink, 1);
      else {
        disk(27, -5, 6, cream);
        disk(29, -5, 4, ink);
      }
      c.restore();
      return;
    }
    if (o.cold && o.noun === "crate") {
      box(-w / 2, -h / 2, w, h, ink, 8);
      box(3 - w / 2, 3 - h / 2, w - 6, h - 6, color, 6);
      path(cream, 5 - w / 2, -h / 4, -w / 4, 5 - h / 2, 2, 5 - h / 2, 5 - w / 2, 3);
      box(-w / 2 + 6, h / 2 - 9, w - 12, 4, "#56bcd7", 2);
      c.restore();
      return;
    }
    if (
      o.art &&
      ["tree", "fruit", "pine", "flower", "leaf", "cactus", "mushroom"].includes(o.art)
    ) {
      c.scale(w / 100, h / 100);
      const wood = o.art === "tree" || o.art === "fruit" || o.art === "pine";
      const stem = wood ? "#985531" : o.art === "mushroom" ? cream : "#409d53";
      box(-12, -12, 24, 62, ink, 5);
      box(-9, -10, 18, 57, stem, 4);
      if (o.art === "pine") {
        for (const y of [-50, -22]) {
          path(ink, 0, y, -50, y + 52, 50, y + 52);
          path(color, 0, y + 6, -42, y + 49, 42, y + 49);
        }
      } else if (o.art === "mushroom") {
        box(-50, -50, 100, 56, ink, 28);
        box(-46, -46, 92, 48, color, 24);
        for (const x of [-28, 0, 28]) disk(x, x ? -17 : -32, 8, cream);
      } else if (o.art === "flower") {
        path(ink, -6, 39, -39, 16, -16, 18, -6, 28);
        path("#50a949", 6, 42, 39, 19, 16, 21, 6, 31);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const x = Math.cos(a) * 34,
            y = Math.sin(a) * 22 - 14;
          disk(x, y, 14, ink);
          disk(x, y, 11, color);
        }
        disk(0, -14, 21, ink);
        disk(0, -14, 17, "#ffbb27");
      } else if (o.art === "cactus") {
        for (const [x, y] of [
          [-40, -16],
          [0, -50],
          [40, -24],
        ]) {
          box(x - 10, y, 20, 30 - y, ink, 10);
          box(x - 7, y + 3, 14, 24 - y, color, 7);
        }
        box(-42, 15, 84, 16, ink, 7);
        box(-39, 18, 78, 10, color, 5);
      } else {
        for (const [x, y, r] of [
          [-26, -6, 24],
          [26, -6, 24],
          [0, -19, 31],
          [0, 1, 22],
        ]) {
          disk(x, y, r, ink);
          disk(x, y, r - 3, color);
        }
        if (o.art === "fruit") for (const x of [-27, 1, 29]) disk(x, x === 1 ? -24 : -8, 7, red);
      }
      c.restore();
      return;
    }
    if (o.tool) {
      c.scale(w / 100, h / 60);
      const steel = o.metal ? "#b5cfde" : color;
      if (o.tool === "shears") {
        for (const side of [-1, 1]) {
          disk(-32, side * 14, 16, ink);
          disk(-32, side * 14, 11, color);
          disk(-32, side * 14, 6, cream);
          path(ink, -23, side * 19, -27, side * 5, 49, -side * 23, 38, -side * 10);
          path(steel, -19, side * 13, -21, side * 7, 41, -side * 18, 34, -side * 11);
        }
        disk(0, 0, 6, ink);
        disk(0, 0, 3, cream);
      } else if (o.tool === "saw" || o.tool === "blade") {
        path(ink, -25, -21, 50, -13, 44, 13, -25, 21);
        path(steel, -24, -17, 45, -10, 41, 9, -24, 17);
        if (o.tool === "saw")
          for (let x = -21; x < 40; x += 8) path(ink, x, 13, x + 7, 12, x + 5, 26);
        box(-50, -29, 30, 58, ink, 6);
        box(-46, -24, 22, 48, color, 5);
        if (o.tool === "saw") box(-41, -15, 12, 30, ink, 3);
      } else if (o.tool === "drill") {
        box(-31, -8, 27, 38, ink, 5);
        box(-26, -6, 17, 31, color, 3);
        box(-49, -29, 61, 34, ink, 8);
        box(-45, -25, 53, 25, color, 5);
        box(9, -23, 15, 22, ink, 3);
        path(ink, 24, -19, 50, -11, 24, -5);
        for (let x = 27; x < 43; x += 5) box(x, -15, 2, 7, steel);
      } else {
        box(-11, -27, 22, 57, ink, 4);
        box(-6, -23, 12, 50, color, 3);
        if (o.tool === "pick") {
          path(ink, -50, -5, -34, -22, 0, -30, 34, -22, 50, -5, 0, -16);
          path(steel, -38, -13, -25, -21, 0, -26, 25, -21, 38, -13, 0, -20);
        } else if (o.tool === "shovel") {
          path(ink, -44, -4, -45, -20, 0, -30, 45, -20, 44, -4);
          path(steel, -37, -7, -37, -18, 0, -26, 37, -18, 37, -7);
        } else if (o.tool === "axe") {
          path(ink, -27, -26, 13, -24, 41, -30, 48, -12, 36, 4, 6, -9, -27, -9);
          path(steel, -22, -22, 15, -20, 37, -25, 42, -12, 34, -1, 6, -13, -22, -13);
        } else {
          box(-49, -29, 98, 22, ink, 4);
          box(-44, -26, 88, 16, steel, 3);
        }
      }
      c.restore();
      return;
    }
    if (o.art === "firefighter") {
      c.scale((o.speed < 0 ? -w : w) / 46, h / 76);
      for (const x of [-15, 4]) box(x, 18, 12, 20, ink, 3);
      box(-23, -6, 11, 29, ink, 4);
      box(-17, -11, 34, 38, ink, 5);
      box(-14, -8, 28, 31, color, 4);
      box(-14, 11, 28, 5, "#ffe779");
      box(-13, -31, 31, 27, ink, 8);
      box(-7, -25, 22, 15, "#9be3ed", 5);
      disk(8, -18, 3, ink);
      box(-16, -38, 34, 15, color, 6);
      box(-20, -29, 42, 6, ink, 2);
      box(-3, -35, 8, 8, "#ffe779", 2);
      box(5, -3, 18, 10, ink, 3);
      box(17, -2, 6, 8, cream, 2);
      c.restore();
      return;
    }
    if (o.art === "extinguisher") {
      c.scale(w / 32, h / 56);
      box(-14, -16, 28, 44, ink, 7);
      box(-11, -13, 22, 38, color, 5);
      box(-11, -4, 22, 15, cream);
      box(-4, -24, 8, 10, ink);
      box(-13, -28, 27, 6, ink, 2);
      disk(0, 3, 5, "#269bc4");
      c.restore();
      return;
    }
    if (o.art === "lamp") {
      c.scale(w / 42, h / 58);
      box(-13, -29, 26, 23, ink, 11);
      box(-9, -25, 18, 16, "#657779", 9);
      box(-18, -19, 36, 42, ink, 6);
      box(-14, -15, 28, 34, o.glow ? color : "#698793", 4);
      if (o.glow) box(-9, -10, 6, 18, cream, 3);
      box(-21, -21, 42, 6, ink, 2);
      box(-21, 21, 42, 8, ink, 3);
      c.restore();
      return;
    }
    if (o.art === "fan" || o.art === "gust") {
      c.scale(w / 64, h / 64);
      box(-32, -32, 64, 64, ink, 12);
      box(-28, -28, 56, 56, color, 9);
      if (o.art === "fan") {
        disk(0, 0, 25, ink);
        c.rotate(time * 0.009 * o.airflow);
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2);
          box(1, -22, 10, 21, cream, 5);
        }
        disk(0, 0, 6, color);
      } else {
        c.rotate(outlet(o).angle);
        for (const y of [-14, 0, 14])
          path(ink, -20, y - 3, 8, y - 3, 8, y - 8, 21, y, 8, y + 8, 8, y + 3, -20, y + 3);
      }
      c.restore();
      return;
    }
    if (o.art === "bucket") {
      c.scale(w / 44, h / 42);
      path(ink, -21, -16, 21, -16, 16, 21, -16, 21);
      path(color, -17, -12, 17, -12, 13, 18, -13, 18);
      box(-22, -21, 44, 9, ink, 4);
      box(-19, -18, 38, 3, cream, 1);
      if (o.material === "wood") {
        for (const x of [-6, 5]) box(x, -12, 2, 30, ink);
        box(-15, 10, 30, 3, ink);
      } else box(-12, -10, 4, 22, cream, 2);
      c.beginPath();
      c.arc(0, -9, 16, 0, Math.PI);
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.stroke();
      box(-7, 4, 14, 6, ink, 3);
      c.restore();
      return;
    }
    if (o.art === "magnet") {
      c.scale(w / 54, h / 46);
      box(-27, -23, 54, 46, ink, 6);
      box(-24, -20, 48, 40, color, 4);
      box(-10, -23, 20, 29, ink, 2);
      for (const x of [-24, 10]) box(x, -20, 14, 11, cream);
      c.restore();
      return;
    }
    if (o.art === "tractor" || o.art === "cart" || o.art === "bike") {
      c.scale(((riderFacing ?? o.speed) < 0 ? -w : w) / 120, h / 70);
      if (o.art === "bike") {
        path(ink, -44, 15, -20, -23, 29, -21, 42, 15, 33, 16, 22, -12, -14, -13, -34, 18);
        path(color, -36, 8, -17, -15, 25, -14, 3, 11);
        box(-3, -11, 6, 23, ink, 2);
        box(-29, -29, 19, 7, ink, 3);
        box(18, -35, 7, 22, ink, 3);
        box(12, -35, 22, 6, ink, 2);
      } else if (o.art === "cart") {
        path(ink, -60, -33, -34, -33, -32, -23, 59, -23, 45, 16, -36, 16, -43, -26, -60, -26);
        path(color, -30, -17, 50, -17, 41, 9, -26, 9);
        for (let x = -18; x < 39; x += 13) box(x, -17, 4, 25, ink);
      } else {
        box(-53, -35, 54, 45, ink, 5);
        box(-48, -30, 44, 28, "#cef4fb", 2);
        box(-60, -10, 118, 31, ink, 6);
        box(-55, -5, 108, 21, color, 4);
        box(27, -29, 8, 23, ink, 2);
        box(42, -4, 9, 7, cream, 2);
      }
      c.restore();
      return;
    }
    if (o.art === "jetBoots") {
      c.scale(w / 64, h / 58);
      for (const x of [-31, 1]) {
        box(x, -27, 22, 52, ink, 5);
        box(x, 4, 30, 22, ink, 6);
        box(x + 3, -24, 16, 44, color, 3);
        box(x + 3, 7, 24, 13, color, 4);
        box(x + 2, -22, 18, 6, cream, 2);
        for (const y of [-10, -3]) box(x + 10, y, 9, 3, cream, 1);
        box(x + 3, 22, 15, 7, ink, 2);
        box(x + 6, 24, 9, 4, "#ffba38", 1);
      }
      c.restore();
      return;
    }
    if (o.art === "jetpack" && rigs.includes(o.word)) {
      c.scale(w / 32, h / 32);
      for (const [size, tone] of [
        [30, ink],
        [26, "#efa93e"],
        [20, ink],
        [16, cream],
        [12, ink],
      ] as const)
        box(-size / 2, -size / 2, size, size, tone, size / 2);
      box(6, -13, 6, 22, ink, 2);
      box(8, -14, 3, 19, cream, 1);
      box(3, -14, 12, 4, cream, 1);
      c.restore();
      return;
    }
    if (o.art === "jetpack") {
      c.scale(w / 64, h / 58);
      box(-24, -19, 48, 38, ink, 6);
      box(-12, -15, 24, 30, "#64768c", 3);
      for (const x of [-21, 21]) {
        box(x - 10, -29, 20, 52, ink, 10);
        box(x - 7, -26, 14, 46, color, 7);
        box(x - 7, -14, 14, 6, cream);
        box(x - 9, 17, 18, 12, ink, 2);
        box(x - 6, 20, 12, 6, "#a7dcdf", 1);
      }
      path("#ffe563", 0, -11, 8, -11, 2, -2, 8, -2, -4, 12, -1, 2, -7, 2);
      c.restore();
      return;
    }
    if (o.art === "car") {
      c.scale(((riderFacing ?? o.speed) < 0 ? -w : w) / 150, h / 60);
      path(ink, -68, -6, -44, -30, 22, -30, 45, -9, 75, -5, 75, 19, -75, 19, -75, -5);
      path(color, -66, -3, -43, -27, 20, -27, 43, -6, 72, -2, 72, 16, -72, 16, -72, -2);
      path("#c1f2ff", -56, -6, -40, -24, -14, -24, -14, -6);
      path("#c1f2ff", -9, -6, -9, -24, 18, -24, 36, -6);
      box(-70, 0, 10, 6, "#b62633", 2);
      box(60, 0, 11, 6, "#fff3a6", 2);
      box(-22, 8, 44, 4, cream, 2);
      c.restore();
      return;
    }
    if (o.art === "vehicle") {
      c.scale(((riderFacing ?? o.speed) < 0 ? -w : w) / 190, h / 70);
      box(-95, -35, 190, 58, ink, 12);
      box(-92, -32, 184, 52, color, 9);
      for (let i = -80; i < 76; i += 44) box(i, -26, 36, 21, "#c1f2ff", 4);
      if (o.respondsToFire) {
        box(-53, -34, 106, 11, ink, 2);
        for (let x = -49; x < 50; x += 13) box(x, -31, 9, 5, cream);
        box(-76, 3, 152, 8, cream);
      }
      c.restore();
      return;
    }
    if (o.art === "airship") {
      c.scale(w / 122, h / 32);
      path(ink, -61, -16, -48, -16, -30, 0, -47, 10, -61, 10, -55, -3);
      path(red, -56, -13, -49, -13, -38, 0, -49, 7, -56, 7, -51, -3);
      box(-13, 4, 40, 12, ink, 5);
      for (const x of [-9, 2, 13]) box(x, 9, 8, 4, "#84ecff", 1);
      box(-50, -16, 111, 25, ink, 13);
      box(-47, -13, 105, 19, color, 10);
      box(-39, -10, 73, 4, cream, 2);
      box(-46, 0, 102, 3, red, 2);
      c.restore();
      return;
    }
    if (o.art === "saucer") {
      c.scale(w / 122, h / 32);
      box(-27, -16, 54, 27, ink, 14);
      box(-23, -13, 46, 21, "#72d5df", 11);
      box(-15, -10, 14, 4, cream, 2);
      path(ink, -61, 4, -31, -4, 31, -4, 61, 4, 58, 10, 25, 16, -25, 16, -58, 10);
      path(color, -54, 6, -30, -1, 30, -1, 54, 6, 23, 12, -23, 12);
      for (const x of [-36, -18, 0, 18, 36]) disk(x, 6, 3, "#fff584");
      c.restore();
      return;
    }
    if (o.art === "helicopter") {
      c.scale(((riderFacing ?? o.speed) < 0 ? -w : w) / 122, h / 56);
      // Leave a gap above the cockpit for the seated pilot.
      box(3, -25, 6, 14, ink, 1);
      const blade = 33 * Math.abs(Math.cos(time / 73)) + 22;
      box(6 - blade, -28, blade * 2, 4, ink, 2);
      box(7 - blade, -27, blade * 2 - 2, 1, cream, 1);
      path(ink, -57, -15, -47, -15, -39, -6, 6, -3, 6, 10, -53, 0);
      path(color, -53, -12, -49, -12, -41, -4, 5, 0, 5, 6, -51, -2);
      disk(-52, -6, 9, ink);
      c.save();
      c.translate(-52, -6);
      c.rotate(time / 66);
      box(-8, -1, 16, 2, cream, 1);
      box(-1, -8, 2, 16, cream, 1);
      c.restore();
      for (const x of [-5, 28]) box(x, 15, 4, 12, ink, 1);
      box(-14, 24, 61, 4, ink, 2);
      box(-24, -16, 84, 36, ink, 17);
      box(-21, -13, 78, 30, color, 14);
      box(10, -12, 43, 24, ink, 10);
      box(13, -10, 37, 19, "#77d9ee", 8);
      box(18, -8, 14, 3, cream, 1);
      box(-14, -7, 17, 13, ink, 3);
      box(-11, -4, 11, 7, "#7298ad", 1);
      c.restore();
      return;
    }
    if (o.art === "shuttle") {
      c.scale(((riderFacing ?? o.speed) < 0 ? -w : w) / 132, h / 48);
      // Swept tail, heat shield and a forward canopy centered over the pilot.
      path(ink, -60, 3, -65, -24, -48, -24, -25, -5, -12, 2, -32, 24, -57, 24);
      path("#ed6747", -56, 0, -60, -20, -50, -20, -29, -2, -18, 2, -34, 20, -54, 20);
      box(11, -23, 41, 31, ink, 14);
      box(15, -19, 33, 22, "#7dccec", 11);
      box(20, -16, 10, 3, cream, 2);
      path(ink, -64, -12, 3, -12, 15, -4, 49, -4, 66, 7, 57, 17, -58, 17);
      path(color, -60, -8, 2, -8, 14, 0, 48, 0, 60, 7, 54, 12, -55, 12);
      for (const x of [-32, -18, -4]) {
        disk(x, 0, 6, ink);
        disk(x, 0, 3, "#90e9ff");
      }
      path(ink, 23, 5, -2, 24, -26, 24, -11, 5);
      path("#ed6747", 13, 8, -3, 20, -19, 20, -9, 8);
      c.restore();
      return;
    }
    if (o.art === "plane") {
      c.scale(((riderFacing ?? o.speed) < 0 ? -w : w) / 122, h / 32);
      path(ink, -61, -16, -45, -16, -30, -4, 47, -4, 61, 11, 51, 16, -53, 16);
      path(color, -57, -13, -46, -13, -31, 0, 45, 0, 55, 10, 49, 13, -51, 13);
      path(ink, 20, 6, -9, -16, -24, -16, -6, 6);
      disk(35, 6, 4, ink);
      c.restore();
      return;
    }
    if (o.noun === "ball") {
      disk(0, 0, w / 2, ink);
      disk(0, 0, w / 2 - Math.min(3, w * 0.16), color);
      if (o.balloon) {
        c.save();
        c.scale(w / 56, h / 56);
        if (o.balloon === "basket") {
          c.strokeStyle = cream;
          c.lineWidth = 4;
          for (const side of [-1, 1]) {
            c.beginPath();
            c.moveTo(0, -25);
            c.bezierCurveTo(21 * side, -18, 19 * side, 14, 0, 25);
            c.stroke();
            path(ink, side * 13, 21, side * 8, 35, side * 6, 35, side * 10, 21);
          }
          box(-10, 32, 20, 12, ink, 3);
          box(-8, 34, 16, 7, "#d7944b", 2);
        } else {
          path(ink, 0, 24, -6, 33, 6, 33);
          c.beginPath();
          c.moveTo(0, 32);
          c.bezierCurveTo(-10, 40, 10, 46, Math.sin(time / 240) * 6, 52);
          c.strokeStyle = ink;
          c.lineWidth = 2;
          c.stroke();
        }
        disk(-11, -13, 5, cream);
        disk(-16, -5, 2, cream);
        c.restore();
      }
      if (o.ballStyle) {
        c.save();
        const radius = w / 2 - Math.min(3, w * 0.16);
        c.scale(radius, radius);
        c.beginPath();
        c.arc(0, 0, 1, 0, 2 * Math.PI);
        c.clip();
        c.lineWidth = 0.095;
        c.strokeStyle = ink;
        switch (o.ballStyle) {
          case "shell":
          case "tire": {
            const shell = o.ballStyle === "shell";
            for (let i = 0; i < 12; i++) {
              box(-0.045, -1, 0.09, shell ? 0.16 : 0.22, ink);
              c.rotate(Math.PI / 6);
            }
            disk(0, 0, shell ? 0.82 : 0.56, ink);
            disk(0, 0, shell ? 0.75 : 0.46, shell ? "#cff7ef" : "#a2b7c8");
            if (!shell) disk(0, 0, 0.2, ink);
            disk(-0.54, -0.55, 0.095, cream);
            break;
          }
          case "football":
            for (let i = 0; i < 5; i++) {
              path(ink, 0, 0, 0.39, 0, 0.12, 0.37);
              path(ink, 0.74, 0, 0.91, -0.31, 1.1, -0.23, 1.1, 0.23, 0.91, 0.31);
              box(0.34, -0.035, 0.45, 0.07, ink);
              c.rotate((2 * Math.PI) / 5);
            }
            break;
          case "hoops":
          case "tennis":
            if (o.ballStyle === "hoops") {
              box(-1, -0.05, 2, 0.1, ink);
              box(-0.05, -1, 0.1, 2, ink);
            } else {
              c.strokeStyle = cream;
              c.lineWidth = 0.16;
            }
            for (const side of [-1, 1]) {
              c.beginPath();
              c.arc(1.36 * side, 0, 0.94, 0, 2 * Math.PI);
              c.stroke();
            }
            break;
          case "panels":
            for (const panel of [cream, "#f55047", cream]) {
              c.beginPath();
              c.moveTo(0, 0);
              c.arc(0, 0, 1, 0, Math.PI / 3);
              c.fillStyle = panel;
              c.fill();
              c.rotate((2 * Math.PI) / 3);
            }
            disk(0, 0, 0.18, ink);
            break;
          case "bowling":
            for (const x of [-0.25, 0.25]) disk(x, -0.32, 0.14, ink);
            disk(0, 0.16, 0.17, ink);
            break;
          case "pool":
            disk(0, 0, 0.6, cream);
            for (const y of [-0.19, 0.19]) {
              disk(0, y, 0.23, ink);
              disk(0, y, 0.1, cream);
            }
            break;
        }
        c.restore();
      }
      disk(-w * 0.18, -w * 0.18, w * 0.085, cream);
      c.restore();
      return;
    }
    c.scale((riderFacing ?? o.speed) < 0 ? -1 : 1, 1);
    if (o.art === "pogo") {
      c.scale(w / 34, h / 74);
      box(-6, -36, 12, 73, ink, 4);
      box(-3, -33, 6, 64, "#c8e1ea", 2);
      for (const y of [-37, 6]) {
        box(-17, y, 34, 9, ink, 4);
        box(-14, y + 2, 28, 4, color, 2);
      }
      for (let y = 16; y < 31; y += 5) {
        box(-8, y, 16, 5, ink, 2);
        box(-6, y + 1, 12, 2, "#ffc759", 1);
      }
      c.restore();
      return;
    }
    if (o.art === "broom") {
      c.scale(w / 126, h / 26);
      box(-32, -5, 95, 10, ink, 5);
      box(-30, -2, 90, 4, "#bc7441", 3);
      path(ink, -63, -13, -31, -10, -17, -6, -17, 6, -31, 10, -63, 13, -55, 0);
      path(color, -58, -10, -32, -7, -21, -4, -21, 4, -32, 7, -58, 10, -51, 0);
      for (const side of [-1, 1]) path(ink, -57, side * 6, -33, side * 3, -55, side * 3);
      box(-30, -10, 8, 20, ink, 3);
      box(-28, -8, 4, 16, red, 2);
      c.restore();
      return;
    }
    if (o.art === "snowmobile") {
      c.scale(w / 124, h / 54);
      box(-59, 4, 72, 23, ink, 10);
      for (const x of [-46, -23, 0]) {
        disk(x, 15, 8, "#66748a");
        disk(x, 15, 4, ink);
      }
      path(ink, 24, 6, 32, 6, 41, 22, 52, 22, 62, 15, 58, 24, 49, 27, 18, 27, 15, 22, 33, 22);
      path(ink, -61, -10, 4, -10, 13, -27, 26, -27, 32, -15, 53, -9, 60, 8, 5, 15, -57, 6);
      path(color, -56, -6, 11, -6, 23, -15, 50, -6, 55, 5, 5, 11, -54, 3);
      path("#a1ebef", 9, -10, 16, -24, 24, -24, 27, -16);
      box(45, -4, 9, 6, cream, 2);
      box(-54, -14, 36, 10, ink, 3);
      c.restore();
      return;
    }
    if (o.art === "sled") {
      c.scale(w / 118, h / 28);
      path(
        ink,
        -56,
        9,
        42,
        9,
        53,
        4,
        53,
        -3,
        48,
        -6,
        50,
        -10,
        58,
        -6,
        59,
        5,
        52,
        12,
        42,
        14,
        -56,
        14,
      );
      box(-49, 10, 92, 2, "#abc6d2");
      for (const x of [-40, 29]) box(x, -6, 8, 16, ink, 2);
      box(-59, -14, 106, 12, ink, 3);
      box(-56, -12, 100, 7, color, 2);
      box(-53, -11, 92, 2, "#ffda92");
      c.restore();
      return;
    }
    if (o.art === "ski" || o.art === "snowboard") {
      c.scale(w / 100, h / 14);
      if (o.art === "ski") {
        path(ink, -50, -1, 31, -1, 42, -6, 39, 1, 32, 4, -50, 4);
        box(-17, -7, 29, 9, ink, 2);
      }
      path(ink, -50, -6, -40, -3, 37, -3, 50, -7, 47, 2, 36, 7, -40, 7, -49, 2);
      path(color, -47, -2, -39, 0, 38, 0, 47, -4, 44, 1, 35, 4, -40, 4);
      for (const x of [-14, 9]) box(x, -7, 7, 8, ink, 1);
      box(24, 0, 6, 4, cream);
      c.restore();
      return;
    }
    if (o.art === "skateboard") {
      c.scale(w / 120, h / 20);
      path(ink, -60, -12, -43, -10, 43, -10, 60, -12, 57, -3, 44, 1, -44, 1, -57, -3);
      path(color, -57, -10, -43, -8, 43, -8, 57, -10, 54, -5, 43, -2, -43, -2, -54, -5);
      for (const x of [-36, 36]) {
        box(x - 6, -2, 12, 5, ink, 1);
        box(x - 3, -6, 6, 4, cream, 1);
      }
      c.restore();
      return;
    }
    if (o.art === "skates" || o.art === "iceSkates") {
      c.scale(w / 48, h / 20);
      for (const x of [-12, 12]) {
        if (o.art === "iceSkates") {
          box(x - 6, 1, 12, 7, ink);
          box(x - 11, 5, 22, 5, ink, 2);
          box(x - 9, 6, 18, 2, "#cceaf1");
        }
        box(x - 11, -10, 22, 12, ink, 4);
        box(x - 9, -8, 18, 7, color, 3);
        box(x - 4, -8, 3, 6, cream);
      }
      c.restore();
      return;
    }
    if (o.art === "surfboard") {
      c.scale(w / 170, h / 18);
      path(ink, -85, -8, 52, -8, 85, -9, 75, 2, 56, 8, -64, 8, -85, 3);
      path(color, -82, -5, 52, -5, 78, -6, 72, 0, 55, 5, -63, 5, -82, 1);
      path("#fff4cd", -61, -5, -49, -5, -54, 5, -66, 4);
      path("#fff4cd", 41, -5, 53, -5, 48, 5, 36, 5);
      box(-34, -8, 68, 4, ink, 2);
      c.restore();
      return;
    }
    if (o.art === "raft") {
      c.scale(w / 152, h / 36);
      for (const y of [-18, 0]) {
        box(-76, y, 152, 18, ink, 8);
        box(-73, y + 3, 146, 12, color, 6);
        box(-54, y + 5, 108, 2, "#ffd08a", 1);
        disk(66, y + 9, 5, "#ffce88");
        disk(66, y + 9, 2, "#834824");
      }
      for (const x of [-60, 48]) {
        box(x, -18, 12, 36, ink, 4);
        for (let y = -15; y < 15; y += 6) box(x + 2, y, 8, 5, "#ffe499", 2);
      }
      c.restore();
      return;
    }
    if (o.art === "speedboat") {
      c.scale(w / 152, h / 36);
      box(-76, -11, 18, 26, ink, 4);
      path(ink, -38, 0, -23, -18, 6, -18, 26, -4, 76, -9, 52, 18, -64, 18, -71, -4);
      path("#99e8fa", -29, -4, -21, -15, 4, -15, 18, -4);
      path(color, -66, -1, 15, -1, 68, -5, 50, 15, -61, 15);
      path(cream, -62, 4, 59, 2, 54, 7, -61, 9);
      c.restore();
      return;
    }
    if (o.art === "ray") {
      c.scale(w / 100, h / 48);
      path(ink, -50, 2, -18, -7, -24, -24, 28, -17, 49, -8, 50, 8, 26, 17, -24, 24, -18, 7, -50, 9);
      path(color, -15, -4, -19, -19, 26, -13, 47, -5, 47, 6, 24, 13, -19, 19, -15, 4);
      path(cream, -11, 2, 31, -1, 43, 3, 25, 7);
      for (const y of [-7, 7]) disk(32, y, 3, ink);
      c.restore();
      return;
    }
    const shark = o.art === "shark" || o.art === "hammerhead";
    if (shark || o.art === "whale" || o.art === "orca" || o.art === "narwhal") {
      c.scale(w / 100, h / 48);
      const tusk = o.art === "narwhal";
      const end = tusk ? 27 : 50;
      path(ink, -50, -22, -31, -6, -16, -9, -17, 11, -34, 8, -49, 21, -43, 2);
      path(color, -45, -15, -30, -3, -20, -5, -20, 8, -35, 5, -44, 14, -40, 2);
      if (shark || o.art === "orca") path(ink, -12, -9, -16, -24, -7, -22, 6, -9);
      if (tusk) {
        path(ink, 19, -12, 50, -23, 22, -3);
        path(cream, 21, -10, 41, -18, 21, -6);
      }
      box(-29, -15, end + 29, 34, ink, shark ? 14 : 17);
      box(-26, -12, end + 23, 28, color, shark ? 11 : 14);
      box(-12, 7, end + 6, 9, cream, 5);
      path(ink, -4, 5, -15, 24, -4, 21, 6, 7);
      if (o.art === "orca") box(12, -10, 15, 8, cream, 4);
      if (shark) {
        for (const x of [6, 10, 14]) box(x, -5, 1.7, 9, ink, 1);
        path(ink, 22, 6, 48, 4, 40, 13, 28, 11);
        for (const x of [29, 35, 41]) path(cream, x - 2, 6, x + 1, 10, x + 3, 6);
      }
      if (o.art === "hammerhead") {
        box(36, -24, 13, 46, ink, 5);
        box(39, -21, 7, 40, color, 3);
      }
      const eye = o.art === "hammerhead" ? 42 : end - 15;
      const y = o.art === "hammerhead" ? -16 : -3;
      if (o.sleeping) box(eye - 4, y, 8, 2, ink);
      else {
        disk(eye, y, 4, ink);
        disk(eye + 1, y - 1, 1.5, cream);
      }
      c.restore();
      return;
    }
    if (o.art === "dolphin") {
      c.scale(w / 100, h / 48);
      path(
        ink,
        -12,
        -10,
        -19,
        -24,
        -8,
        -22,
        6,
        -10,
        -25,
        12,
        -36,
        9,
        -50,
        19,
        -45,
        5,
        -50,
        -10,
        -34,
        2,
      );
      path(
        color,
        -8,
        -9,
        -14,
        -20,
        -8,
        -18,
        1,
        -9,
        -24,
        9,
        -36,
        6,
        -45,
        13,
        -42,
        5,
        -45,
        -3,
        -34,
        5,
      );
      box(-29, -15, 69, 34, ink, 17);
      box(28, -1, 22, 12, ink, 6);
      box(-26, -12, 63, 28, color, 14);
      box(28, 2, 19, 6, color, 3);
      box(-14, 8, 47, 8, cream, 4);
      path(ink, 6, 5, -8, 23, 6, 20, 14, 9);
      disk(27, -2, 4, ink);
      disk(28, -3, 1.4, cream);
      c.restore();
      return;
    }
    if (o.art === "pterosaur") {
      c.scale(w / 100, h / 48);
      path(ink, -23, -1, -50, -7, -35, 5, -45, 17, -19, 10);
      box(-30, -7, 56, 24, ink, 11);
      box(-27, -4, 50, 18, color, 8);
      path(ink, 2, 1, 15, -13, -1, -24, 28, -17, 50, -3, 25, 2, 17, 11);
      path(color, 6, 1, 19, -13, 9, -19, 26, -14, 29, -5, 17, 8);
      path("#ffbf57", 28, -11, 44, -4, 26, -2);
      disk(21, -9, 5, cream);
      disk(22, -9, 3, ink);
      c.rotate(o.sleeping ? -0.45 : Math.sin(time / 118) * 0.36);
      path(ink, 4, 10, -10, -18, -46, -19, -26, -7, -28, 2, -11, 0, -9, 12);
      path(color, -1, 7, -12, -15, -36, -16, -22, -8, -24, -2, -9, -4, -7, 8);
      c.restore();
      return;
    }
    if (o.art === "dragon" || o.art === "eagle") {
      const dragon = o.art === "dragon";
      c.scale(w / 100, h / 48);
      if (dragon) {
        path(ink, -12, -8, -32, 6, -50, -13, -41, 12, -17, 18, 2, 12);
        path(color, -12, -4, -33, 10, -46, -6, -39, 10, -17, 15, 2, 10);
        for (const x of [4, 12, 20]) path(ink, x, -9, x - 5, -23, x + 8, -11);
        box(-24, -12, 59, 34, ink, 14);
        box(-22, -9, 55, 28, color, 12);
        box(-12, 9, 38, 9, "#ffdf87", 5);
        box(17, -20, 25, 31, ink, 6);
        box(19, -17, 21, 25, color, 5);
        box(32, -8, 18, 17, ink, 4);
        box(33, -5, 15, 11, color, 3);
        disk(44, -2, 1.6, ink);
        path(cream, 36, 6, 40, 6, 37, 12);
      } else {
        path(ink, -13, -4, -50, -12, -45, 14, -14, 11);
        path(cream, -18, 0, -46, -8, -42, 10, -20, 8);
        for (const x of [-7, 9]) box(x, 13, 12, 9, "#ffab23", 4);
        box(-32, -16, 66, 34, ink, 16);
        box(-29, -13, 60, 28, color, 14);
        disk(22, -5, 18, ink);
        disk(22, -5, 15, cream);
        path(ink, 31, -8, 49, -2, 45, 9, 40, 4, 32, 3);
        path("#ffb62c", 32, -5, 46, -1, 44, 5, 41, 1, 32, 1);
      }
      disk(27, -9, 6, cream);
      disk(29, -9, 3.6, ink);
      c.translate(4, 2);
      c.rotate(o.sleeping ? -0.24 : Math.sin(time / 105) * 0.32);
      if (dragon) {
        path(ink, 0, 6, -9, -25, -34, -22, -23, -13, -29, -5, -15, -5, -16, 3);
        path("#ff9760", -3, 2, -11, -22, -28, -20, -20, -13, -24, -8, -13, -8, -13, 0);
      } else {
        path(ink, 0, 6, -31, 8, -25, 2, -40, -2, -31, -6, -42, -16, -8, -12);
        path(color, -4, 3, -24, 5, -18, 1, -31, -2, -25, -6, -34, -12, -10, -9);
      }
      c.restore();
      return;
    }
    if (o.noun === "fish" || o.noun === "bird") {
      c.scale(w / 100, h / 48);
      path(ink, -22, 0, -50, -21, -50, 21);
      path(color, -27, 0, -47, -15, -47, 15);
      if (o.noun === "bird") path("#ffb629", 30, -9, 51, 2, 30, 8);
      box(-32, -24, o.noun === "bird" ? 71 : 82, 48, ink, 24);
      box(-29, -21, o.noun === "bird" ? 65 : 76, 42, color, 21);
      disk(20, -6, 8, cream);
      disk(23, -6, 4, ink);
      path(ink, 0, 3, -25, -6, -18, 11);
      c.restore();
      return;
    }
    if (o.noun === "boat") {
      c.scale(w / 150, h / 36);
      path(ink, -75, -18, 75, -18, 52, 18, -52, 18);
      path(color, -69, -14, 69, -14, 50, 14, -50, 14);
      box(-61, -10, 122, 6, cream);
      for (const x of [-36, 0, 36]) disk(x, 5, 5, ink);
      c.restore();
      return;
    }
    if (o.noun === "cloud" && !o.art) {
      for (let i = 0; i < 5; i++) box(-w / 2 + i * w * 0.18, -h / 2, w * 0.28, h, ink, h / 2);
      for (let i = 0; i < 5; i++)
        box(
          -w / 2 + i * w * 0.18 + 3,
          3 - h / 2,
          w * 0.28 - 6,
          h - 6,
          finish(o, o.color ?? cream),
          h / 2,
        );
      c.restore();
      return;
    }
    if (!o.thrust && o.speed && !o.mood && !o.wheels && !o.winged && o.noun !== "rocket")
      path(red, -w / 2, -h / 3, -w / 2 - 20, 0, -w / 2, h / 3);
    box(-w / 2, -h / 2, w, h, ink, 4);
    box(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, color, 2);
    box(-w / 2 + 4, -h / 2 + 3, w - 8, 3, cream);
    if (o.material === "wood" && !o.pattern && h >= 14) {
      for (let x = -w / 2 + 8; x < w / 2 - 14; x += 26) {
        box(x, 0, 10, 2, "#4c303462");
        box(x + 4, -2, 6, 2, "#fff3ce73");
      }
      box(-w / 2 + 4, h / 2 - 6, w - 8, 2, "#4c303475");
    }
    if (o.noun === "rocket") {
      disk(w / 4, 0, h / 3, ink);
      disk(w / 4, 0, h / 4, "#8ee1d8");
    }
    if (o.art === "carpet") {
      for (let x = 10 - w / 2; x < w / 2 - 4; x += 14) box(x, 3 - h / 2, 4, h - 6, cream);
    }
    if (
      o.noun === "crate" &&
      !o.art &&
      !illustration(o.concept, o.word) &&
      !(o.word === "block" && o.modifiers.some(hasIllustratedTrait))
    ) {
      path(
        ink,
        5 - w / 2,
        h / 2 - 5,
        5 - w / 2,
        h / 2 - 12,
        w / 2 - 12,
        6 - h / 2,
        w / 2 - 5,
        6 - h / 2,
        w / 2 - 5,
        13 - h / 2,
        12 - w / 2,
        h / 2 - 5,
      );
    }
    if (o.bouncy)
      for (let i = -w / 2 + 14; i < w / 2 - 10; i += 22) path(ink, i - 6, 3, i, -4, i + 6, 3);
    if (o.floating) box(-w / 2 + 6, h / 2 - 7, w - 12, 4, "#5ff6ff");
    for (const a of [-1, 1]) disk((w / 2 - 8) * a, 0, 2.5, ink);
    c.restore();
  }
  // Only the followed racer kicks up dust. Sample actual motion so a blocked
  // jump or a late packet never shows a takeoff that didn't happen.
  type Racer = ReturnType<typeof river>["racers"][number];
  let lastFooting: { runner: Racer; at: Point; velocity: Point; grace: number } | undefined;
  let dust: { at: Point; start: number; side: number } | undefined;
  function footwork(runner: Racer, at: Point, velocity: Point, time: number) {
    const previous = lastFooting;
    lastFooting = { runner, at, velocity, grace: runner.grace };
    if (previous?.runner !== runner) {
      dust = undefined;
      return;
    }
    const before = previous.velocity;
    if (previous.grace && velocity.y < -200 && before.y >= -50) {
      dust = { at: previous.at, start: time, side: 0 };
    } else if (before.y > 140 && Math.abs(velocity.y) < 40) {
      dust = { at, start: time, side: 0 };
    } else if (runner.grace && Math.abs(before.x) > 140 && before.x * velocity.x <= 0) {
      dust = { at, start: time, side: Math.sign(before.x) };
    }
    if (!dust) return;
    const t = (time - dust.start) / 150;
    if (t >= 1) {
      dust = undefined;
      return;
    }
    const size = Math.ceil(6 * (1 - t));
    for (const side of [-1, 1]) {
      if (dust.side && side !== dust.side) continue;
      const x = dust.at.x + side * (13 + 18 * t);
      const y = dust.at.y + 18 - 9 * t;
      box(x, y, size, size, cream);
      box(x + 8 * side, y + 4, size * 0.65, size * 0.65, "#ffd66a");
    }
  }
  let facing = 1;
  const drawScene = (
    scene: ReturnType<typeof river>,
    time: number,
    preview?: Idea,
    pos?: Point,
    selected?: Prop,
    route?: { start?: Point; parcel?: boolean; zone?: boolean },
    inspected?: Prop,
    angle = 0,
    edition?: {
      seat?: number;
      maker: number;
      reduced: boolean;
      tagTop?: number;
      identify?: Point;
      pierDirection?: number;
      chalk?: Prop;
      chalkEdit?: ChalkPlacement;
      pixel?: number;
    },
  ) => {
    if (edition?.reduced) time = 0;
    const { water } = scene.terrain;
    const land = scene.terrain.landscape;
    const positions = land
      ? scene.racers.filter((r) => !r.finished).map((r) => r.body.translation())
      : [];
    const solved = scene.racers[edition?.seat ?? 0]?.solved;
    if (land) landscapeBack(c, land, time, positions, scene.ecology.nodes, solved);
    else millwater(c, scene.terrain, time, !!edition);
    if (edition?.chalkEdit) {
      const { center, bag, floor } = edition.chalkEdit;
      const unit = Math.max(1, edition.pixel ?? 1);
      c.save();
      c.lineJoin = c.lineCap = "round";
      c.beginPath();
      c.moveTo(center - 22, bank + 3);
      c.lineTo(center - 22, bank + 10);
      c.lineTo(center + 22, bank + 10);
      c.lineTo(center + 22, bank + 3);
      if (bag && floor !== undefined) {
        c.moveTo(bag.x, bag.y);
        c.lineTo(bag.x, floor);
        c.moveTo(bag.x - 4, floor);
        c.lineTo(bag.x + 4, floor);
      }
      c.strokeStyle = ink;
      c.lineWidth = 3.5 * unit;
      c.stroke();
      c.strokeStyle = cream;
      c.lineWidth = 1.5 * unit;
      c.stroke();
      if (bag && edition.chalkEdit.upright) {
        const y = Math.max(bag.y + 16, bank - 90);
        c.beginPath();
        for (let h = bank - 5; h > y; h -= 20) {
          c.moveTo(center, h);
          c.lineTo(center, Math.max(y, h - 9));
        }
        if (Math.abs(bag.x - center) > 8) {
          const x = center + Math.sign(bag.x - center) * 9;
          c.moveTo(center, y);
          c.lineTo(x, y);
          c.lineTo(x, y + 5);
        }
        c.strokeStyle = ink;
        c.lineWidth = 3.5 * unit;
        c.stroke();
        c.strokeStyle = "#ffdc72";
        c.lineWidth = 1.5 * unit;
        c.stroke();
      }
      c.restore();
    }
    if (edition?.pierDirection && edition.seat !== undefined) {
      const { x, y } = scene.racers[edition.seat].body.translation();
      c.save();
      c.translate(x, y);
      c.scale(edition.pierDirection, 1);
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      c.moveTo(27, 33);
      c.lineTo(35, 40);
      c.lineTo(27, 47);
      c.lineWidth = 8;
      c.strokeStyle = ink;
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = cream;
      c.stroke();
      c.restore();
    }
    const left = route?.zone && pos ? scene.zoneStart(pos.x) : scene.zoneLeft;
    if (left !== undefined) {
      c.save();
      c.beginPath();
      c.rect(left, 0, scene.zoneWidth, 480);
      c.clip();
      c.fillStyle = "#b43a421c";
      c.fillRect(left, 0, scene.zoneWidth, 480);
      c.strokeStyle = "#93233435";
      c.lineWidth = 6;
      c.beginPath();
      for (let x = left - 480; x < left + scene.zoneWidth; x += 28) {
        c.moveTo(x, 480);
        c.lineTo(x + 480, 0);
      }
      c.stroke();
      c.strokeStyle = "#852c35";
      c.lineWidth = 4;
      c.setLineDash([9, 5]);
      c.strokeRect(left, -5, scene.zoneWidth, 490);
      c.fillStyle = "#762535";
      c.fillRect(left + scene.zoneWidth / 2 - 66, 0, 132, 24);
      c.fillStyle = "#fff8da";
      c.textAlign = "center";
      c.font = "bold 13px system-ui";
      c.fillText("NO BUILD", left + scene.zoneWidth / 2, 17);
      c.restore();
    }
    const scanned = new Set<Prop>();
    function beam(source: Idea, at: Point, rotation: number, ignore?: Prop) {
      const { origin, points, revealed } = scene.traceBeam(source, at, rotation, ignore);
      c.save();
      c.globalAlpha = ignore ? 0.52 : source.opacity;
      c.beginPath();
      c.moveTo(origin.x, origin.y);
      for (const point of points) c.lineTo(point.x, point.y);
      c.closePath();
      c.fillStyle = "#fff4a654";
      c.strokeStyle = "#ffea85ae";
      c.lineWidth = 1.4;
      c.fill();
      c.stroke();
      c.restore();
      for (const target of revealed) scanned.add(target);
    }
    for (const light of scene.props) {
      if (light.beam && light.opacity && !(light === selected && preview && pos))
        beam(light, light.body.translation(), light.body.rotation());
    }
    if (
      preview?.beam &&
      preview.opacity &&
      pos &&
      !scene.blocked(preview, pos, angle) &&
      scene.fits(preview, pos, selected, angle)
    )
      beam(preview, pos, angle, selected);
    if (scene.racers.length) {
      const field = (origin: Point, source?: Prop, personal?: readonly Prop[]) => {
        for (const { point } of scene.magneticTargets(origin, source, personal)) {
          c.beginPath();
          c.moveTo(point.x, point.y);
          c.lineTo(origin.x, origin.y);
          c.stroke();
        }
      };
      c.save();
      c.lineWidth = 3;
      c.strokeStyle = "#8a36ba";
      c.setLineDash([7, 8]);
      c.lineDashOffset = -(time / 18) % 15;
      for (const magnet of scene.props) {
        if (magnet.magnetic) field(magnet.body.translation(), magnet);
      }
      const personal = scene.crossings[edition?.seat ?? 0];
      for (const magnet of personal) {
        if (magnet.magnetic) field(magnet.body.translation(), magnet, personal);
      }
      if (preview?.magnetic && pos) field(pos);
      c.restore();
    }
    if (scene.staging) {
      const quietRange = (item: Idea, at: Point) => {
        if (!item.switchedOff || !item.soundRange) return;
        c.beginPath();
        c.arc(at.x, at.y, item.soundRange, 0, 2 * Math.PI);
        c.stroke();
      };
      c.save();
      c.setLineDash([5, 8]);
      c.lineWidth = 2;
      c.strokeStyle = "#654182";
      for (const item of scene.props) {
        if (!(item === selected && preview && pos)) quietRange(item, item.body.translation());
      }
      if (preview && pos) quietRange(preview, pos);
      c.restore();
    }
    for (const carrier of scene.props) {
      if (
        !carrier.grip &&
        carrier.fishing &&
        carrier.lift &&
        (!carrier.needsPower || carrier.energized)
      ) {
        const at = carrier.body.translation();
        const start = at.y + ropeOffset(carrier);
        const end = start + scene.castLength(carrier);
        c.save();
        c.globalAlpha = carrier.opacity;
        c.strokeStyle = ink;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(at.x, start);
        c.lineTo(at.x, end - 5);
        c.arc(at.x + 4, end - 5, 4, Math.PI, 0, true);
        c.stroke();
        disk(at.x, end - 14, 5, red);
        c.restore();
      }
      if (!carrier.grip) continue;
      const cargo = scene.props.find((p) => p.body.handle === carrier.grip!.cargo);
      if (!cargo) continue;
      const a = carrier.body.translation(),
        b = cargo.body.translation();
      c.save();
      c.lineCap = "round";
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(a.x + side * 7, a.y + ropeOffset(carrier) - 5);
        c.lineTo(b.x + side * 4, b.y);
        c.lineWidth = 6;
        c.strokeStyle = ink;
        c.stroke();
        c.lineWidth = 3;
        c.strokeStyle = "#ffce50";
        c.stroke();
      }
      c.restore();
    }
    // Co-located rival supports share a single translucent silhouette.
    // Owner dots sit below the tread and the local solid always paints last.
    const viewer = edition?.seat ?? 0;
    const silhouettes = new Map<string, { item: Prop; owners: number[] }>();
    scene.crossings.forEach((pieces, seat) => {
      if (seat === viewer) return;
      for (const item of pieces) {
        // Only maker-issued copies need rival silhouettes. Private builds
        // are visible to their creator alone.
        if (!item.issuedFrom || scene.racers[seat].usedPickups.has(item)) continue;
        const p = item.body.translation();
        const key = [p.x, p.y, item.w, item.h, item.round ? "circle" : item.body.rotation()].join(
          "/",
        );
        const group = silhouettes.get(key);
        if (group) group.owners.push(seat);
        else silhouettes.set(key, { item, owners: [seat] });
      }
    });
    for (const { item, owners } of silhouettes.values()) {
      const at = item.body.translation();
      c.save();
      c.globalAlpha = 0.24;
      object(item, at, item.body.rotation(), time, false, false, scene.rainDistance);
      c.restore();
      c.save();
      c.translate(at.x, at.y);
      c.rotate(item.body.rotation());
      c.setLineDash([6, 5]);
      c.strokeStyle = "#fff1cda8";
      c.lineWidth = 2;
      if (item.round) {
        c.beginPath();
        c.arc(0, 0, item.w / 2, 0, 2 * Math.PI);
        c.stroke();
      } else c.strokeRect(-item.w / 2, -item.h / 2, item.w, item.h);
      c.restore();
      c.save();
      c.font = "bold 11px system-ui";
      c.textAlign = "center";
      c.textBaseline = "middle";
      owners.forEach((seat, n) => {
        const x = at.x + (n - (owners.length - 1) / 2) * 18;
        const y = at.y + item.h / 2 + 12;
        disk(x, y, 9, cream);
        disk(x, y, 7.5, seatColors[seat]);
        c.fillStyle = "#fff";
        c.fillText(String(seat + 1), x, y);
      });
      c.restore();
    }
    function riderFacing(item: Prop) {
      if (
        item.animal ||
        item.noun === "fish" ||
        item.noun === "bird" ||
        item.roadRide ||
        item.aquatic === "sub" ||
        item.art === "speedboat" ||
        item.art === "plane" ||
        item.art === "shuttle" ||
        item.art === "helicopter"
      )
        return scene.racers.find((r) => r.mode?.item === item)?.mode?.side;
    }
    for (const item of [...scene.props, ...(scene.crossings[viewer] ?? [])]) {
      if (item.climbPath === "cable") {
        const at = item.body.translation();
        for (const foot of scene.cablePosts(item, at, scene.objectLayer(item)) ?? []) {
          box(foot.x - 5, at.y, 10, foot.y - at.y, ink, 2);
          box(foot.x - 2, at.y, 4, foot.y - at.y, "#ce9656", 1);
        }
      }
      if (!item.trip) continue;
      const at = item.body.translation();
      const y = at.y + item.h * (0.5 - item.trip.progress);
      const width = (item.attachedLift?.w ?? item.w) - 10;
      box(at.x - width / 2, y - 5, width, 10, ink, 3);
      box(at.x - width / 2 + 2, y - 3, width - 4, 6, "#edac59", 2);
      box(at.x - width / 2 + 2, y - 3, width - 4, 2, cream);
    }
    for (const line of scene.ropes) {
      const end = line.hit!.item ? line.head : line.hit!.top;
      c.save();
      c.beginPath();
      c.moveTo(line.origin.x, line.origin.y);
      c.lineTo(end.x, end.y);
      c.strokeStyle = ink;
      c.lineWidth = 7;
      c.stroke();
      c.strokeStyle = "#ffd66a";
      c.lineWidth = 4;
      c.setLineDash([9, 3]);
      c.stroke();
      c.restore();
      for (const p of [line.origin, end]) {
        disk(p.x, p.y, 8, ink);
        disk(p.x, p.y, 5, "#ffd66a");
      }
    }
    for (const [i, r] of scene.racers.entries()) {
      if (!r.tether) continue;
      const pos = r.body.translation();
      // Once above the impact point the racer is climbing the support face.
      const head =
        r.tether.hit && !r.tether.hit.item && pos.y < r.tether.head.y
          ? { x: r.tether.hit.top.x, y: Math.max(r.tether.hit.top.y, pos.y - 32) }
          : r.tether.head;
      c.save();
      c.beginPath();
      c.moveTo(pos.x, pos.y);
      c.lineTo(head.x, head.y);
      c.strokeStyle = ink;
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = seatColors[i];
      c.lineWidth = 3;
      c.stroke();
      disk(head.x, head.y, 6, ink);
      disk(head.x, head.y, 3, cream);
      c.restore();
    }
    if (edition) {
      for (const item of [...scene.props, ...(scene.crossings[viewer] ?? [])]) {
        if (item.opacity >= 1) brace(c, scene, item);
      }
      scene.racers.forEach((r, i) => {
        rails(c, r, seatColors[i], edition.reduced);
      });
    }
    const driver = scene.racers[viewer];
    const stowed =
      driver?.mode?.loadSide && driver.mode.kind !== "Climb" ? driver.cargo?.item : undefined;
    for (const crossing of scene.crossings[viewer]) {
      if (crossing === stowed || driver.usedPickups.has(crossing)) continue;
      c.save();
      if (scene.objectLayer(crossing) !== scene.racers[edition?.seat ?? 0].layer)
        c.globalAlpha *= 0.45;
      object(
        crossing,
        crossing.body.translation(),
        crossing.body.rotation(),
        time,
        false,
        crossing.burning,
        scene.rainDistance,
        riderFacing(crossing),
      );
      if (edition && crossing.opacity >= 1) response(c, crossing, time, edition.reduced, water);
      c.restore();
    }
    for (const prop of scene.props) {
      if (
        (prop.spent && prop.pickupOnly) ||
        (prop.creator !== undefined && driver?.usedPickups.has(prop)) ||
        (edition?.chalkEdit && preview && pos && prop === selected)
      )
        continue;
      c.save();
      if (
        edition &&
        !scene.staging &&
        scene.objectLayer(prop) !== scene.racers[edition.seat ?? 0].layer
      )
        c.globalAlpha *= 0.45;
      const highlighted = prop === selected || prop === inspected || prop === scene.held();
      if (prop.opacity < 1 && !highlighted && !scanned.has(prop)) {
        const revealed = scene.props.some((light) => glowReaches(light, prop));
        if (!revealed) c.globalAlpha *= prop.opacity;
      }
      if (prop.lootKind && scene.racers[viewer]?.snacks.has(prop)) c.globalAlpha *= 0.25;
      object(
        prop.lootContainer && scene.racers[viewer]?.snacks.has(prop)
          ? { ...prop, locked: false, open: true }
          : prop,
        prop.body.translation(),
        prop.body.rotation(),
        time,
        highlighted,
        prop.burning,
        scene.rainDistance,
        riderFacing(prop),
      );
      if (edition) response(c, prop, time, edition.reduced, water);
      if (
        edition &&
        !prop.pickupOnly &&
        (prop.oneWay || prop.floating) &&
        !scene.racers.some((r) => r.cargo?.item === prop)
      ) {
        const { x, y } = prop.body.translation();
        c.save();
        if (prop.floating && y + prop.h / 2 >= water && y - prop.h / 2 < water) {
          const vx = prop.body.linvel().x;
          if (Math.abs(vx) > 4) {
            const side = Math.sign(vx);
            for (let j = 0; j < 3; j++)
              box(x - side * (prop.w / 2 + 8 + j * 10), water + j * 3, 8, 2, cream);
          }
        }
        // Match the orientation test in river.platforms even after a half turn.
        const angle = prop.body.rotation();
        const cosine = Math.cos(angle);
        if (prop.oneWay && prop.art !== "drawbridge" && Math.abs(cosine) > 0.7) {
          c.translate(x, y);
          c.rotate(angle + (cosine < 0 ? Math.PI : 0));
          const h = prop.h / 2;
          box(-prop.w / 2, -h, prop.w, 3, cream);
          for (let x = -prop.w / 2; x < prop.w / 2; x += 12)
            box(x, h - 3, Math.min(6, prop.w / 2 - x), 3, ink);
        }
        c.restore();
      }
      if (edition && selected === prop) {
        const p = prop.body.translation();
        box(p.x - 15, p.y - 10, 30, 20, seatColors[edition.maker], 4);
        c.fillStyle = cream;
        c.textAlign = "center";
        c.font = "bold 14px system-ui";
        c.fillText("P" + (edition.maker + 1), p.x, p.y + 5);
      }
      if (prop.hatchesTo && prop.heat > 0) {
        const { x, y } = prop.body.translation();
        c.beginPath();
        c.strokeStyle = prop.heat >= 0.75 ? "#f45b3d" : "#ffa428";
        c.lineWidth = 4;
        c.arc(x, y, prop.w / 2 + 4, -Math.PI / 2, Math.PI * ((prop.heat / 0.75) * 2 - 0.5));
        c.stroke();
      }
      if (prop.switchedOff && !(scene.staging && scene.poweredByControl(prop))) {
        const at = prop.body.translation();
        const x = at.x + prop.w / 2 - 4,
          y = at.y - prop.h / 2 + 4;
        disk(x, y, 11, ink);
        c.strokeStyle = "#ffcf58";
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(x, y + 1, 5, -1, Math.PI + 1);
        c.stroke();
        box(x - 1.25, y - 7, 2.5, 7, "#ffcf58");
      }
      c.restore();
    }
    // Local anchors rotate with the target. Draw over the bodies so a wrap
    // remains distinguishable from a line disappearing behind its endpoint.
    for (const source of [...scene.props, ...(scene.crossings[viewer] ?? [])]) {
      const binding = source.binding;
      if (!binding) continue;
      const a = anchorPosition(binding.first);
      const b = binding.second ? anchorPosition(binding.second) : source.body.translation();
      const target = binding.first.item;
      const color = source.color ?? "#ffcf72";
      c.save();
      c.beginPath();
      if (target?.bound === source) {
        const p = target.body.translation();
        c.translate(p.x, p.y);
        c.rotate(target.body.rotation());
        for (const turn of [-1, 1]) {
          c.moveTo(-target.w / 2, (turn * target.h) / 4);
          c.lineTo(target.w / 2, (-turn * target.h) / 4);
        }
        c.roundRect(-target.w / 2, -target.h / 4, target.w, target.h / 2, 5);
      } else {
        // The unspent length stays in the hand or on the ground. Drawing it
        // as sag would run hundreds of pixels below the bank on a short tie.
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
      }
      c.strokeStyle = ink;
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = color;
      c.lineWidth = 3;
      c.stroke();
      c.restore();
      if (binding.second && binding.length - Math.hypot(b.x - a.x, b.y - a.y) > source.w) {
        const low = a.y > b.y ? a : b;
        coil(source, { x: low.x, y: low.y - source.h / 2 }, 0);
      }
      for (const p of [a, b]) {
        disk(p.x, p.y, 6, ink);
        disk(p.x, p.y, 3, color);
      }
    }
    const markers: RaceMarker[] = [];
    const keepClear: RaceMarker[] = [];
    // Pin a small chalk sack to the live pickup. Reserve its space when
    // arranging player numbers, even when all six cross the same spot.
    const supply = edition?.chalk?.body.translation() ?? edition?.chalkEdit?.bag;
    if (supply) {
      const unit = Math.max(1, (edition?.pixel ?? 1) * 0.88);
      const y = supply.y - 17 - 13 * unit;
      markers.push({ x: supply.x, y, left: 14 * unit, right: 14 * unit, height: 15 * unit });
      keepClear.push(
        { x: supply.x, y, left: 18 * unit, right: 18 * unit, height: 15 * unit },
        { x: supply.x, y: supply.y, left: 20, right: 20, height: 17 },
      );
      chalkBag(supply.x, y, unit);
    }
    if (scene.racers.length) {
      for (const item of scene.props) {
        const { x, y } = item.body.translation();
        if (
          (item.animal || item.flying || item.waterRide || item.roadRide) &&
          !item.fixed &&
          item.speed &&
          !item.sleeping
        ) {
          const aim = scene.pursuit(item, { x, y }, preview, pos);
          const { fleeing } = aim;
          const dx = item.roadRide || (aim.patrol && !fleeing) ? item.speed : aim.dx;
          if (Math.abs(dx) >= 5) {
            c.save();
            c.translate(x + Math.sign(dx) * (item.w / 2 + 10), y);
            c.scale(Math.sign(dx), 1);
            path(ink, -7, -10, 8, 0, -7, 10);
            path(fleeing ? "#ff9856" : "#90f2c2", -4, -5, 4, 0, -4, 5);
            c.restore();
          }
        }
        const gear = item.pickupOnly && (item.thrust || item.balloonLift || item.keyType);
        if (!item.lootKind && !item.lootContainer && !item.edible && !item.drinkable && !gear)
          continue;
        // A solid edible prop grants speed but cannot satisfy a collection goal.
        const counts = scene.snackGoal > 0 && scene.isCollectible(item);
        const below = counts && (item === scene.flagCarrier || item === scene.parcelCarrier);
        const top = below ? y + item.h / 2 + 12 : counts ? y - item.h / 2 - 12 : y - item.h / 2 - 9;
        if (counts) {
          markers.push({ x, y: top, left: 38, right: 38, height: 12 });
          box(x - 38, top - 8, 76, 16, ink, 8);
          box(x - 36, top - 6, 72, 12, cream, 6);
          disk(x, top, 12, ink);
          path("#ffd66a", x, top - 9, x + 8, top, x, top + 9, x - 8, top);
        } else box(x - 25, top - 6, 50, 12, ink, 6);
        scene.racers.forEach((runner, i) => {
          if (scene.sandbox && runner.finished) return;
          // Splash resets fuel, but a collected edible boost stays credited.
          const used = gear && !counts ? runner.usedPickups : runner.snacks;
          const offset = counts ? (i < 3 ? -11 : 11) : 0;
          if (!used.has(item)) disk(x + 8 * i - 20 + offset, top, 3.3, seatColors[i]);
        });
      }
      const devices = scene.raceDevices();
      for (const device of scene.props) {
        const linked = scene.remotelyControlled(device);
        if (!linked && !devices.includes(device)) continue;
        const letters = devices
          .map((input, i) =>
            (linked ? scene.controls(input, device) : input === device)
              ? String.fromCharCode(65 + i)
              : "",
          )
          .join("");
        const { x, y } = device.body.translation();
        c.save();
        const on = linked && scene.staging ? scene.poweredByControl(device) : !device.switchedOff;
        // Put the control above a stacked device if its label would cover
        // a reaction or another machine directly underneath.
        const below = Math.min(451, y + device.h / 2 + 6);
        const crowded = scene.props.some((other) => {
          if (other === device || other.pickupOnly) return false;
          const q = other.body.translation();
          return (
            Math.abs(q.x - x) < other.w / 2 + 32 &&
            q.y - other.h / 2 < below + 23 &&
            q.y + other.h / 2 > below
          );
        });
        const top = crowded ? y - device.h / 2 - 39 : below;
        const state = device.doorway
          ? on
            ? device.art === "drawbridge"
              ? "RAISED"
              : "OPEN"
            : device.passage && !scene.staging
              ? "WAIT"
              : device.locked && !linked
                ? "LOCKED"
                : device.art === "drawbridge"
                  ? "DOWN"
                  : "CLOSED"
          : on
            ? "ON"
            : "OFF";
        const label = (linked ? "← " : "") + letters + " " + state;
        c.font = "bold 15px system-ui";
        const half = Math.max(31, Math.ceil(c.measureText(label).width / 2) + 7);
        markers.push({ x, y: top + 12, left: half, right: half, height: 12 });
        box(x - half, top, half * 2, 23, ink, 7);
        c.textAlign = "center";
        c.fillStyle = on ? "#8affcc" : "#ffcf58";
        c.textBaseline = "middle";
        c.fillText(label, x, top + 12);
        c.restore();
      }
    }
    for (const prop of [...scene.props, ...scene.crossings[viewer]]) {
      if (prop.blast) {
        const pos = prop.body.translation();
        c.save();
        c.translate(pos.x, pos.y);
        for (let i = 0; i < 10; i++) {
          c.rotate(Math.PI / 5);
          const d = 12 + (40 - prop.blast) * 1.6;
          disk(d, 0, prop.blast * 0.42, i % 2 ? "#fc622d" : "#ffe16b");
        }
        c.restore();
      }
      if (!prop.sprayTime || !prop.sprayedFrom) continue;
      const from = prop.sprayedFrom,
        to = prop.body.translation();
      c.save();
      c.globalAlpha = Math.min(1, prop.sprayTime * 6);
      for (let i = 0; i < 17; i++) {
        const t = (i / 17 + time / 360) % 1;
        const x = from.x + (to.x - from.x) * t;
        const y = from.y + (to.y - from.y) * t + Math.sin(i * 5) * t * 9;
        disk(x, y, 3, "#1098d7");
        disk(x, y, 1.7, "#e6ffff");
      }
      c.restore();
    }
    const target = scene.parcel;
    if (target && !scene.collected) parcel(target, time);
    if (route?.parcel && pos) {
      const carrier = scene.carrierAt(pos);
      parcel(carrier ? scene.parcelSpot(carrier) : pos, time);
    }
    if (route && !route.parcel && !route.zone) {
      const first = route.start;
      const startIcon = (point: Point) => {
        const dir = point.x < 500 ? 1 : -1;
        expedition(c, edition?.maker ?? 0, point, dir, time / 1000);
      };
      if (first) startIcon(first);
      if (pos) {
        const carrier = first ? scene.carrierAt(pos) : undefined;
        const marker = carrier ? scene.flagSpot(carrier) : pos;
        c.globalAlpha = scene.routeError(marker, first, carrier) ? 0.3 : 0.85;
        if (first) flag(marker, time);
        else startIcon(pos);
        c.globalAlpha = 1;
      }
      return;
    }
    if (
      scene.flagSwitch ||
      (target && !scene.collected && !scene.racers.length) ||
      (scene.requiredCargo && scene.held() !== scene.requiredCargo)
    )
      c.globalAlpha = 0.45;
    for (const mark of scene.impacts) {
      const radius = edition?.reduced ? 12 : 3 + (18 - mark.life) * 0.86;
      const color =
        mark.kind === "splash"
          ? "#78ecff"
          : mark.kind === "bump"
            ? "#ff9753"
            : mark.kind === "pickup"
              ? "#9cffb0"
              : "#ffe69d";
      c.save();
      c.globalAlpha = edition?.reduced ? 1 : mark.life / 18;
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI) / 4;
        disk(mark.x + radius * Math.cos(angle), mark.y - radius * Math.sin(angle), 2.2, color);
      }
      c.restore();
    }
    if (!scene.sandbox && !scene.taskFinish) flag(scene.flag, time, edition?.tagTop);
    c.globalAlpha = 1;
    for (const goal of [scene.flagSwitch, scene.secondTask]) {
      if (!goal) continue;
      const p = goal.body.translation();
      const y = Math.max(17, p.y - goal.h / 2 - 17);
      const overlap = target && !scene.collected && Math.hypot(target.x - p.x, target.y - y) < 36;
      lockMark(overlap ? p.x + (p.x > 500 ? -42 : 42) : p.x, y);
      if (!scene.taskFinish)
        lockMark(scene.flag.x + (scene.flag.x > 925 ? -20 : 20), scene.flag.y - 36);
    }
    if (scene.requiredCargo) {
      const item = scene.requiredCargo;
      const at = item.body.translation();
      const x = Math.max(scene.bounds.left + 35, Math.min(scene.bounds.right - 35, at.x));
      const y = Math.max(24, at.y - item.h / 2 - (scene.pending(item) ? 40 : 14));
      c.save();
      const held = scene.held() === item;
      box(x - 33, y - 12, 66, 23, ink, 6);
      c.fillStyle = held ? "#6ffabb" : "#ffcf58";
      c.font = "bold 12px system-ui";
      c.textAlign = "center";
      c.fillText(held ? "HELD" : "CARRY", x, y + 4);
      c.restore();
    }
    if (scene.protectedObject) {
      const item = scene.protectedObject;
      const at = item.body.translation();
      c.save();
      c.translate(
        Math.max(scene.bounds.left + 16, Math.min(scene.bounds.right - 16, at.x + item.w / 2)),
        Math.max(17, Math.min(461, at.y)),
      );
      path(ink, -14, -13, 14, -13, 14, 2, 10, 10, 0, 17, -10, 10, -14, 2);
      path("#6ffabb", -11, -10, 11, -10, 11, 2, 7, 8, 0, 13, -7, 8, -11, 2);
      path(ink, -7, 0, -4, -3, -1, 0, 5, -6, 8, -3, -1, 6);
      c.restore();
    }
    // Paint the post behind the racers and badges at the shared start.
    if (scene.staging) {
      const { x, y } = scene.startPoint;
      const left = scene.openingGoal().x < x;
      const labelX = Math.max(scene.bounds.left + 56, Math.min(scene.bounds.right - 56, x));
      const labelY = y < 100 ? y + 56 : y - 91;
      c.save();
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(labelX, labelY);
      c.lineTo(x, y);
      c.stroke();
      disk(x, y, 7, ink);
      disk(x, y, 4, "#ffd66a");
      box(labelX - 50, labelY - 15, 100, 30, ink, 9);
      c.font = "bold 17px system-ui";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#ffd66a";
      c.fillText(left ? "← START" : "START →", labelX, labelY);
      c.restore();
    }
    const vx = scene.hero.linvel().x;
    if (vx) facing = Math.sign(vx);
    else if (scene.hero.isFixed()) facing = scene.flag.x > scene.hero.translation().x ? 1 : -1;
    const held = scene.held();
    const person = scene.hero.translation();
    if (held) facing = Math.sign(held.body.translation().x - person.x) || facing;
    if (!scene.racers.length)
      expedition(
        c,
        0,
        person,
        facing,
        time / 1000,
        Number(person.y > water - 8),
        !!held,
        Math.abs(vx) > 5,
      );
    else {
      const loose = scene.carryables(viewer);
      if (loose.length > 1)
        loose.forEach((item, i) => {
          if (
            item.bound ||
            item.binding ||
            scene.racers.some(
              (r) => r.cargo?.item === item || r.cargo?.item.binding?.first.item === item,
            )
          )
            return;
          const p = item.body.translation();
          c.save();
          markers.push({ ...p, left: 10, right: 10, height: 10 });
          box(p.x - 10, p.y - 10, 20, 20, ink, 4);
          c.font = "bold 15px system-ui";
          c.fillStyle = cream;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(String(i + 1), p.x, p.y);
          c.restore();
        });
      scene.racers.forEach((r, i) => {
        if (!r.cargo) return;
        const p = r.body.translation();
        const item = r.cargo.item;
        const at = item.body.translation();
        const aboard = r.mode?.loadSide && r.mode.kind !== "Climb";
        if (i !== viewer && ((aboard && item.issuedFrom) || scene.crossings[i].includes(item)))
          return;
        c.save();
        if (item === stowed) {
          object(item, at, item.body.rotation(), time, false, item.burning, scene.rainDistance);
        } else if (!aboard) {
          c.strokeStyle = seatColors[i];
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(at.x, at.y);
          c.stroke();
        }
        markers.push({ ...at, left: 13, right: 13, height: 13 });
        disk(at.x, at.y, 13, cream);
        disk(at.x, at.y, 11, seatColors[i]);
        c.font = "bold 16px system-ui";
        c.fillStyle = "#fff";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(String(i + 1), at.x, at.y);
        c.restore();
      });
      const drawRacer = (i: number) => {
        const r = scene.racers[i];
        if (r.finished) return;
        const velocity = r.body.linvel();
        const moving = Math.abs(velocity.x) > 5;
        if (!edition) {
          expedition(c, i, r.body.translation(), r.facing, time / 1000, 0, !!r.cargo, moving);
          return;
        }
        // Wading retains equipment and progress.
        const wet = edition.reduced
          ? 0
          : Number(land ? r.swimming : r.body.translation().y > water - 8);
        const p = r.body.translation();
        // A launch spends its inventory slot immediately. Only the motion
        // owns the source until landing, cancellation or loss of contact.
        const powered =
          land && r.activeTool && flightTools.has(r.activeTool) && r.tools.has(r.activeTool)
            ? r.activeTool
            : undefined;
        if (powered && !r.mode) flight(powered, p, r.facing, time, seatColors[i], markers);
        const rise = land ? undefined : r.rising;
        const role =
          rise?.tool ?? (r.activeTool && !highTools.has(r.activeTool) ? r.activeTool : undefined);
        if (role && role !== "step" && role !== "climb" && !r.mode) {
          const side = ["vault", "paddle", "thrust", "waterjet"].includes(role);
          const y = role === "lift" ? -39 : side || role === "flap" ? 0 : 21;
          if (role === "lift")
            markers.push({ x: p.x, y: p.y + y, left: 21, right: 21, height: 26 });
          c.save();
          c.translate(p.x + (side ? r.facing * 18 : 0), p.y + y);
          c.scale(r.facing, 1);
          const word = rise?.item.word ?? r.tools.get(role)?.word ?? "";
          const clock = edition.reduced ? 0 : time;
          // Dive gear sits in front of the face and is drawn after the rider.
          if (
            word !== "mask" &&
            word !== "goggles" &&
            word !== "suit" &&
            !equipment(c, word, clock, seatColors[i], true)
          )
            toolArt(role, clock, seatColors[i], Math.min(55, (rise?.start ?? p.y) - p.y));
          c.restore();
        }
        if (i === edition.seat) {
          if (edition.reduced || scene.staging || r.mode || wet) lastFooting = undefined;
          else footwork(r, p, velocity, time);
        }
        const grounded = !rise && !r.tether && ((r.standing && r.grace) || scene.launchReady(r, p));
        if (grounded) {
          box(p.x - 13, p.y + 23, 26, 3, "#162d3899", 2);
        }
        if (r.mode?.item.ballStyle === "shell" && r.mode.item.round) {
          const scale = Math.min(1, r.mode.item.w / 86);
          c.save();
          c.translate(p.x, p.y);
          c.scale(scale, scale);
          expedition(c, i, { x: 0, y: 0 }, r.facing, time / 1000, wet, false, moving);
          c.restore();
        } else if (r.mode?.kind === "Drive") {
          const craft = r.mode.item;
          const size =
            craft.aquatic === "sub" ||
            craft.art === "speedboat" ||
            craft.art === "helicopter" ||
            craft.art === "shuttle" ||
            craft.art === "saucer" ||
            craft.art === "plane"
              ? Math.min(0.72, craft.w / 125, craft.h / 69)
              : Math.min(1, craft.w / 54, craft.h / 48 + 0.25);
          c.save();
          c.translate(p.x, p.y);
          c.scale(size, size);
          c.beginPath();
          c.rect(-34, -42, 68, 51);
          c.clip();
          expedition(c, i, { x: 0, y: 0 }, r.facing, 0, wet, true);
          c.restore();
        } else {
          if (r.mode?.item.climbPath === "cable") {
            box(p.x - 2, p.y - 32, 4, 24, ink);
            disk(p.x, p.y - 32, 7, ink);
            disk(p.x, p.y - 32, 5, seatColors[i]);
            disk(p.x, p.y - 32, 2, cream);
            box(p.x - 15, p.y - 14, 30, 5, ink, 2);
          }
          const seconds =
            r.mode && !r.mode.item.liftRate ? (r.mode.progress * r.mode.item.h) / 80 : time / 1000;
          if (r.mode?.item.climbPath === "cable") {
            expedition(c, i, p, r.facing, 0, wet, true);
          } else if (r.mode?.slideSpeed) {
            c.save();
            c.translate(p.x, p.y + 24);
            c.rotate(0.28);
            expedition(c, i, { x: 0, y: -24 }, -1, 0, wet, true);
            c.restore();
          } else {
            const motion =
              !land && r.gripping
                ? "grip"
                : rise?.item.climbingChalk
                  ? "chalk"
                  : role === "climb"
                    ? "grip"
                    : role === "step" || (!land && r.tether?.hit)
                      ? "climb"
                      : !grounded && !r.mode && !scene.staging
                        ? "jump"
                        : undefined;
            expedition(c, i, p, r.facing, seconds, wet, !!r.cargo, moving || !!r.mode, motion);
            if (motion === "chalk") chalkBag(p.x - r.facing * 18, p.y + 13, 0.8);
          }
        }
        if (!r.mode && r.activeTool === "swim" && r.tools.get("swim")?.word === "suit") {
          c.save();
          c.translate(p.x, p.y + 8);
          c.scale(0.73, 0.72);
          equipment(c, "suit", edition.reduced ? 0 : time, seatColors[i], true);
          c.restore();
        }
        if (!r.mode && r.activeTool === "dive") {
          const word = r.tools.get("dive")?.word;
          if (word === "mask" || word === "goggles") {
            c.save();
            c.translate(p.x + r.facing * 4, p.y - 10);
            c.scale(0.65, 0.65);
            equipment(c, word, edition.reduced ? 0 : time, seatColors[i], true);
            c.restore();
          }
        }
      };
      // At the shared start and when racers overlap, keep my movement visible.
      for (let i = 0; i < scene.racers.length; i++) {
        if (i !== edition?.seat) drawRacer(i);
      }
      if (edition?.seat !== undefined) drawRacer(edition.seat);
      if (land) landscapeFront(c, land, time, positions, scene.ecology.nodes, solved);
      const camera = c.getTransform();
      // Keep numbers readable when the leaders span many floors. Size
      // the marker collision boxes in the same world units as the paint.
      const unit = scene.staging ? 1 : Math.max(1, (edition?.pixel ?? 1) * 0.62);
      const tags = raceTags(
        scene,
        markers,
        edition?.tagTop,
        {
          left: Math.max(scene.bounds.left, -camera.e / camera.a),
          right: Math.min(scene.bounds.right, (c.canvas.width - camera.e) / camera.a),
          bottom: Math.min(land?.bottom ?? 480, (c.canvas.height - camera.f) / camera.d),
        },
        unit,
      );
      for (const tag of tags) {
        keepClear.push(tag, { x: tag.p.x, y: tag.p.y, left: 36, right: 36, height: 46 });
      }
      // Paint every connector before any badge so lines never cross the digits.
      c.save();
      c.lineWidth = 2 * unit;
      for (const { x, y, p, i } of tags) {
        c.strokeStyle = seatColors[i];
        c.beginPath();
        c.moveTo(x, y);
        if (Math.abs(p.y - y) < 25) c.lineTo(p.x + Math.sign(x - p.x) * 19, p.y);
        else c.lineTo(p.x, p.y + (y > p.y ? 24 : -26));
        c.stroke();
      }
      c.restore();
      tags.forEach(({ x, y, r, i }) => {
        c.save();
        c.translate(x, y);
        c.scale(unit, unit);
        c.translate(-x, -y);
        if (r.fuel.length || r.exhaust) {
          c.save();
          c.translate(x - 21, y);
          if (r.exhaust) {
            path(red, -6, 4, 0, 17, 6, 4);
            path("#ffea77", -3, 4, 0, 12, 3, 4);
          }
          path(ink, -6, 7, -6, -4, 0, -12, 6, -4, 6, 7);
          path("#ffbd39", -4, 4, -4, -3, 0, -8, 4, -3, 4, 4);
          disk(0, -1, 2, ink);
          c.restore();
        }
        if (r.liftTicks) {
          c.save();
          c.translate(x + 21, y);
          path(ink, -1, -1, 1, -1, 1, 11, -1, 11);
          disk(0, -5, 9, ink);
          disk(0, -5, 7, seatColors[i]);
          disk(-3, -8, 2, cream);
          c.restore();
        }
        if (r.glide?.open && r.glide.word === "wings") {
          c.save();
          c.translate(x + 26, y);
          c.scale(0.55, 0.65);
          equipment(c, "wings", edition?.reduced ? 0 : time, seatColors[i], true);
          c.restore();
        } else if (r.glide?.open) {
          c.save();
          // Keep each canopy beside its own number when riders overlap.
          c.translate(x + 22, y);
          c.scale(0.52, 0.65);
          path(ink, -22, 0, 0, 15, 22, 0, 17, 0, 0, 11, -17, 0);
          path(ink, -23, 1, -18, -8, -8, -13, 8, -13, 18, -8, 23, 1);
          path(seatColors[i], -19, -1, -15, -7, -6, -11, 6, -11, 15, -7, 19, -1);
          path(cream, -5, -1, -2, -11, 2, -11, 5, -1);
          c.restore();
        }
        if (r.typing) {
          // The tag layout reserves space even when all six type at once.
          const tail = y < r.body.translation().y ? 1 : -1;
          box(x + 4, y - 12, 42, 24, ink, 11);
          box(x + 6, y - 10, 38, 20, cream, 10);
          box(x + 16, y + tail * 11 - 4, 8, 9, ink, 2);
          box(x + 18, y + tail * 10 - 3, 4, 7, cream, 1);
          for (let j = 0; j < 3; j++) {
            const lift = edition?.reduced ? 0 : Math.max(0, Math.sin(time / 130 - j * 1.3)) * 4;
            disk(x + 21 + j * 8, y + 1 - lift, 2.7, ink);
          }
        }
        disk(x, y, 15, cream);
        disk(x, y, 13, seatColors[i]);
        c.font = "bold 18px system-ui";
        c.textAlign = "center";
        c.fillStyle = "#fff";
        c.textBaseline = "middle";
        c.fillText(String(i + 1), x, y);
        c.restore();
      });
    }
    if (held) {
      const handX = held.body.translation().x - (facing * held.w) / 2;
      const handY = person.y - 1;
      c.save();
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(person.x + facing * 5, person.y + 6);
      c.lineTo(handX, handY);
      c.lineWidth = 10;
      c.strokeStyle = ink;
      c.stroke();
      c.lineWidth = 5;
      c.strokeStyle = cream;
      c.stroke();
      disk(handX, handY, 6, ink);
      disk(handX, handY, 4, "#385966");
      c.restore();
    }
    if (preview && pos) {
      c.globalAlpha =
        !scene.blocked(preview, pos, angle) && scene.fits(preview, pos, selected, angle)
          ? 0.72
          : 0.25;
      object(preview, pos, angle, time);
      if (edition) {
        c.save();
        c.translate(pos.x, pos.y);
        c.rotate(angle);
        c.setLineDash([6, 4]);
        c.lineWidth = 2;
        c.strokeStyle = ink;
        c.strokeRect(-preview.w / 2, -preview.h / 2, preview.w, preview.h);
        c.restore();
      }
      c.globalAlpha = 1;
    }
    if (edition && !preview) {
      const racer = scene.racers[viewer];
      const point = edition.identify;
      const underPointer =
        point &&
        (scene.crossings[viewer]?.findLast((item) => item.body.collider(0).containsPoint(point)) ??
          scene.carrierAt(point));
      const focus = underPointer ?? selected ?? racer?.target ?? racer?.nearby;
      // The active sack has its own cue. The attachment label would cover it and the seat badge.
      if (focus && focus !== edition.chalk && focus.body.isValid() && focus.opacity >= 1)
        focusedTag(c, focus, edition.tagTop ?? 0, keepClear);
    }
  };
  return Object.assign(drawScene, {
    icon(idea: Idea) {
      const size = c.canvas.width;
      c.save();
      c.translate(size / 2, size / 2);
      const scale = (size * 0.84) / Math.max(idea.w, idea.h);
      c.scale(scale, scale);
      object(idea, { x: 0, y: 0 }, idea.initialAngle ?? 0, 0);
      c.restore();
    },
  });
}
