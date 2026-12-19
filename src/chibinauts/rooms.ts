import Peer, { type DataConnection } from "peerjs";

declare const __BUILD__: { sha: string };
type Seat = number | null;
export interface RoomCallbacks {
  ready(code: string, seat: Seat): void;
  players(seats: number[], watchers: number): void;
  message(seat: Seat, data: unknown): void;
  error(reason: string): void;
}
export interface Room {
  send(data: unknown): void;
  broadcast(data: unknown): void;
  close(): void;
}
const seats = [1, 2, 3, 4, 5];

export function hostRoom(callbacks: RoomCallbacks): Room {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const code = Array.from(
    crypto.getRandomValues(new Uint32Array(4)),
    (n) => letters[n % letters.length],
  ).join("");
  return connect(code, true, false, callbacks);
}

export function joinRoom(code: string, watch: boolean, callbacks: RoomCallbacks): Room {
  return connect(code.trim().toUpperCase(), false, watch, callbacks);
}

// Session storage keeps a short seat reservation across a reload. A second tab
// can never evict an open wire, even if its browser copied this identifier.
function sessionKey(code: string) {
  const key = "chibinauts-seat-" + code;
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const value = crypto.randomUUID();
    sessionStorage.setItem(key, value);
    return value;
  } catch {
    return Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  }
}

function connect(code: string, host: boolean, watch: boolean, callbacks: RoomCallbacks): Room {
  const address = "chibinauts-" + code;
  const clients = new Map<DataConnection, Seat>();
  const reservations = new Map<number, { key: string; until: number }>();
  let peer: Peer | undefined;
  let server: DataConnection | undefined;
  let closed = false;
  let ready = false;
  const timeout = window.setTimeout(
    () => fail("Room unavailable. Check your code and network."),
    20000,
  );

  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timeout);
    peer?.destroy();
    clients.clear();
  }
  function fail(reason: string) {
    if (closed) return;
    close();
    callbacks.error(reason);
  }
  function welcome(seat: Seat) {
    clearTimeout(timeout);
    ready = true;
    callbacks.ready(code, seat);
  }
  function broadcastPacket(packet: unknown[], snapshot = false) {
    if (!clients.size) return;
    const text = JSON.stringify(packet);
    for (const wire of clients.keys()) {
      // A stalled receiver should miss a frame instead of delaying other seats.
      if (wire.open && (!snapshot || wire.dataChannel.bufferedAmount < 128 * 1024)) wire.send(text);
    }
  }
  function roster() {
    const active = [0, ...seats.filter((n) => [...clients.values()].includes(n))];
    const watchers = clients.size + 1 - active.length;
    broadcastPacket(["roster", active, watchers]);
    callbacks.players(active, watchers);
  }
  function accept(wire: DataConnection) {
    if (!host || closed || wire.serialization !== "raw") return wire.close();
    const meta = wire.metadata;
    function lost() {
      if (closed || !clients.has(wire)) return;
      const seat = clients.get(wire);
      clients.delete(wire);
      if (seat) reservations.set(seat, { key: meta.key, until: Date.now() + 15000 });
      roster();
    }
    wire.on("close", lost);
    wire.on("error", lost);
    wire.on("open", () => {
      if (closed) return;
      function refuse(reason: string) {
        wire.send(JSON.stringify(["reject", reason]));
        setTimeout(() => wire.close(), 500);
      }
      if (meta?.sha !== __BUILD__.sha) return refuse("Refresh to match the host version.");
      if (typeof meta.watch !== "boolean" || typeof meta.key !== "string" || meta.key.length > 64) {
        return refuse("Invalid join request.");
      }
      let seat: Seat = null;
      if (meta.watch) {
        if ([...clients.values()].filter((n) => n === null).length >= 12)
          return refuse("Watch is full.");
      } else {
        const free = seats.filter((n) => ![...clients.values()].includes(n));
        const now = Date.now();
        const id =
          free.find((n) => reservations.get(n)?.key === meta.key) ??
          free.find((n) => (reservations.get(n)?.until ?? 0) <= now);
        if (!id) return refuse("All six seats are taken or reserved. Try Watch.");
        seat = id;
        reservations.delete(id);
      }
      clients.set(wire, seat);
      wire.send(JSON.stringify(["seat", seat]));
      roster();
    });
    let count = 0;
    let start = performance.now();
    wire.on("data", (raw) => {
      const seat = clients.get(wire);
      if (!seat || closed) return; // Watchers have no control channel.
      const now = performance.now();
      if (now - start >= 1000) {
        count = 0;
        start = now;
      }
      if (++count > 100) return;
      const packet = parse(raw, 4096);
      // Never read a seat from an input. The game validates the action itself.
      if (packet?.[0] === "input" && packet.length === 2) callbacks.message(seat, packet[1]);
    });
  }
  function receive(raw: unknown) {
    if (closed) return;
    const packet = parse(raw, 256 * 1024);
    if (!packet) return;
    const [kind, value, count] = packet;
    if (!ready) {
      if (kind === "reject" && typeof value === "string") return fail(value.slice(0, 100));
      if (kind === "seat" && (watch ? value === null : seats.includes(value))) welcome(value);
    } else if (
      kind === "roster" &&
      Array.isArray(value) &&
      value[0] === 0 &&
      value.length <= 6 &&
      new Set(value).size === value.length &&
      value.slice(1).every((n) => seats.includes(n)) &&
      Number.isInteger(count) &&
      count >= 0 &&
      count <= 12
    ) {
      callbacks.players(value, count);
    } else if (kind === "state") callbacks.message(0, value);
  }
  function start() {
    if (closed) return;
    if (!/^[A-Z]{4}$/.test(code)) return fail("Enter a four-letter room code.");
    const p = host ? new Peer(address) : new Peer();
    peer = p;
    p.on("connection", accept);
    p.on("open", () => {
      if (closed || ready) return;
      if (host) {
        welcome(0);
        roster();
        return;
      }
      // Bound incoming text before parsing and allow state above PeerJS's JSON MTU.
      server = p.connect(address, {
        reliable: true,
        serialization: "raw",
        metadata: { sha: __BUILD__.sha, watch, key: sessionKey(code) },
      });
      server.on("data", receive);
      server.on("error", () => fail("Host connection failed."));
      server.on("close", () => fail("Host disconnected."));
    });
    p.on("error", (e) => {
      if (closed || (ready && !p.destroyed && !p.disconnected)) return;
      fail(e.type === "peer-unavailable" ? "Room not found." : "Connection failed. Try again.");
    });
    p.on("close", () => fail("Room closed."));
    p.on("disconnected", () => {
      if (closed || p.destroyed) return;
      if (!ready) return fail("Room disconnected.");
      if (host) p.reconnect();
    });
  }
  queueMicrotask(start);
  return {
    close,
    send(data) {
      if (!watch && ready && server?.open) server.send(JSON.stringify(["input", data]));
    },
    broadcast(data) {
      if (host && ready) broadcastPacket(["state", data], true);
    },
  };
}

function parse(raw: unknown, limit: number) {
  if (typeof raw !== "string" || raw.length > limit) return;
  try {
    const packet = JSON.parse(raw);
    if (Array.isArray(packet)) return packet;
  } catch {
    // Malformed frames cannot change a seat or stop the simulation.
  }
}
