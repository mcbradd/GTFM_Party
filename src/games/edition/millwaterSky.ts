import { tile } from "./pixelArt";
type Pen = CanvasRenderingContext2D;

// The ridge repeats in world space. Cut facets and snow into the same
// silhouette so that highlights don't slide when the camera moves.
function ridge(near: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 120;
  const c = canvas.getContext("2d")!;
  const rock = near
    ? ["#506182", "#606d8a", "#747d97", "#9490a5"]
    : ["#777c9e", "#8a8bad", "#aca4bb", "#ded0ca"];
  for (let x = 0; x < 640; x++) {
    const a = (x * Math.PI) / 320;
    const y = Math.floor(
      near
        ? 64 + 11 * Math.sin(5 * a) + 8 * Math.sin(9 * a) + 3 * Math.sin(26 * a)
        : 40 +
            21 * Math.sin(3 * a) +
            13 * Math.cos(6 * a) +
            4 * Math.sin(21 * a) +
            2 * Math.sin(47 * a),
    );
    const light = Math.cos(a * 3) + Math.sin(9 * a) * 0.4;
    for (let j = y; j < 120; j++) {
      const h = j - y;
      const fault = Math.sin(a * 28 + j * 0.13) + 0.7 * Math.cos(a * 58 - j * 0.2);
      const snow = !near && j < 34 + fault * 5;
      const index = (light + fault * 0.55 > 0 ? 0 : 1) + (snow ? 2 : h < 2 ? 1 : 0);
      c.fillStyle = rock[index];
      c.fillRect(x, j, 1, 1);
    }
  }
  // Fade the last row to a single atmospheric shadow so deeper
  // views of the valley do not stretch the facets into stripes.
  for (let y = 102; y < 120; y++) {
    c.globalAlpha = (y - 101) / 18;
    c.fillStyle = rock[0];
    c.fillRect(0, y, 640, 1);
  }
  return canvas;
}

function scenery() {
  const pine = tile(
    [
      ".........t.........",
      "........ut.........",
      "........utv........",
      ".......uutv........",
      "......uutttv.......",
      "........ttvv.......",
      ".......utttv.......",
      "......uutttvv......",
      ".....uuuttttvv.....",
      "....uutttvtvvvv....",
      ".......ttvvv.......",
      "......utttvvv......",
      ".....uuutttvvv.....",
      "....uuuttttvvvv....",
      "...uuttvtvtvvvvv...",
      "..utvvvttvvvv.vvv..",
      "......utttvvv......",
      ".....uutttvvvv.....",
      "....uuuttttvvvv....",
      "...uuuttttvtvvvv...",
      "..uuttvtttvvvvvdv..",
      ".uttvvttvvvvvv.vvv.",
      "vvv.vvvvvvvvvv...vv",
      ".......vvvvv.......",
      "........vvv........",
      "........vvv........",
      "........vvv........",
      "........vvv........",
    ],
    { u: "#546886", t: "#3e5973", v: "#30455e", d: "#263c56" },
  );
  const house = tile(
    [
      "...............ssm......",
      "...............ssm......",
      ".........mm....ssm......",
      "........mrrm...sss......",
      ".......mrrrRm..sss......",
      "......mrrRrrRmmsss......",
      ".....mrrrRrrrRmsss......",
      "....mrrrRrrrRrRmmm......",
      "...mrrrrRrrrrRrrrRm.....",
      "..mrrrRrrrrrrrrrrrRm....",
      ".mssssssssssssssssssm...",
      "...tmmmmmmsmmmmmmmt.....",
      "...tmsLLsmtmsLLsmmt.....",
      "...tmsYYsmtmsYYsmmt.....",
      "...tmssssmtmssssmmt.....",
      "...tttttttttttttttt.....",
      "...tmmmsssssmmssmmt.....",
      "...tssmsRRRsmsLLsmt.....",
      "...tssmsRRRsmsYYsmt.....",
      "...tssmsRRRsmmssmmt.....",
      "...tttttttttttttttt.....",
    ],
    {
      s: "#36425d",
      m: "#696683",
      r: "#7d536d",
      R: "#594863",
      t: "#41455f",
      L: "#ffe3a7",
      Y: "#e69a71",
    },
  );
  const cloud = tile(
    [
      "............uuu...............",
      "..........uuuuuuvv............",
      "....uuu..uuuuuuvvvv...........",
      "...uuuuuuuuuuuvvvvvvuuu.......",
      ".uuuuuuvvvvvvvvvvvvvvvvuu.....",
      "vvvvvvvvvvvvvvvvvvvvvvvvvvv...",
      "......vvvvvvvvvvvvvv..vvvvvvvv",
    ],
    { u: "#ffdcc344", v: "#ffb9a42b" },
  );
  const moons = [true, false].map((crescent) =>
    tile(
      Array.from({ length: 29 }, (_, row) => {
        const y = row - 14;
        return Array.from({ length: 29 }, (_, col) => {
          const x = col - 14;
          if (x * x + y * y > 210 || (crescent && (x - 6) ** 2 + (y + 4) ** 2 < 160)) return ".";
          return x * x + y * y > 164 ? "Y" : "L";
        }).join("");
      }),
    ),
  );
  const wheel = document.createElement("canvas");
  wheel.width = wheel.height = 72;
  const w = wheel.getContext("2d")!;
  for (let y = -36; y < 36; y++)
    for (let x = -36; x < 36; x++) {
      const r = Math.hypot(x, y);
      const spoke = Math.abs(Math.sin(6 * Math.atan2(y, x))) * r;
      if (
        r < 7 ||
        (r > 25 && r < 29) ||
        (spoke < 8 && r < 34) ||
        (spoke < 23 && r >= 31 && r < 35)
      ) {
        w.fillStyle =
          r < 3
            ? "#efb16d"
            : r < 7
              ? "#72516a"
              : (r > 25 && r < 27) || r >= 33
                ? "#8a6576"
                : "#373952";
        w.fillRect(x + 36, y + 36, 1, 1);
      }
    }
  const fir = tile(
    [
      ".......s.......",
      "......ls.......",
      "......ggs......",
      ".....lgts......",
      "....lggtts.....",
      "......gts......",
      ".....lgtts.....",
      "....gggttss....",
      "...lgggtttss...",
      "..ggttttstsss..",
      "....lgggtts....",
      "...lgggtttss...",
      "..ggggttttsss..",
      ".gtggttttstsss.",
      "....lgtttts....",
      "...lgggtttss...",
      "..lggggttttss..",
      ".ggggttttttsss.",
      "ggtttststssssts",
      "......bws......",
      "......bws......",
      "......bws......",
    ],
    { s: "#22394b", t: "#28525a", g: "#3b7562", l: "#8aab62", b: "#965942", w: "#633844" },
  );
  return { fir, pine, house, cloud, wheel, moons, ridges: [ridge(false), ridge(true)] };
}

