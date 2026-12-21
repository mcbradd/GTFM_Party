import { CANVAS, Game, Scene } from "phaser";
import { randomSource } from "../core/random";
import { paint } from "./landscape";

class Title extends Scene {
  create() {
    const { width: w, height: h } = this.scale;
    const sky = this.textures.createCanvas("sky", w, h);
    if (!sky) throw Error("Canvas unavailable");
    paint(sky.context, w, h);
    sky.refresh();
    this.add.image(0, 0, "sky").setOrigin(0);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const random = randomSource(7);
      for (let i = 0; i < 26; i++) {
        const x = w / 2 + (random() - 0.5) * h * 0.16;
        const y = h * (0.68 + random() * 0.15);
        const spark = this.add.rectangle(x, y, 1, 2, 0xbffffb);
        this.tweens.add({
          targets: spark,
          y: h * 0.64,
          x: w / 2 + (x - w / 2) * 0.5,
          alpha: 0,
          duration: 900 + random() * 1700,
          repeat: -1,
        });
      }
    }
    document.body.dataset.scene = "ready";
  }
}
export function mount() {
  const host = document.getElementById("world") as HTMLElement;
  function start() {
    const height = 720;
    return new Game({
      type: CANVAS,
      parent: host,
      width: Math.round((height * host.clientWidth) / host.clientHeight),
      height,
      scene: Title,
      audio: { noAudio: true },
      banner: false,
    });
  }
  let game = start();
  let timer = 0;
  const resize = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (game.scale.width === Math.round((720 * host.clientWidth) / host.clientHeight)) return;
      // Phaser completes destruction on its next frame. Detach before remounting.
      game.canvas.remove();
      game.destroy(true);
      game = start();
    }, 150);
  });
  resize.observe(host);
}
