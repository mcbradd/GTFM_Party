import Peer, { type DataConnection } from "peerjs";
import { roomCode } from "../../../ui/join.ts";
import { isCourseProfile, mapSeedCount } from "../terrain.ts";
import { heartbeatMs, seatToken } from "./guest.ts";
import {
  member,
  type QuickGrant,
  type QuickRoster,
  quickLobby,
  quickPacket,
  quickRoster,
} from "./quickLobby.ts";

declare const __BUILD__: { sha: string; upstream?: string };
export type QuickPeersView = QuickRoster & {
  code: string;
  build: string;
  game: string;
  epoch: number;
  seed: number;
  seat: number | null;
  host: boolean;
  connected: boolean;
  review: boolean;
  canResume: boolean;
  membership: number;
};
export type QuickPeersOptions = {
  mode: "host" | "join" | "watch";
  code?: string;
  build?: string;
  seed?: number;
  change: (view: QuickPeersView) => void;
  data: (seat: number, membership: number, raw: unknown) => void;
  fail: (message: string) => void;
  lost: () => void;
  connected?: (seat: number | null, membership: number) => void;
  disconnected?: (membership: number) => void;
};
const label = "quick-v1";
const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const newCode = () =>
  Array.from({ length: 6 }, () => String.fromCharCode(65 + (random() % 26))).join("");
type Link = { wire: DataConnection; heard: number; grant?: QuickGrant };
const now = () => performance.now();
const writable = ({ wire }: Link, packet: unknown[]) =>
  wire.open &&
  wire.dataChannel.readyState === "open" &&
  quickPacket(packet, wire.dataChannel.bufferedAmount);

