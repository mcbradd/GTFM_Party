// Runs inside the browser. Each player has an independent window, game and physics world.
export function prepare(task) {
  const guest = document.querySelector("#peer")?.contentWindow;
  const peers = guest ? [window, guest] : [window];
  const seats = task.humans;
  const race = () => qa.state().phase;
  const copy = (from, to) => {
    for (const p of from.qa.wire.splice(0)) {
      if (!to) continue;
      if (p[0] === "finish") {
        const a = from.qa.trace,
          b = to.qa.trace;
        if (JSON.stringify(a) !== JSON.stringify(b)) {
          let i = 0;
          while (i < Math.min(a.length, b.length) && JSON.stringify(a[i]) === JSON.stringify(b[i]))
            ++i;
          throw Error(
            "Replay diverged before result at " + i + ": " + JSON.stringify([a[i], b[i]]),
          );
        }
        to.qa.checked = a.length;
      }
      to.qa.receive(from.qa.test.seat, p);
    }
  };
  function wire() {
    copy(window, guest);
    if (guest) {
      copy(guest, window);
      copy(window, guest);
    }
  }
  function frame(dt, draw = true) {
    const now = qa.now + dt;
    for (const w of peers) w.qa.now = now;
    if (guest && draw) guest.qa.frame(now);
    wire();
    qa.frame(now);
    wire();
  }
  for (const [j, w] of peers.entries()) {
    const q = w.qa;
    q.test = { ...task, seat: seats[j] ?? 0 };
    q.join(q.test);
  }
  function start() {
    if (race() === "result") {
      document.querySelector("#go").click();
      wire();
    }
    for (const w of peers) {
      const q = w.qa;
      q.trace = [];
      q.draws = [];
      q.replies = [];
      q.keys = 0;
      q.goals = [];
      q.inputs = [];
      q.beforeAssignment = undefined;
      q.checked = 0;
      q.open();
    }
    wire();
    if (race() !== "ready") throw Error("Expected ready, saw " + race());
    for (let i = 0; i < 150 && race() === "ready"; i++) frame(1000 / 60);
    if (race() !== "race") throw Error("Missing GO");
    for (const w of peers) w.qa.zero = qa.now;
  }
  function press(w, mask) {
    const q = w.qa;
    const codes = ["KeyA", "KeyD", "KeyW", "KeyS", "KeyE", "KeyF", "KeyQ", "KeyR"];
    const t = q.state().ticks;
    const field = w.document.querySelector("#crossing input");
    if (mask === q.keys) return;
    if (q.keys & 256) field.blur();
    codes.forEach((code, k) => {
      if ((mask ^ q.keys) & (1 << k)) {
        const event = new w.KeyboardEvent(mask & (1 << k) ? "keydown" : "keyup", {
          code,
          bubbles: true,
        });
        Object.defineProperty(event, "timeStamp", { value: q.zero + (t * 1000) / 120 + 0.001 });
        w.dispatchEvent(event);
      }
    });
    if (mask & 256) field.focus();
    q.keys = mask;
    q.inputs.push([t, mask]);
  }
  function build(w, word) {
    const field = w.document.querySelector("#crossing input");
    const form = w.document.querySelector("#crossing");
    field.value = word;
    field.dispatchEvent(new w.Event("input", { bubbles: true }));
    form.requestSubmit();
    w.qa.inputs.push([w.qa.state().ticks, word, w.qa.state().info]);
  }
  function step() {
    const tick = qa.state().ticks;
    for (const w of peers) {
      const q = w.qa;
      const { goal, hidden, maker, ticks } = q.state();
      if (!hidden && goal !== q.goals.at(-1)?.[1]) q.goals.push([ticks, goal]);
      const seat = q.test.seat;
      if (!seats.length) continue;
      const rec = task.reference[maker]?.[seat] ?? { moves: {}, words: {} };
      const order = rec.words[tick];
      if (order && !(q.reader && maker === task.maker && ticks >= q.reader.at)) build(w, order);
      if (task.interrupt?.[maker]?.[seat]?.[tick]) build(w, task.interrupt[maker][seat][tick]);
      const reader = q.reader;
      if (reader && maker === task.maker && ticks >= reader.at) {
        const { mask, word } = reader.decide(goal, ticks);
        press(w, mask);
        if (word) build(w, word);
      } else if (rec.moves[tick + 10] !== undefined) press(w, rec.moves[tick + 10]);
    }
    const n = seats.length ? 1 : 6;
    frame(qa.zero + ((tick + n) * 1000) / 120 + 0.01 - qa.now, !guest || tick % 3 === 0);
    if (qa.state().ticks <= tick) throw Error("No host step at " + tick);
  }
  function run(limit = 20000) {
    while (race() === "race" && qa.state().ticks < limit) step();
  }
  function result() {
    const { ticks, maker, hash, totals } = qa.state();
    const q = guest?.qa;
    return {
      ticks,
      maker,
      hash,
      totals,
      draws: qa.draws,
      replies: qa.replies,
      finish: qa.beforeResult,
      preOverride: q?.beforeAssignment,
      compared: q?.checked,
      history: peers.map((w) => ({ inputs: w.qa.inputs, goals: w.qa.goals })),
    };
  }
  Object.assign(qa, { start, run, step, result, guest: guest?.qa, build, press });
}
