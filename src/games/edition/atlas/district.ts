import { fingerprint } from "../contracts/bytes.ts";
import { quickWindow } from "../online/admission.ts";
import { type Board, chairs } from "./estuary.ts";
import type { Receipt } from "./field.ts";
import { type Frame, type Result, type Ride, type Run, replayRows, rideStream } from "./ride.ts";

export type RideView = {
  invite: (r: Ride, go: () => void) => void;
  votes: (n: number) => void;
  make: (r: Ride, move: (x: number | null | "go") => void) => void;
  update: () => void;
  clock: (seconds: number) => void;
  count: (f: Frame, at: number) => void;
  input: () => number;
  paint: (f: Frame) => void;
  result: (v: Result) => void;
  close: () => void;
};
type Room = {
  seat: number;
  time: () => number;
  send: (msg: unknown[]) => boolean;
  fail: (msg: string) => void;
  next: (b: Board, at: number) => void;
  view: RideView;
};
const bad = () => {
  throw Error("Different crossing");
};
const integer = (x: unknown): x is number =>
  typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
const mask = 63;

// All commands are scoped to the current board turn and the frozen room.
// Reliable ordered channels carry input edges to the host and sealed rows
// back to each simulator. A score only commits after six equal digests.
export function district(ride: Ride, room: Room) {
  const { seat, time, view } = room,
    host = seat === 0;
  const turn = ride.board.contest;
  let phase: "invite" | "opening" | "make" | "launch" | "count" | "run" | "check" | "result" =
    "invite";
  let votes = 0,
    loaded = 0,
    ready = false,
    stopped = false;
  let makeAt = 0,
    runAt = 0,
    deadline = Infinity,
    serial = 0;
  let makeWindow: ReturnType<typeof quickWindow>;
  let run: Run | undefined,
    frame: Frame | undefined,
    stream: ReturnType<typeof rideStream> | undefined;
  let sent = -1,
    previous = -1,
    closing = false;
  let digest = "",
    verdict: Result | undefined;
  const checks = new Map<number, string>();
  function close() {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    run?.dispose();
    view.close();
  }
  function fail() {
    if (!stopped) room.fail("The six crossings could not be verified. This turn was not scored.");
  }
  function send(...args: unknown[]) {
    if (!room.send(["cross", turn, ...args])) bad();
  }
  function submit(...args: unknown[]) {
    if (stopped) return;
    try {
      if (host) accept(0, args);
      else send(...args);
    } catch {
      fail();
    }
  }
  function invite() {
    view.invite(ride, () => {
      if (ready || stopped || phase !== "invite") return;
      ready = true;
      submit("ready", ride.receipt);
    });
  }
  function confirm(i: number, r: Receipt) {
    if (phase !== "invite" || !ride.confirm(i, r)) bad();
    votes |= 1 << i;
    view.votes(ride.confirmed);
  }
  async function open() {
    if (!ready || votes !== mask || phase !== "invite") return bad();
    phase = "opening";
    deadline = time() + 12000;
    await ride.open();
    if (!stopped) submit("loaded", phase);
  }
  function make(at: number) {
    if (phase !== "opening" || !integer(at)) bad();
    phase = "make";
    makeAt = at;
    deadline = at + 40000;
    makeWindow = quickWindow("make", at);
    view.make(ride, (x) => {
      if (phase !== "make" || seat !== ride.maker || closing) return;
      const t = makeWindow?.sample(time());
      if (t !== undefined) submit("edit", serial, t, x);
    });
  }
  function apply(n: number, x: number | null) {
    if (phase !== "make" || n !== serial || !ride.edit(ride.maker, x)) bad();
    serial++;
    view.update();
  }
  async function launch(n: number) {
    if (phase !== "make" || n !== serial) return bad();
    phase = "launch";
    deadline = time() + 12000;
    run = await ride.launch();
    if (stopped) {
      run.dispose();
      return;
    }
    frame = run.read();
    if (frame.tick || frame.ticks.some((t) => t !== null)) return bad();
    submit("loaded", phase);
  }
  function go() {
    if (phase !== "make") return;
    closing = true;
    send("go", serial);
    void launch(serial).catch(fail);
  }
  function count(at: number) {
    if (phase !== "launch" || !frame || !integer(at)) return bad();
    phase = "count";
    runAt = at;
    deadline = at + 53000;
    stream = rideStream(at);
    view.count(frame, at);
  }
  function accept(i: number, p: unknown[]) {
    const [kind, x, y, z] = p;
    if (!host || !chairs.includes(i)) return;
    if (kind === "ready" && phase === "invite" && !(votes & (1 << i)) && p.length === 2) {
      confirm(i, x as Receipt);
      send("voted", i, x);
      if (votes === mask) void open().catch(fail);
    } else if (
      kind === "loaded" &&
      p.length === 2 &&
      x === phase &&
      (phase === "opening" || phase === "launch")
    ) {
      loaded |= 1 << i;
      if (loaded !== mask) return;
      loaded = 0;
      if (phase === "opening") {
        const at = Math.ceil(time() + 350);
        send("make", at);
        make(at);
      } else {
        const at = Math.ceil(time() + 1500);
        send("count", at);
        count(at);
      }
    } else if (
      kind === "edit" &&
      phase === "make" &&
      i === ride.maker &&
      x === serial &&
      integer(y) &&
      p.length === 4 &&
      makeWindow?.admit(i, y, time()) === "admit"
    ) {
      if (z === "go") go();
      else if ((z === null || integer(z)) && ride.edit(i, z)) {
        send("moved", serial++, z);
        view.update();
      }
    } else if (
      kind === "input" &&
      phase === "run" &&
      p.length === 3 &&
      integer(x) &&
      integer(y) &&
      y < 12
    ) {
      stream?.accept(i, x, y, time());
    } else if (
      kind === "end" &&
      phase === "check" &&
      p.length === 2 &&
      typeof x === "string" &&
      x.length === 64 &&
      !checks.has(i)
    ) {
      checks.set(i, x);
      if (checks.size !== 6) return;
      if (!digest || !chairs.every((j) => checks.get(j) === digest)) bad();
      const next = Math.ceil(time() + 5200);
      send("result", digest, next);
      settle(digest, next);
    }
  }
  function receive(i: number, p: unknown[]) {
    if (stopped || p[0] !== "cross" || p[1] !== turn) return;
    if (host) return accept(i, p.slice(2));
    if (i !== 0) return;
    const [, , kind, x, y] = p;
    if (kind === "voted" && p.length === 5 && integer(x)) {
      confirm(x, y as Receipt);
      if (votes === mask) void open().catch(fail);
    } else if (kind === "make" && p.length === 4 && integer(x)) make(x);
    else if (kind === "moved" && p.length === 5 && integer(x) && (y === null || integer(y)))
      apply(x, y);
    else if (kind === "go" && p.length === 4 && integer(x)) void launch(x).catch(fail);
    else if (kind === "count" && p.length === 4 && integer(x)) count(x);
    else if (
      kind === "rows" &&
      p.length === 5 &&
      integer(x) &&
      Array.isArray(y) &&
      run &&
      frame &&
      (phase === "count" || phase === "run")
    ) {
      phase = "run";
      frame = replayRows(run, frame, x, y);
      paint(frame);
    } else if (kind === "result" && p.length === 5 && typeof x === "string" && integer(y))
      settle(x, y);
    else bad();
  }
  function settle(value: string, next: number) {
    if (
      !digest ||
      value !== digest ||
      !verdict?.next ||
      phase !== "check" ||
      next < time() ||
      next > time() + 6000
    )
      return bad();
    phase = "result";
    view.result(verdict);
    deadline = next;
  }
  function paint(f: Frame) {
    view.paint(f);
    if (!f.closed) return;
    phase = "check";
    deadline = time() + 12000;
    verdict = run?.result();
    if (!verdict?.next) return bad();
    void fingerprint({ receipt: ride.receipt, socket: Math.round((ride.socket ?? 0) * 4), verdict })
      .then((value) => {
        if (stopped) return;
        digest = value;
        submit("end", value);
      })
      .catch(fail);
  }
  function step() {
    if (stopped) return;
    const at = time();
    if (phase === "result" && at >= deadline) {
      if (!verdict?.next) return bad();
      const b = verdict.next;
      close();
      room.next(b, deadline + 1200);
      return;
    }
    if (at > deadline) return bad();
    if (phase === "make") {
      view.clock(Math.min(36, Math.max(0, Math.ceil((makeAt + 36000 - at) / 1000))));
      if (host && makeWindow?.seal(2159, at)) go();
      return;
    }
    if (phase === "count" && at >= runAt) phase = "run";
    if (phase !== "run" || !stream || !run || !frame) return;
    const tick = stream.sample(at);
    if (tick !== undefined && tick > sent) {
      const code = view.input();
      // Refresh on a held command so a delayed edge does not stick.
      if (previous !== code || tick - sent >= 5) {
        submit("input", tick, code);
        previous = code;
        sent = tick;
      }
    }
    if (!host) return;
    const first = frame.tick,
      rows: number[][] = [];
    while (!frame.closed && rows.length < 12) {
      const row = stream.take(at);
      if (!row) break;
      frame = replayRows(run, frame, frame.tick, [row]);
      rows.push(row);
    }
    if (rows.length) {
      send("rows", first, rows);
      paint(frame);
    }
  }
  const timer = window.setInterval(() => {
    try {
      step();
    } catch {
      fail();
    }
  }, 16);
  invite();
  return { receive, close };
}
