import { preferences } from "../../ui/settings/store";

// Chibinauts team, Guide effects from 0dc15b99. See art/README.md.
// Initial Hz, release seconds, final Hz, optional delay seconds.
const cues = {
  print: [
    [700, 0.026, 305],
    [175, 0.096, 41, 0.036],
    [890, 0.052, 680, 0.074],
  ],
  log: [
    [131, 0.11, 70],
    [98, 0.17, 39, 0.08],
  ],
} as const;
type Cue = keyof typeof cues;

let audio: AudioContext | undefined;
let muted = false;
const last = new Map<Cue, number>();
let playing = 0;

function stop() {
  const active = audio;
  audio = undefined;
  playing = 0;
  void active?.close().catch(() => {});
}

export function mute(value: boolean) {
  muted = value;
  if (muted) stop();
}

export async function cue(kind: Cue, status?: HTMLElement) {
  const { master, effects, mute, captions } = preferences.original;
  const label = captions ? (kind === "log" ? "Log clunks" : "Cork prints") : "";
  if (status && status.textContent !== label) status.textContent = label;
  if (
    muted ||
    mute ||
    !master ||
    !effects ||
    document.hidden ||
    !navigator.userActivation?.isActive
  )
    return;
  const now = performance.now();
  if (now < (last.get(kind) ?? 0)) return;
  last.set(kind, now + 140);
  let context: AudioContext | undefined;
  try {
    audio ??= new AudioContext();
    context = audio;
    await context.resume();
    if (context !== audio) return;
    if (context.state !== "running" || document.hidden) return stop();
    const start = context.currentTime;
    for (const [from, duration, to, offset = 0] of cues[kind]) {
      const t = start + offset;
      const osc = context.createOscillator();
      const amp = context.createGain();
      osc.type = from > 630 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + duration);
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(0.073 * master * effects, t + 0.004);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(amp).connect(context.destination);
      playing++;
      osc.onended = () => {
        osc.disconnect();
        amp.disconnect();
        if (audio === context && --playing === 0) stop();
      };
      osc.start(t);
      osc.stop(t + duration + 0.005);
    }
  } catch {
    if (audio === context) stop();
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", stop);
  document.addEventListener("soundSettingsApplied", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
}
