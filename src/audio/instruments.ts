import type { Instrument, Material } from "../games/edition/words";
import { type Preferences, preferences } from "../ui/settings/store";

type Cue = Instrument | "start";
const voices: Record<Cue, [OscillatorType, number[], number]> = {
  start: ["triangle", [330, 494, 587, 740, 659], 0.26],
  bell: ["sine", [784, 1175], 0.42],
  gong: ["sine", [147, 227, 304], 0.62],
  drum: ["triangle", [132, 98], 0.115],
  keys: ["triangle", [330, 415, 494], 0.28],
  strings: ["triangle", [294, 440, 587], 0.32],
  horn: ["sawtooth", [220, 294], 0.19],
  flute: ["sine", [659, 880], 0.27],
  speaker: ["triangle", [392, 523, 659], 0.22],
  alarm: ["square", [494, 740, 494], 0.11],
};

// Each preview or game owns its context. A late resume cannot revive a closed session.
export function soundPlayer() {
  let audio: AudioContext | undefined;
  let buses: { music: GainNode; effects: GainNode } | undefined;
  let pending: Promise<boolean> | undefined;

  function mix({ master, music: score, effects: fx, mute }: Preferences) {
    if (!buses) return;
    buses.music.gain.value = mute ? 0 : master * score;
    buses.effects.gain.value = mute ? 0 : master * fx;
  }
  function close() {
    if (!audio) return;
    const old = audio;
    audio = undefined;
    pending = undefined;
    buses?.music.disconnect();
    buses?.effects.disconnect();
    buses = undefined;
    void old.close().catch(() => {});
  }
  function enable(settings: Preferences) {
    if (document.hidden || settings.mute || !settings.master) return Promise.resolve(false);
    if (pending) return pending;
    try {
      if (!audio) {
        audio = new AudioContext();
        buses = { music: audio.createGain(), effects: audio.createGain() };
        buses.music.connect(audio.destination);
        buses.effects.connect(audio.destination);
      }
      mix(settings);
      const request = audio;
      pending = request
        .resume()
        .catch(() => false)
        .then((result) => {
          if (request !== audio) return false;
          pending = undefined;
          if (result !== false && request.state === "running" && !document.hidden) return true;
          close();
          return false;
        });
      return pending;
    } catch {
      close();
      return Promise.resolve(false);
    }
  }
  function play(voice: Cue, material?: Material) {
    if (!audio || !buses || pending || audio.state !== "running" || document.hidden) return;
    const output = voice === "start" ? buses.music : buses.effects;
    if (!output.gain.value) return;
    const [wave, notes, duration] = voices[voice];

    const decay = duration * (material === "fabric" ? 0.36 : material === "wood" ? 0.75 : 1);
    for (const [i, pitch] of notes.entries()) {
      const start = audio.currentTime + i * (voice === "gong" ? 0.003 : 0.085);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(pitch, start);
      if (voice === "drum") osc.frequency.exponentialRampToValueAtTime(46, start + decay);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(
        wave === "square" || wave === "sawtooth" ? 0.024 : 0.065,
        start + 0.01,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
      osc.connect(gain).connect(output);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(start);
      osc.stop(start + decay + 0.01);
    }
  }
  return { enable, play, mix, close };
}

export function instruments(button: HTMLButtonElement) {
  const player = soundPlayer();
  const caption = document.createElement("span");
  caption.id = "soundCaption";
  caption.setAttribute("aria-live", "polite");
  (button.closest("main") ?? document.body).append(caption);
  const last = new Map<Cue, number>();
  let timer = 0;
  let enabled = false;
  let optedOut = false;
  let request = 0;

  function cue(voice: Cue, material?: Material) {
    const now = performance.now();
    if (events.signal.aborted || document.hidden || now < (last.get(voice) ?? 0)) return;
    last.set(voice, now + 180);
    if (preferences.original.captions || voice === "alarm") {
      const start = voice === "start";
      const label = start ? "Race started" : voice[0].toUpperCase() + voice.slice(1);
      // Keep the start and warnings readable over simultaneous instrument cues.
      const signal = start || voice === "alarm";
      if (signal || !caption.dataset.signal) {
        caption.dataset.signal = signal ? label : "";
        caption.textContent = label;
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          caption.textContent = "";
          delete caption.dataset.signal;
        }, 1500);
      }
    }
    if (enabled) player.play(voice, material);
  }
  function state(on: boolean) {
    enabled = on;
    const { mute, master } = preferences.original;
    button.disabled = mute || !master;
    button.textContent = button.disabled ? "Muted" : on ? "Sound on" : "Sound off";
    button.title = button.disabled ? "Muted in Settings" : "";
    button.setAttribute("aria-pressed", String(on));
  }
  function stop() {
    request++;
    player.close();
    state(false);
    last.clear();
    clearTimeout(timer);
    caption.textContent = "";
    delete caption.dataset.signal;
  }
  async function enable(sample: boolean) {
    const settings = preferences.original;
    if (settings.mute || !settings.master) return;
    const token = ++request;
    const ok = await player.enable(settings);
    if (token !== request) return;
    state(ok);
    if (!ok) optedOut = true;
    if (ok && sample) cue("bell");
  }
  button.hidden = typeof AudioContext === "undefined";
  state(false);
  button.onclick = (event) => {
    if (!event.isTrusted) return;
    optedOut = enabled;
    if (enabled) stop();
    else void enable(true);
  };
  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  function activate(event: Event) {
    if (!event.isTrusted || enabled || optedOut || !(event.target instanceof Element)) return;
    if (
      event.target.closest("#raceRoom form button, #startRoom, main.race-active") &&
      !button.contains(event.target)
    )
      void enable(false);
  }
  document.addEventListener("soundSettingsApplied", stop, options);
  document.addEventListener("click", activate, options);
  document.addEventListener("keydown", activate, options);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) stop();
    },
    options,
  );
  function dispose() {
    stop();
    events.abort();
    button.onclick = null;
    caption.remove();
  }
  window.addEventListener(
    "pagehide",
    (event) => {
      if (event.persisted) stop();
      else dispose();
    },
    options,
  );
  return Object.assign(cue, { startRace: () => cue("start"), dispose });
}