export function quickPeers(options: QuickPeersOptions) {
  const { mode } = options,
    host = mode === "host",
    watch = mode === "watch";
  const code = roomCode(options.code ?? (host ? newCode() : ""), true);
  const build = options.build ?? __BUILD__.upstream ?? __BUILD__.sha;
  const seed = host ? (options.seed ?? random() % mapSeedCount) : 0;
  if (!code || !build || build.length > 128 || !isCourseProfile(seed))
    throw Error("Invalid Quick invitation");
  const epoch = host ? random() || 1 : 0;
  const lobby = quickLobby(code, build, epoch);
  let view: QuickPeersView = {
    ...lobby.read(),
    host,
    code,
    game: code,
    build,
    seed,
    epoch,
    seat: host ? 0 : null,
    membership: host ? 1 : 0,
    connected: false,
    canResume: false,
    review: false,
  };
  const read = () => structuredClone(view);
  const address = `gtfm-quick-v1-${code}`;
  const peer = host ? new Peer(address) : new Peer();
  const links = new Set<Link>();
  let stopped = false,
    offered = false;
  let key = "",
    replacement = "";
  const storage = `gtfm.quick-seat.${code}`;
  function store(token?: string) {
    try {
      if (token) sessionStorage.setItem(storage, JSON.stringify([view.epoch, token]));
      else sessionStorage.removeItem(storage);
    } catch {
      /* A restricted tab can still play. */
    }
  }
  function load() {
    try {
      const [prior, secret] = JSON.parse(sessionStorage.getItem(storage) ?? "[]");
      if (prior === view.epoch && seatToken(secret)) return secret;
    } catch {
      /* No saved grant in this tab. */
    }
    return newKey();
  }
  const notify = () => options.change(read());
  const byMember = (m: number) => Array.from(links).find((l) => l.grant?.membership === m);
  function sendLink(link: Link, packet: unknown[]) {
    if (!writable(link, packet)) return false;
    try {
      link.wire.send(packet);
      return true;
    } catch {
      return false;
    }
  }
  function publish() {
    if (stopped) return;
    const roster = lobby.read();
    view = { ...view, ...roster };
    for (const l of links)
      if (l.grant && !sendLink(l, ["roster", roster])) {
        drop(l);
        return;
      }
    notify();
  }
  function close(departed = true) {
    if (stopped) return;
    stopped = true;
    clearInterval(pulse);
    clearTimeout(deadline);
    if (!host && !watch && departed && view.connected) store();
    for (const l of links) {
      if (departed && l.grant) sendLink(l, [host ? "end" : "leave"]);
    }
    links.clear();
    view.connected = false;
    if (departed) setTimeout(() => peer.destroy(), 100);
    else peer.destroy();
  }
  function fail(message: string) {
    if (stopped) return;
    const lost = view.connected && !host;
    close(false);
    if (lost) options.lost();
    else options.fail(message);
  }
  function drop(l: Link, departed = false) {
    if (stopped || !links.delete(l)) return;
    l.wire.close();
    if (!host) fail("Quick host unavailable. Check the room code and connection.");
    else if (l.grant && lobby.drop(l.grant.membership, now(), departed)) {
      options.disconnected?.(l.grant.membership);
      publish();
    }
  }
  function reject(l: Link, message: string) {
    sendLink(l, ["deny", message]);
    links.delete(l);
    setTimeout(() => l.wire.close(), 150);
  }
  function admitGuest(l: Link, packet: unknown[]) {
    const result = lobby.join(packet, now());
    if (typeof result === "string") return reject(l, result);
    l.grant = result;
    const { seat, membership, review } = result;
    if (!sendLink(l, ["grant", seat, membership, review, lobby.read()])) return drop(l);
    publish();
    if (links.has(l)) options.connected?.(seat, membership);
  }
  function hostPacket(l: Link, packet: unknown[]) {
    if (!l.grant) return admitGuest(l, packet);
    const { seat, membership } = l.grant;
    const [kind, payload] = packet;
    if (kind === "leave" && packet.length === 1) return drop(l, true);
    if (seat === null) return;
    if (kind === "ready" && packet.length === (l.grant.review ? 2 : 1)) {
      if (lobby.ready(membership, payload)) {
        l.grant.review = false;
        publish();
      }
    } else if (kind === "data" && packet.length === 2 && lobby.controller(membership) === seat) {
      options.data(seat, membership, payload);
    }
  }
  function guestPacket(l: Link, p: unknown[]) {
    const [kind, arg] = p;
    if (!offered) {
      // The pilot and Quick use the same address format. Explain an exact
      // cross-mode offer before accepting any seat or sending a saved grant.
      if (
        p.length === 7 &&
        kind === "offer" &&
        arg === 1 &&
        p[2] === "quick" &&
        p[3] === code &&
        typeof p[4] === "string"
      ) {
        if (p[4] === "estuary/" + build)
          return fail(
            "This code is for The Long Estuary. Go back and choose Estuary trial under Join friends.",
          );
        if (build === "estuary/" + p[4])
          return fail("This code is for Make & Race. Go back and choose Quick under Join friends.");
      }
      if (
        p.length !== 7 ||
        kind !== "offer" ||
        arg !== 1 ||
        p[2] !== "quick" ||
        p[3] !== code ||
        p[4] !== build ||
        !member(p[5]) ||
        !isCourseProfile(p[6])
      )
        return fail("Quick room or build mismatch. Refresh both games.");
      view.epoch = p[5];
      view.seed = p[6];
      offered = true;
      key = watch ? "" : load();
      if (!sendLink(l, ["hello", 1, "quick", code, build, view.epoch, mode, key || null])) drop(l);
      return;
    }
    if (!l.grant) {
      if (kind === "deny" && typeof arg === "string") return fail(arg.slice(0, 140));
      const [, , membership, review, roster] = p;
      if (
        kind !== "grant" ||
        p.length !== 5 ||
        !quickRoster(roster) ||
        !member(membership) ||
        membership === 1 ||
        typeof review !== "boolean"
      )
        return fail("Invalid Quick admission.");
      if (watch) {
        if (arg !== null || review || !roster.watchers) return fail("Invalid Quick viewer.");
      } else {
        if (
          !member(arg) ||
          arg > 5 ||
          review !== roster.started ||
          !roster.members[arg] ||
          roster.controllers[arg] !== (review ? 0 : membership)
        )
          return fail("Invalid Quick seat.");
        store(key);
      }
      const seat = watch ? null : (arg as number);
      l.grant = { seat, membership, review };
      view = { ...view, ...l.grant, ...roster, connected: true };
      clearTimeout(deadline);
      return notify();
    }
    if (kind === "end") return drop(l);
    if (kind === "data" && p.length === 2) return options.data(0, 1, arg);
    if (kind === "admit" && p.length === 1 && view.review) {
      view.canResume = true;
      return notify();
    }
    if (kind !== "roster" || p.length !== 2 || !quickRoster(arg)) return drop(l);
    if (view.started && (!arg.started || arg.members.some((m, i) => m !== view.members[i])))
      return drop(l);
    const { seat, membership } = view;
    if (seat !== null) {
      if (view.review && arg.controllers[seat] === membership && replacement) {
        view.canResume = view.review = l.grant.review = false;
        store(replacement);
        replacement = "";
      }
      if (arg.controllers[seat] !== (view.review ? 0 : membership)) return drop(l);
    }
    view = { ...view, ...arg };
    notify();
  }
  function attach(wire: DataConnection) {
    if (stopped || links.size >= 16 || wire.label !== label || wire.serialization !== "json") {
      wire.close();
      return;
    }
    const l: Link = { wire, heard: now() };
    links.add(l);
    wire.on("open", () => {
      const channel = wire.dataChannel;
      if (
        !links.has(l) ||
        !channel.ordered ||
        channel.maxRetransmits !== null ||
        channel.maxPacketLifeTime !== null
      )
        return drop(l);
      if (host && !sendLink(l, ["offer", 1, "quick", code, build, epoch, seed])) drop(l);
    });
    wire.on("close", () => drop(l));
    wire.on("error", () => drop(l));
    wire.on("data", (raw) => {
      if (!links.has(l) || !Array.isArray(raw) || !quickPacket(raw, 0)) return;
      if (l.grant && now() - l.heard >= 5000) return drop(l);
      l.heard = now();
      if (raw.length === 1 && raw[0] === "pulse" && l.grant) return;
      if (host) hostPacket(l, raw);
      else guestPacket(l, raw);
    });
  }
  const deadline = setTimeout(
    () => fail("Quick connection timed out. Check the six-letter code."),
    15000,
  );
  const pulse = setInterval(() => {
    for (const l of links) {
      if (now() - l.heard >= (l.grant ? 5000 : 15000)) drop(l);
      else if (l.grant) sendLink(l, ["pulse"]);
    }
  }, heartbeatMs);
  peer.on("connection", (wire) => (host ? attach(wire) : wire.close()));
  peer.on("open", () => {
    if (stopped) return;
    if (host) {
      clearTimeout(deadline);
      view.connected = true;
      notify();
    } else attach(peer.connect(address, { label, reliable: true, serialization: "json" }));
  });
  peer.on("error", (error) => {
    if (stopped) return;
    if (view.connected && error.type === "webrtc") return;
    fail("Quick room unavailable. Check the code, version and network.");
  });
  peer.on("close", () => fail("The Quick room closed."));
  return {
    read,
    close,
    ready() {
      if (!view.connected || view.seat === null) return false;
      if (host) {
        if (!lobby.ready(1)) return false;
        publish();
        return true;
      }
      const l = byMember(view.membership);
      if (!l || view.ready[view.seat] || (view.started && !view.canResume)) return false;
      if (view.review) {
        replacement = newKey();
        if (!sendLink(l, ["ready", replacement])) {
          replacement = "";
          return false;
        }
        view.canResume = false;
        return true;
      }
      return sendLink(l, ["ready"]);
    },
    start() {
      if (!host || !view.connected || !lobby.start()) return false;
      publish();
      return true;
    },
    send(raw: unknown, seat?: number) {
      if (!view.connected || watch || view.review || (!host && seat !== undefined && seat !== 0))
        return false;
      const packet = ["data", raw];
      const targets = Array.from(links).filter(
        (l) => l.grant && (!host || seat === undefined || l.grant.seat === seat),
      );
      if (!targets.length) return host && seat === undefined && quickPacket(packet, 0);
      if (!targets.every((l) => writable(l, packet))) return false;
      return targets.every((l) => sendLink(l, packet));
    },
    sendTo(membership: number, raw: unknown) {
      const l = byMember(membership);
      return !!(host && l && sendLink(l, ["data", raw]));
    },
    admit(membership: number) {
      const l = byMember(membership);
      if (!host || !l || !lobby.admit(membership)) return false;
      if (sendLink(l, ["admit"])) return true;
      drop(l);
      return false;
    },
  };
}