let cache: ReturnType<typeof scenery> | undefined;
// Screen-space parallax belongs to the distant village. These trees
// grow directly from turf and share the cap's exact transform.
export function grove(c: Pen, x: number, y: number, width: number, seed: number) {
  cache ??= scenery();
  const { fir } = cache;
  const edge = seed % 2 === 0 ? x + 26 : x + width - 26;
  for (let i = 0; i < 3; i++) {
    const h = 48 + ((seed + i * 83) % 77);
    const pos = edge + (i * 27 - 6) * (seed % 2 === 0 ? 1 : -1);
    c.drawImage(fir, Math.round(pos - h * 0.32), y - h + 2, Math.round(h * 0.64), h);
  }
}
export function sky(
  c: Pen,
  round: number,
  travel: number,
  layers: readonly { parallax: number }[],
  mill: number,
  bank: number,
  t: number,
) {
  const { a, e, f } = c.getTransform();
  const left = Math.floor(-e / a),
    right = Math.ceil((c.canvas.width - e) / a);
  const shiftY = Math.min(0, Math.round(((c.canvas.height / 2 - f) / a - 240) * 0.73));
  c.save();
  c.translate(0, shiftY);
  const top = Math.floor(-f / a) - shiftY;
  cache ??= scenery();
  const { pine, house, cloud, wheel, moons, ridges } = cache;
  c.imageSmoothingEnabled = false;
  const bands = [
    ["#202e56", "#344675", "#535f8e", "#817da4", "#b28ca6", "#f6bda2"],
    ["#333961", "#524879", "#775b88", "#a57193", "#d78e91", "#ffca95"],
    ["#414371", "#635583", "#926c93", "#c28190", "#f69c81", "#ffd493"],
    ["#555888", "#8b709e", "#bd8499", "#e19991", "#ffbc82", "#ffda95"],
    ["#617fad", "#888eb6", "#b19fbb", "#e1a9a6", "#ffbf8c", "#ffe3a6"],
    ["#5986b0", "#72a2c2", "#9abfd0", "#b8cfd0", "#efd3ae", "#ffdf9b"],
  ][round];
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  rect(left, top, right - left, Math.max(0, bank - top - shiftY), bands[0]);

  for (let j = 1; j < bands.length; j++) {
    const y = 14 + j * 44 + Math.round(shiftY * 0.3);
    rect(left, y, right - left, bank - y - shiftY, bands[j]);
    for (let k = 0; k < 3; k++) {
      rect(left, y - 12 + k * 4, right - left, 4, bands[j] + ["40", "80", "bf"][k]);
    }
  }
  const repeat = (width: number, layer: number, draw: (x: number, j: number) => void) => {
    const shift = Math.round((travel * layers[layer].parallax) / 2) * 2;
    for (let j = Math.floor((left - shift) / width) - 2; j * width + shift < right + width; j++)
      draw(j * width + shift, j);
  };
  c.save();
  c.translate(0, Math.round(shiftY * 0.3));
  repeat(4120, 3, (x) => {
    for (let i = 0; i < 130; i++) {
      const sx = x + ((i * 137) % 4120),
        sy = 6 + ((i * i * 51) % 150);
      rect(sx, sy, 2, 2, "#fff1cd");
      if (i % 8 === 1) {
        rect(sx - 2, sy, 6, 2, "#fff1cd");
        rect(sx, sy - 2, 2, 6, "#fff1cd");
      }
    }
    c.drawImage(moons[round < 3 ? 0 : 1], x + 650, 70, 58, 58);
  });
  repeat(487, 3, (x, j) => c.drawImage(cloud, x, 44 + Math.round(44 * Math.sin(j * 72)), 180, 32));
  c.restore();
  c.translate(0, -shiftY);
  for (let i = 0; i < 6; i++) {
    repeat(925, 3, (x, j) =>
      c.drawImage(
        cloud,
        x + ((i * 313) % 820),
        -2300 + i * 373 + Math.round(79 * Math.sin(j * 45 + i)),
        340,
        58,
      ),
    );
  }
  // Keep the peaks near the horizon at play scale. Continue the same
  // ridgeline down to the valley when the whole course is in view.
  for (const [i, ridge] of ridges.entries()) {
    repeat(1920, 3 - i, (x) => {
      const y = bank - 300 + Math.round(shiftY * (i === 0 ? 1.25 : 1.15));
      c.drawImage(ridge, x, y, 1920, 300);
      if (y + 300 < bank) c.drawImage(ridge, 0, 119, 640, 1, x, y + 300, 1920, bank - y - 300);
    });
  }
  // Distant wooded foothills give the lower gorge a second horizon.
  if (shiftY < -180) {
    c.globalAlpha = Math.min(1, (-shiftY - 180) / 380);
    repeat(1440, 2, (x) => c.drawImage(ridges[1], x, bank - 480, 1440, 480));
    c.globalAlpha = 1;
  }
  repeat(52, 2, (x, j) => {
    const h = 74 + Math.round(27 * Math.sin(j * 24));
    c.drawImage(pine, x, bank - h, 66, h);
  });
  repeat(78, 1, (x, j) => {
    if (x > 720 && x < mill - 320) {
      const h = 130 + Math.round(48 * Math.cos(j * 11));
      c.drawImage(pine, x - 36, bank - h, 124, h + 6);
    } else {
      const h = 100 + Math.round(25 * Math.sin(j * 31));
      c.drawImage(house, x, bank - h, 100, h);
    }
  });
  const origin = 24 + Math.round(travel * layers[1].parallax);
  c.drawImage(house, origin, bank - 222, 238, 224);
  for (const wx of [origin + 70, origin + 150]) {
    rect(wx, bank - 94, 4, 24, "#52455c");
    rect(wx - 12, bank - 84, 26, 4, "#52455c");
  }
  for (let n = 0; n < 7; n++) {
    const edge = origin + 30 + n * 10;
    rect(edge, bank - 118 - n * 10, 10, 4, "#a77c87");
    rect(origin + 160 - n * 10, bank - 118 - n * 10, 10, 4, "#684c65");
  }
  c.save();
  c.translate(origin + 192, bank - 76);
  c.rotate((Math.floor(t / 96) * Math.PI) / 144);
  c.drawImage(wheel, -80, -80, 160, 160);
  c.restore();
  c.restore();
}
