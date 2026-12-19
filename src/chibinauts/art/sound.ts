let audio: AudioContext | undefined;
let muted = false;
let priorityUntil = 0;
const last = new Map<string, number>();
// Frequency, release, final pitch, delay. One envelope per independent mechanical contact.
type Note = [number, number, number?, number?];
const cues: Record<string, Note[]> = {
  jump: [[260, 0.13, 610]],
  print: [
    [700, 0.026, 305],
    [175, 0.096, 41, 0.036],
    [890, 0.052, 680, 0.074],
  ],
  win: [
    [392, 0.26],
    [523, 0.27, 523, 0.11],
    [659, 0.3, 659, 0.22],
    [784, 0.47, 784, 0.33],
  ],
  finish: [
    [659, 0.22],
    [988, 0.34, 988, 0.1],
  ],
  hit: [
    [172, 0.14, 50],
    [116, 0.16, 80, 0.05],
  ],
  grab: [[340, 0.071, 520]],
  bell: [
    [784, 0.49],
    [1177, 0.43, 1177, 0.015],
  ],
  tick: [[1109, 0.11, 940]],
  go: [
    [784, 0.3],
    [1568, 0.24],
  ],
  chain: [
    [1864, 0.06, 790],
    [1470, 0.11, 660, 0.07],
    [875, 0.15, 220, 0.16],
  ],
  click: [[580, 0.044, 260]],
  wake: [
    [480, 0.1, 780],
    [650, 0.12, 940, 0.075],
  ],
  pin: [
    [1661, 0.092, 1720],
    [1046, 0.13, 1200, 0.048],
  ],
  splash: [
    [560, 0.085, 155],
    [329, 0.1, 116, 0.03],
    [620, 0.15, 198, 0.075],
    [280, 0.2, 80, 0.1],
  ],
  error: [
    [220, 0.13, 165],
    [185, 0.2, 124, 0.1],
  ],
  launch: [[287, 0.24, 820]],
  log: [
    [131, 0.11, 70],
    [98, 0.17, 39, 0.08],
  ],
};
export function mute(value: boolean) {
  muted = value;
  if (value) {
    void audio?.close().catch(() => {});
    audio = undefined;
    last.clear();
    priorityUntil = 0;
  }
}
export function cue(kind: string) {
  if (muted || typeof AudioContext === "undefined" || document.hidden) return;
  if (!audio && !navigator.userActivation?.hasBeenActive) return;
  try {
    audio ??= new AudioContext();
    const ac = audio;
    if (ac.state === "suspended") void ac.resume().catch(() => {});
    const now = ac.currentTime;
    const priority = ["tick", "go", "win", "error"].includes(kind);
    if (now < (last.get(kind) ?? 0) || (!priority && now < priorityUntil)) return;
    if (priority) priorityUntil = now + 0.18;
    last.set(kind, now + 0.14);
    for (const [start, dur, end = start, offset = 0] of cues[kind] ?? cues.click) {
      const t = now + offset;
      const osc = ac.createOscillator(),
        amp = ac.createGain();
      osc.type = start > 630 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(start, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + dur);
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(priority ? 0.125 : 0.073, t + 0.004);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(amp).connect(ac.destination);
      osc.onended = () => {
        osc.disconnect();
        amp.disconnect();
      };
      osc.start(t);
      osc.stop(t + dur + 0.005);
    }
  } catch {
    mute(true);
  }
}
if (typeof window !== "undefined")
  window.addEventListener("pagehide", () => {
    const wasMuted = muted;
    mute(true);
    muted = wasMuted;
  });
