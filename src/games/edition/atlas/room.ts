import { boardControls } from "../../../ui/boardControls.ts";
import { bindGamepad } from "../../../ui/input/gamepad.ts";
import { roomCode } from "../../../ui/join.ts";
import { guardRoomExit } from "../../../ui/roomExit.ts";
import { quickWindow } from "../online/admission.ts";
import { type QuickPeersView, quickPeers } from "../online/quickPeers.ts";
import type { PartyOptions } from "../product.ts";
import { openingBoard } from "./estuary.ts";
import { isPace, journeyFrame, type Pace } from "./journey.ts";
import { openOrders } from "./orders.ts";
import { orderWitness } from "./witness.ts";

declare const __BUILD__: { sha: string; upstream?: string };
type Authority = Awaited<ReturnType<typeof openOrders>>;
type Request = Parameters<Authority["lock"]>[1];
type Arrival = NonNullable<ReturnType<Authority["reveal"]>>;
const now = () => performance.now();

// First simultaneous Orders, ending at Arrival until the physical field is
// qualified. Reuse membership and heartbeat handling, with a separate build
// identity so an existing Quick invitation cannot enter the wrong protocol.
export function estuaryRoom(adapter: PartyOptions) {
  const root = document.createElement("main");
  root.id = "estuary";
  root.dataset.build = __BUILD__.sha;
  document.body.replaceChildren(root);
  document.body.hidden = false;
  const home = new URL("?", location.href).href;
  const board = openingBoard(18);
  let pace: Pace | undefined;
  let frame: number | undefined;
  let peers: ReturnType<typeof quickPeers> | undefined;
  let room: QuickPeersView | undefined;
  let exit: ReturnType<typeof guardRoomExit> | undefined;
  let authority: Authority | undefined;
  let closed = false,
    started = false,
    arrived = false;
  let start = 0,
    offset = 0,
    fastest = Infinity;
  let pulse: number | undefined;
  let clock: ReturnType<typeof quickWindow>;
  let request: Request | undefined;
  const witness = orderWitness();
  let id = 0;
  const sent = new Map<number, number>();
  function close() {
    closed = true;
    clearInterval(pulse);
    if (frame !== undefined) cancelAnimationFrame(frame);
    exit?.dispose();
    peers?.close();
  }
  function leave() {
    close();
    location.href = home;
  }
  function fail(message: string) {
    if (closed || arrived) return;
    close();
    view.failure(message);
  }
  function stop() {
    if (!closed && !arrived && exit) exit.ask();
    else leave();
  }
  const view = boardControls(root, adapter, board, {
    stop,
    connect,
    ready: () => pace && peers?.ready(),
    begin: () => peers?.start(),
    lock(path, offer) {
      if (
        !authority ||
        !room ||
        room.seat === null ||
        request ||
        witness.confirmed() ||
        closed ||
        arrived
      )
        return;
      const tick = clock?.sample(now() + offset);
      const plan = authority.prepare(room.seat, path, offer);
      if (!plan || tick === undefined) return;
      request = { id: ++id, tick, plan };
      view.notice("Waiting for the host…", true);
      if (room.host) accept(0, 1, request);
      else if (!peers?.send(["lock", request])) fail("Your route could not reach the host.");
    },
  });
  bindGamepad(undefined, undefined, view.pad);
  function updateSeals(mask: unknown) {
    view.seals(witness.record(mask));
  }
  function receipt(reply: ReturnType<Authority["lock"]>) {
    if (!request || request.id !== reply.id) return;
    witness.receipt(request, reply);
    if (reply.reason === "sealed") {
      view.notice(`Locked · ${reply.reserved} Fare reserved`, true);
    } else
      view.notice(
        reply.reason === "offer"
          ? "Service unavailable. Choose travel only and lock again."
          : "Trip refused. Review your route.",
        false,
      );
    request = undefined;
  }
  function accept(seat: number, membership: number, data: Request) {
    if (!authority || !room?.host || room.controllers[seat] !== membership || closed || arrived)
      return;
    const result = authority.lock(seat, data, now());
    if (seat === 0) receipt(result);
    else if (!peers?.sendTo(membership, ["receipt", result]))
      return fail("Could not confirm the order.");
    if (result.reason !== "sealed") return;
    const mask = authority.publicState().sealed.reduce((bits, v, i) => bits + (v ? 1 << i : 0), 0);
    updateSeals(mask);
    if (!peers?.send(["sealed", mask])) return fail("Could not share lock status.");
    finish();
  }
  function present(result: Arrival, closedAt: number) {
    if (arrived || closed || !room || room.seat === null || !pace) return;
    const seat = room.seat,
      speed = pace;
    // Both products use the timestamp on this one immutable receipt.
    // Keep network lead time outside the advertised journey and arrival.
    if (closedAt > now() + offset + 250) throw Error("Future journey");
    if (!authority) throw Error("Unopened trip");
    const { departure: zero, readyAt } = authority.publicState();
    clearInterval(pulse);
    view.notice("All routes sealed", true);
    arrived = true;
    root.dataset.readyAt = String(readyAt);
    let paint: ReturnType<typeof view.journey> | undefined;
    function draw() {
      if (closed) return;
      const state = journeyFrame(speed, zero, now() + offset);
      if (state.phase === "ready") {
        root.dataset.stage = "ready";
        view.arrival(result, seat, speed);
        return;
      }
      if (state.phase !== "waiting") {
        paint ??= view.journey(result, seat, speed);
        if (root.dataset.stage !== state.phase) root.dataset.stage = state.phase;
        paint(state);
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }
  function finish() {
    if (!authority || !room?.host || closed || arrived) return;
    const at = now();
    const result = authority.reveal(at);
    if (!result) return;
    const trips = result.orders.map((o) =>
      o.source === "default" ? null : [o.quote.path, o.offer],
    );
    if (!peers?.send(["reveal", trips, Math.ceil(at)])) return fail("Could not share the arrival.");
    present(result, Math.ceil(at));
  }
  async function begin(at: number) {
    if (!room?.started || started || !Number.isSafeInteger(at) || at < 0 || room.seat === null)
      return;
    started = true;
    start = at;
    const seat = room.seat;
    clock = quickWindow("orders", start);
    const model = await openOrders(
      { ...board, seed: room.seed },
      {
        room: room.epoch,
        epoch: room.epoch,
        revision: 1,
        start,
        pace,
        online: true,
      },
    );
    if (closed) return;
    authority = model;
    view.orders(model.desk, seat);
    const run = () => {
      if (closed || arrived) return;
      const elapsed = now() + offset - start;
      view.clock(elapsed);
      if (elapsed >= 15000) finish();
      if (!arrived && elapsed > 22000) fail("No confirmed arrival. Start a new trip.");
    };
    pulse = window.setInterval(run, 60);
    run();
  }
  function change(next: QuickPeersView) {
    if (closed || arrived) return;
    room = next;
    if (!next.connected || next.seat === null) return;
    if (next.review) return fail("Orders already started. Join the next trip.");
    root.dataset.seat = String(next.seat);
    if (!exit) {
      exit = guardRoomExit(home, () => window.dispatchEvent(new Event("blur")), leave);
      if (next.host) {
        peers?.ready();
        return;
      }
      for (const ms of [0, 150, 400, 800])
        window.setTimeout(() => {
          if (closed || started) return;
          const t = now();
          sent.set(ms, t);
          peers?.send(["ping", ms]);
        }, ms);
    }
    if (!next.started) {
      if (pace) view.lobby(next, pace);
      return;
    }
    if (!started && next.host) {
      const at = Math.ceil(now() + 1700);
      if (!peers?.send(["open", at, now(), pace])) return fail("Could not start all six seats.");
      void begin(at).catch(() => fail("Could not open orders."));
    }
  }
  function receive(seat: number, membership: number, raw: unknown) {
    if (closed || arrived || !room || !Array.isArray(raw)) return;
    const [kind, value, t] = raw;
    if (room.host) {
      if (kind === "ping" && !started) peers?.sendTo(membership, ["pong", value, now()]);
      if (kind === "lock" && room.started) accept(seat, membership, value);
      return;
    }
    if (kind === "pong" && sent.has(value) && !started && Number.isFinite(t)) {
      const startProbe = sent.get(value) ?? 0;
      const rtt = now() - startProbe;
      if (rtt < fastest) {
        offset = t - (startProbe + rtt / 2);
        fastest = rtt;
      }
      sent.delete(value);
    }
    if (kind === "pace") {
      if (started || room.started || pace || !isPace(value)) throw Error("Journey settings");
      pace = value;
      view.lobby(room, pace);
      return;
    }
    if (kind === "open" && !started && Number.isFinite(t)) {
      if (!pace || raw[3] !== pace) throw Error("Journey pace");
      if (!Number.isFinite(fastest)) offset = t - now();
      void begin(value).catch(() => fail("Could not open orders."));
    }
    if (kind === "receipt" && value) receipt(value);
    if (kind === "sealed") updateSeals(value);
    if (kind === "reveal") {
      if (!authority || room.seat === null) throw Error("unopened");
      present(witness.replay(authority, room.seat, start, value, t), t);
    }
  }
  function connect(code?: string, speed: Pace = "Standard") {
    if (peers || closed) return;
    pace = code ? undefined : speed;
    view.connecting();
    peers = quickPeers({
      mode: code ? "join" : "host",
      code,
      build: `estuary/${__BUILD__.upstream ?? __BUILD__.sha}`,
      change,
      connected: (_seat, membership) => {
        if (!peers?.sendTo(membership, ["pace", pace])) fail("Could not confirm journey speed.");
      },
      fail: (message) => fail(message.replace(/\bQuick\b/g, "Estuary")),
      lost: () => fail("The host left before arrival."),
      data: (seat, membership, raw) => {
        try {
          receive(seat, membership, raw);
        } catch {
          fail("The room could not verify the same orders.");
        }
      },
    });
  }
  window.addEventListener("pagehide", close, { once: true });
  window.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !e.repeat &&
      !e.defaultPrevented &&
      !e.isComposing &&
      !document.querySelector("dialog[open]")
    ) {
      e.preventDefault();
      stop();
    }
  });
  const arg = new URLSearchParams(location.search).get("estuary");
  if (arg && arg !== "1") {
    const code = roomCode(arg, true);
    if (code) connect(code);
    else fail("Enter a six-letter Estuary code.");
  }
}
