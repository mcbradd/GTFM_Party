const melodies = {
  place: [440, 660],
  ready: [392, 523],
  go: [523, 784, 1047],
  finish: [784, 659, 1047],
  score: [392, 494, 587, 784],
  win: [523, 659, 784, 1047],
  error: [220, 165],
};

let context: AudioContext | undefined;
const active = new Map<OscillatorNode, GainNode>();

export function cue(name: keyof typeof melodies, enabled: boolean): void {
  if (!enabled) {
    silence();
    return;
  }
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  const audio = context;
  void audio.resume().catch(() => {
    if (context === audio) silence();
  });
  const time = audio.currentTime;
  melodies[name].forEach((frequency, index) => {
    const start = time + index * 0.075;
    const note = audio.createOscillator();
    const gain = audio.createGain();
    note.type = name === "error" ? "sine" : "triangle";
    note.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.075, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
    note.connect(gain).connect(audio.destination);
    active.set(note, gain);
    note.onended = () => {
      note.disconnect();
      gain.disconnect();
      active.delete(note);
    };
    note.start(start);
    note.stop(start + 0.15);
  });
}

export function silence(): void {
  for (const [note, gain] of active) {
    note.onended = null;
    note.disconnect();
    gain.disconnect();
    note.stop();
  }
  active.clear();
  const audio = context;
  context = undefined;
  void audio?.close().catch(() => {});
}
