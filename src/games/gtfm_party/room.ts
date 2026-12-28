import Peer, { type DataConnection } from "peerjs";
import type { Action, Phase, State } from "./types.ts";
import { classes, itemClasses, parse } from "./words.ts";

const broker = (id?: string) => (id ? new Peer(id) : new Peer());
const address = (code: string) => `gtfm-party-v2-${code}`;
function record(x: unknown): x is Record<string, unknown> {
  return x !== null && typeof x === "object" && !Array.isArray(x);
}
function integer(x: unknown, min: number, max: number): x is number {
  return typeof x === "number" && Number.isInteger(x) && x >= min && x <= max;
}
function word(x: unknown): x is string {
  return typeof x === "string" && x.length <= 16 && !!parse(x);
}
function command(x: unknown): Action | null {
  if (!record(x)) return null;
  const { kind, cell, dir, word: w } = x;
  if (kind === "go" || kind === "undo") return { kind };
  if (kind === "move" && (dir === 1 || dir === -1 || dir === 13 || dir === -13))
    return { kind, dir };
  if (kind === "place" && integer(cell, 0, 90) && (w === "" || word(w)))
    return { kind, cell, word: w };
  return null;
}
function validLocks(used: unknown, stamps: State["stamps"], phase: string) {
  if (
    !Array.isArray(used) ||
    used.length > itemClasses.size ||
    !used.every((k) => itemClasses.has(k)) ||
    new Set(used).size !== used.length
  )
    return false;
  const seen = new Set();
  for (const { word } of stamps) {
    const committedSolid = phase !== "build" && phase !== "board" && parse(word) === "solid";
    for (const k of classes(word)) {
      if (seen.has(k) || used.includes(k) !== committedSolid) return false;
      seen.add(k);
    }
  }
  return true;
}
function snapshot(s: unknown): s is State {
  if (!record(s)) return false;
  const { turn, phase, left, scores, humans, start, end, delta, stamps, runners } = s;
  return (
    integer(turn, 0, 5) &&
    typeof phase === "string" &&
    ["board", "build", "ready", "race", "score", "final"].includes(phase) &&
    integer(left, 0, 350) &&
    integer(delta, -5, 6) &&
    integer(start, -1, 90) &&
    integer(end, -1, 90) &&
    Array.isArray(scores) &&
    scores.length === 6 &&
    scores.every((n) => integer(n, -5, 31)) &&
    Array.isArray(humans) &&
    humans.length === 6 &&
    humans.every((h) => typeof h === "boolean") &&
    Array.isArray(stamps) &&
    stamps.length <= itemClasses.size &&
    stamps.every((t) => record(t) && integer(t.cell, 0, 90) && word(t.word)) &&
    validLocks(s.usedClasses, stamps, phase) &&
    Array.isArray(runners) &&
    (runners.length === 6 || (!runners.length && (phase === "build" || phase === "board"))) &&
    runners.every(
      (r) =>
        record(r) &&
        integer(r.cell, 0, 90) &&
        integer(r.wait, 0, 6) &&
        typeof r.done === "boolean" &&
        (r.done ? integer(r.finishTick, 1, 200) : r.finishTick === undefined),
    )
  );
}

