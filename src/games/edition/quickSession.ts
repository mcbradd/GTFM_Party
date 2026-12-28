import { quickPage } from "../../ui/actions/quickPage.ts";
import { bindGamepad } from "../../ui/input/gamepad.ts";
import { invitationDraft, returnToJoin } from "../../ui/join.ts";
import { type MakerAction, makerEntry, quickCode } from "../../ui/makerEntry.ts";
import { quickWaiting } from "../../ui/quickWaiting.ts";
import { guardRoomExit } from "../../ui/roomExit.ts";
import { canUseRooms, roomNotice } from "../../ui/roomSupport.ts";
import { preferences } from "../../ui/settings/store.ts";
import { pinFerry } from "./maker/opening.ts";
import { quickGuest } from "./online/quickGuest.ts";
import { quickHost } from "./online/quickHost.ts";
import { type QuickPeersView, quickPeers } from "./online/quickPeers.ts";
import type { PartyOptions } from "./product.ts";
import "../../ui/makerEntry.css";
import "../../ui/quickWaiting.css";
import "./quickSession.css";

declare const __BUILD__: { sha: string; upstream?: string };
const now = () => performance.now();
type Host = ReturnType<typeof quickHost>;
type Guest = ReturnType<typeof quickGuest>;
type Recap = ReturnType<Host["recap"]>;
function stopped(root: HTMLElement, reason: string, recap?: Recap) {
  root.dataset.phase = "stopped";
  root.innerHTML = `<section class="quickStopped"><h2>Quick ended</h2><p role="status"></p>
 <p class="summary"></p><table><thead><tr><th>Turn</th><th>P1</th><th>P2</th><th>P3</th><th>P4</th><th>P5</th><th>P6</th></tr></thead><tbody></tbody><tfoot></tfoot></table>
 <a href="?quick=1">Make &amp; Race</a><a href="?">Main menu</a></section>`;
  const table = root.querySelector("table");
  const text = root.querySelector(".summary");
  const status = root.querySelector('[role="status"]');
  if (!table || !text || !status) return;
  status.textContent = reason;
  const rows = recap?.receipts ?? [];
  text.textContent = rows.length
    ? `Agreed scores · ${rows.length} of 6 turns`
    : "No turns were confirmed.";
  table.hidden = !rows.length;
  const totals = Array(6).fill(0);
  function line(body: HTMLTableSectionElement, label: string, points: readonly number[]) {
    const tr = body.insertRow();
    const th = document.createElement("th");
    th.textContent = label;
    tr.append(th);
    for (const point of points) tr.insertCell().textContent = String(point);
  }
  for (const r of rows) {
    line(table.tBodies[0], String(r.maker + 1), r.points);
    for (let seat = 0; seat < 6; seat++) totals[seat] += r.points[seat];
  }
  line(table.createTFoot(), "Total", totals);
  root.querySelector("a")?.focus();
}
function soloRoom(): QuickPeersView {
  const members = [1, 0, 0, 0, 0, 0];
  return {
    game: "SINGLE",
    code: "SINGLE",
    build: __BUILD__.upstream ?? __BUILD__.sha,
    epoch: 1,
    seed: 0,
    seat: 0,
    membership: 1,
    watchers: 0,
    host: true,
    review: false,
    started: true,
    canResume: false,
    connected: true,
    members,
    controllers: members.slice(),
    ready: members.map(Boolean),
  };
}

