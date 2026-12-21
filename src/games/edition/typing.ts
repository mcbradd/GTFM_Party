// Dhakal et al., CHI 2018, Table 3 and error-correction behaviour.
// https://userinterfaces.aalto.fi/136Mkeystrokes/resources/chi-18-analysis.pdf
export function typingSpeed(random: () => number) {
  // Box–Muller, rejecting extreme samples rather than pooling them at the ends.
  for (;;) {
    const z = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    const wpm = 51.56 + 20.2 * z;
    if (wpm >= 12 && wpm <= 120) return wpm;
  }
}

export function typingTime(text: string, wpm: number, random: () => number) {
  // A slip adds one incorrect key and a backspace. Calibrate to 6.3% of
  // keys being corrections. Net WPM already includes those extra keys.
  const slip = 0.063 / (1 - 2 * 0.063);
  let corrections = 0;
  for (const _ of text) if (random() < slip) corrections++;
  const keys = text.length + 2 * corrections + 1; // Enter submits the corrected draft.
  return { corrections, seconds: (keys * 60) / (5 * wpm * (1 + 2 * slip)) };
}