type Host = { code: string; start(): void; publish(s: State): void; close(): void };
type Guest = { seat: number; send(a: Action, s: State): void; close(): void };
const timeout = "Connection timed out. Try another network.";
export function host(
  onSeats: (humans: boolean[]) => void,
  onInput: (seat: number, a: Action, turn: number, phase: Phase) => void,
  onLost: (reason: string) => void,
  create = broker,
) {
  return new Promise<Host>((resolve, reject) => {
    let peer: Peer;
    let active = false,
      closed = false,
      started = false;
    let state: State | undefined;
    const releases = new Set<() => void>();
    const seats = new Map<number, DataConnection>();
    const report = () => onSeats(Array.from({ length: 6 }, (_, i) => i === 0 || seats.has(i)));
    const deadline = setTimeout(() => close(timeout), 17000);
    function close(reason?: string) {
      if (closed) return;
      closed = true;
      clearTimeout(deadline);
      seats.clear();
      for (const drop of releases) drop();
      peer?.destroy();
      if (reason) active ? onLost(reason) : reject(new Error(reason));
    }
    function accept(wire: DataConnection) {
      releases.add(drop);
      let seat = -1;
      let expiry = setTimeout(drop, 15000);
      function drop() {
        if (!releases.delete(drop)) return;
        clearTimeout(expiry);
        if (seats.get(seat) === wire) {
          seats.delete(seat);
          report();
        }
        wire.close();
      }
      wire.on("error", drop);
      wire.on("close", drop);
      wire.on("open", () => {
        if (closed || !releases.has(drop)) return wire.close();
        seat = [1, 2, 3, 4, 5].find((i) => !seats.has(i)) ?? -1;
        if (started || seat < 0) {
          wire.send({ reject: started ? "started" : "full" });
          return;
        }
        seats.set(seat, wire);
        wire.send({ seat });
        report();
      });
      wire.on("data", (data) => {
        if (seats.get(seat) !== wire) return;
        if (data === "ping") {
          clearTimeout(expiry);
          expiry = setTimeout(drop, 15000);
          wire.send("pong");
          return;
        }
        if (
          !started ||
          !state ||
          !record(data) ||
          data.turn !== state.turn ||
          data.phase !== state.phase ||
          state.left <= 0
        )
          return;
        const a = command(data.action);
        if (!a) return;
        if (a.kind === "move") {
          const runner = state.runners[seat];
          if (state.phase !== "race" || !runner || runner.done || runner.wait) return;
        } else if (state.phase !== "build" || seat !== state.turn) return;
        onInput(seat, a, state.turn, state.phase);
      });
    }
    function register(attempt: number) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) =>
        String.fromCharCode(65 + (n % 26)),
      ).join("");
      const current = create(address(code));
      peer = current;
      const fail = () => {
        if (peer === current) close("Room disconnected. Try hosting again.");
      };
      current.on("error", (error) => {
        if (closed || peer !== current) return;
        if (!active && error.type === "unavailable-id" && attempt < 4) {
          register(attempt + 1);
          current.destroy();
        } else if (!active || current.destroyed || current.disconnected) fail();
      });
      current.on("close", fail);
      current.on("disconnected", fail);
      current.on("connection", accept);
      current.on("open", () => {
        if (closed || peer !== current) return;
        active = true;
        report();
        clearTimeout(deadline);
        resolve({
          code,
          start() {
            started = true;
          },
          publish(s) {
            state = s;
            for (const wire of seats.values()) if (wire.open) wire.send({ state: s });
          },
          close: () => close(),
        });
      });
    }
    register(0);
  });
}

export function join(
  code: string,
  onState: (s: State) => void,
  onLost: (reason: string) => void,
  create = broker,
) {
  return new Promise<Guest>((resolve, reject) => {
    if (!/^[A-Z]{4}$/.test(code)) return reject(new Error("Enter four letters."));
    const peer = create();
    let active = false,
      closed = false;
    const deadline = setTimeout(() => close(timeout), 17000);
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    function close(reason?: string) {
      if (closed) return;
      closed = true;
      clearTimeout(deadline);
      clearInterval(heartbeat);
      peer.destroy();
      if (reason) active ? onLost(reason) : reject(new Error(reason));
    }
    const fail = () =>
      close(active ? "Host disconnected." : "Cannot reach room. Check code or network.");
    peer.on("error", fail);
    peer.on("close", fail);
    peer.on("disconnected", fail);
    peer.on("open", () => {
      if (closed) return;
      const wire = peer.connect(address(code), { reliable: true, serialization: "json" });
      wire.on("close", fail);
      wire.on("error", fail);
      wire.on("data", (data) => {
        if (closed) return;

        if (!record(data)) return;
        if (!active) {
          if (data.reject)
            return close(data.reject === "full" ? "Room full." : "Game already started.");
          if (!integer(data.seat, 1, 5)) return;
          active = true;
          clearTimeout(deadline);
          let last = Date.now();
          wire.on("data", () => {
            last = Date.now();
          });
          heartbeat = setInterval(() => {
            if (Date.now() - last >= 12000) return fail();
            if (wire.open) wire.send("ping");
          }, 2000);
          resolve({
            seat: data.seat,
            send(a, s) {
              const action = command(a);
              if (action && !closed && wire.open)
                wire.send({ turn: s.turn, phase: s.phase, action });
            },
            close: () => close(),
          });
        } else if (snapshot(data.state)) onState(data.state);
      });
    });
  });
}