export function playQuick(adapter: PartyOptions) {
  const root = document.createElement("main");
  const style = preferences.draft.presentation;
  const home = new URL("?", location.href).href;
  root.className = "quickSession";
  root.dataset.revision = __BUILD__.sha;
  root.dataset.style = style;
  document.body.replaceChildren(root);
  document.body.hidden = false;
  bindGamepad();
  let opening = false,
    ended = false,
    running = false,
    reply: string | undefined;
  let peers: ReturnType<typeof quickPeers> | undefined;
  let exit: ReturnType<typeof guardRoomExit> | undefined;
  let page: ReturnType<typeof quickPage> | undefined;
  let waiting: ReturnType<typeof quickWaiting> | undefined;
  let stage: Awaited<ReturnType<typeof pinFerry>>;
  let host: Host | undefined;
  let guest: Guest | undefined;
  let room: QuickPeersView;
  let timer: number | undefined;
  const links = new Map<number, number | null>();
  const query = new URLSearchParams(location.search);
  const values = query.getAll("quick");
  const code = values.length === 1 ? quickCode(values[0] ?? "") : undefined;
  const draft = values.length === 1 && values[0] === "1" ? "" : invitationDraft(values);
  const entry = makerEntry(root, {
    portrait: adapter.crew?.portrait,
    onAction: select,
    invitation: draft,
    unavailable: canUseRooms ? undefined : roomNotice(draft, "You can still race five CPUs."),
  });
  const cleanup = (departed: boolean) => {
    if (ended) return;
    ended = true;
    clearInterval(timer);
    peers?.close(departed);
    exit?.dispose();
    page?.dispose();
    waiting?.dispose();
    entry.dispose();
    host?.dispose();
    guest?.dispose();
  };
  function back() {
    const to = exit
      ? home
      : returnToJoin(
          home,
          "quick",
          root.querySelector<HTMLInputElement>(".makerChoices input")?.value,
        );
    cleanup(true);
    location.replace(to);
  }
  const leave = () => exit?.ask();
  function stop(message: string) {
    if (ended) return;
    const recap = (host ?? guest)?.recap();
    cleanup(false);
    stopped(root, message, recap);
  }
  function fail(error: unknown) {
    if (ended) return;
    console.error("Quick", error);
    stop("The room could no longer verify the same play. Only agreed scores are shown.");
  }
  function guard(fn: () => void) {
    if (ended) return;
    try {
      fn();
    } catch (error) {
      fail(error);
    }
  }
  function begin() {
    const io = {
      now,
      room: () => room,
      reply: (message: string) => {
        reply = message;
      },
    };
    if (room.host) {
      host = quickHost(stage, {
        ...io,
        send: (m, data) => peers?.sendTo(m, data) ?? false,
        admit: (m) => peers?.admit(m) ?? false,
      });
      for (const [m, seat] of links) host.connect(seat, m);
    } else
      guest = quickGuest(stage, {
        ...io,
        send: (raw) => {
          if (!peers?.send(raw)) throw Error("Cannot reach host");
        },
      });
    timer = window.setInterval(() => {
      void pump().catch(fail);
    }, 16);
  }
  async function pump() {
    const game = host ?? guest;
    if (!game || running || ended) return;
    running = true;
    try {
      await game.pump();
      if (ended) return;
      const state = game.read();
      if (!state) return;
      if (room.review) {
        waiting?.update(room);
        return;
      }
      if (!page) {
        waiting?.dispose();
        waiting = undefined;
        page = quickPage(root, {
          local: room.seat,
          stage,
          style,
          leave,
          rematch: () =>
            guard(() => {
              if (!host?.rematch()) reply = "closed";
            }),
          submit: (action) =>
            guard(() => {
              if (!game.input(page?.sample() ?? { axis: 0, jump: false }, action)) reply = "closed";
            }),
        });
      }
      root.dataset.match = String(state.match);
      root.dataset.phase = state.phase;
      page.update(state, reply, game.settled(), root.dataset.cover);
      reply = undefined;
      if (state.phase === "run" || state.phase === "count") game.input(page.sample());
    } finally {
      running = false;
    }
  }
  function change(next: QuickPeersView) {
    room = next;
    const { code, host: isHost, seat, started, controllers, members } = room;
    root.dataset.build = room.build;
    root.dataset.code = code;
    root.dataset.seed = String(room.seed);
    root.dataset.local = seat === null ? "watch" : String(seat);
    root.dataset.cover = members.flatMap((m, i) => (m && !controllers[i] ? [i + 1] : [])).join(",");
    if (!exit) {
      entry.dispose();
      exit = guardRoomExit(home, () => window.dispatchEvent(new Event("blur")), back);
      const invite = new URL(`?quick=${code}`, home).href;
      if (!isHost) exit.rejoin(invite + (seat === null ? "&watch=1" : ""));
      if (peers) {
        waiting = quickWaiting(root, {
          invite,
          leave,
          ready: () =>
            guard(() => {
              if (!peers?.ready()) waiting?.update(room);
            }),
          start: () =>
            guard(() => {
              if (!peers?.start()) waiting?.update(room);
            }),
        });
      }
    }
    if (!started || !room.canResume || guest?.read()) waiting?.update(room);
    if (started && !host && !guest) begin();
  }
  async function open(mode: "solo" | "host" | "join" | "watch", code?: string) {
    if (opening || ended || (!canUseRooms && mode !== "solo")) return;
    opening = true;
    entry.notice("Preparing Pin Ferry…");
    for (const button of root.querySelectorAll<HTMLButtonElement>(".makerChoices button"))
      button.disabled = true;
    stage = await pinFerry();
    if (ended) return;
    if (mode === "solo") {
      change(soloRoom());
      return;
    }
    entry.notice(mode === "host" ? "Opening a Quick room…" : "Finding the Quick host…");
    for (const button of root.querySelectorAll<HTMLButtonElement>(".makerChoices button"))
      button.disabled = true;
    peers = quickPeers({
      mode,
      code,
      change: (v) => guard(() => change(v)),
      connected: (seat, m) => {
        links.set(m, seat);
        host?.connect(seat, m);
      },
      disconnected: (m) => {
        links.delete(m);
        host?.disconnect(m);
      },
      data: (seat, m, raw) =>
        guard(() => {
          if (host) host.receive(seat, m, raw);
          else guest?.receive(raw);
        }),
      fail: (message) => {
        if (exit) return stop(message);
        opening = false;
        entry.notice(message);
      },
      lost: () => stop("Connection to the host ended. Only agreed scores are shown."),
    });
  }
  function select(intent: MakerAction) {
    if (intent.action === "back") return back();
    if (intent.action !== "ready")
      void open(intent.action, "code" in intent ? intent.code : undefined).catch(fail);
  }
  window.addEventListener("pagehide", () => cleanup(false), { once: true });
  window.addEventListener("keydown", (e) => {
    if (
      ended ||
      e.defaultPrevented ||
      e.isComposing ||
      e.key !== "Escape" ||
      e.repeat ||
      document.querySelector("dialog[open]")
    )
      return;
    if (e.target instanceof HTMLInputElement) {
      e.target.blur();
      return;
    }
    if (exit) {
      e.preventDefault();
      leave();
    }
  });
  if (!canUseRooms) return;
  if (values.length !== 1 || (!code && values[0] !== "1"))
    entry.notice("Enter a six-letter Make & Race room code.");
  else if (code) void open(query.get("watch") === "1" ? "watch" : "join", code).catch(fail);
}
