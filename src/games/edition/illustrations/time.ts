import { cutout } from "./cutout";

import { art } from "./motifs";

type Motif = keyof typeof art;
const scenes: Record<string, [Motif, Motif]> = {
  aging: ["sand", "leaf"],
  bday: ["gift", "cake"],
  birthdate: ["date", "cake"],
  brumation: ["snow", "sleep"],
  eta: ["train", "clock"],
  meanwhile: ["clock", "pause"],
  "o'clock": ["bell", "clock"],
  posterity: ["seed", "tree"],
  semester: ["book", "grid"],
  sixties: ["flower", "starry"],
  time: ["clock", "sand"],
  year: ["pages", "tree"],
  day: ["dawn", "sun"],
  week: ["grid", "sun"],
  month: ["grid", "moon"],
  today: ["date", "pin"],
  night: ["moon", "starry"],
  hour: ["sand", "clock"],
  date: ["pin", "date"],
  minute: ["watch", "clock"],
  weekend: ["ball", "palm"],
  morning: ["bell", "dawn"],
  period: ["flag", "sand"],
  tomorrow: ["forward", "dawn"],
  summer: ["sun", "palm"],
  yesterday: ["back", "dawn"],
  afternoon: ["sun", "clock"],
  future: ["starry", "forward"],
  evening: ["dawn", "moon"],
  age: ["cake", "sand"],
  decade: ["pages", "pages"],
  winter: ["snow", "tree"],
  moment: ["watch", "starry"],
  tonight: ["pin", "moon"],
  century: ["scroll", "pages"],
  holiday: ["palm", "gift"],
  generation: ["sprout", "tree"],
  season: ["flower", "leaf"],
  past: ["back", "scroll"],
  noon: ["clock", "sun"],
  lifetime: ["heart", "sand"],
  meantime: ["watch", "pause"],
  anniversary: ["rings", "heart"],
  calendar: ["grid", "pages"],
  birthday: ["cake", "gift"],
  schedule: ["grid", "clock"],
  timing: ["watch", "flag"],
  wait: ["pause", "sand"],
  delay: ["train", "stop"],
  while: ["play", "sand"],
  occasion: ["gift", "star"],
  end: ["flag", "stop"],
  event: ["date", "star"],
  history: ["scroll", "book"],
  beginning: ["play", "sprout"],
  phase: ["moon", "sun"],
  session: ["play", "clock"],
  waiting: ["pause", "watch"],
  old: ["scroll", "leaf"],
  duration: ["watch", "sand"],
  midterm: ["pen", "book"],
  deadline: ["bell", "flag"],
  midst: ["play", "pause"],
  autumn: ["tree", "leaf"],
  calender: ["pages", "grid"],
  expiration: ["date", "stop"],
  pause: ["pause", "clock"],
  preseason: ["grid", "ball"],
  retirement: ["hat", "palm"],
  timetable: ["grid", "train"],
  origination: ["seed", "sprout"],
  maturity: ["tree", "hat"],
  renaissance: ["pen", "crown"],
  succession: ["crown", "crown"],
  wartime: ["shield", "torch"],
};
// Two inset enamel dials. Keep the middle run of the belt and the name clear.
export function timeDials(
  c: CanvasRenderingContext2D,
  word: string,
  w: number,
  h: number,
  time: number,
) {
  if (!Object.hasOwn(scenes, word)) return;
  const size = Math.min(h * 0.95, w * 0.165);
  for (const [i, motif] of scenes[word].entries()) {
    const x = (i ? 1 : -1) * (w / 2 - size * 0.6);
    c.beginPath();
    c.arc(x, 0, size * 0.53, 0, Math.PI * 2);
    c.fillStyle = "#fff5d4";
    c.fill();
    c.strokeStyle = "#162d3a";
    c.lineWidth = 2;
    c.stroke();
    const swing = Math.sin(time / 380 + i * Math.PI);
    cutout(
      c,
      art[motif],
      x,
      0,
      size * (0.88 + 0.04 * swing),
      motif === "sand" ? Math.PI * Math.min(1, (time % 4000) / 600) : 0.07 * swing,
    );
    if (motif === "clock" || motif === "watch") {
      c.save();
      c.translate(x, motif === "watch" ? size * 0.06 : 0);
      c.rotate(time / 1000);
      c.fillStyle = "#e54539";
      c.fillRect(-1, -size * 0.31, 2, size * 0.34);
      c.restore();
    }
  }
}
