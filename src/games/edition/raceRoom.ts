import { guardRoomExit } from "../../ui/roomExit";

// Preserve module initialization order.

import { invitationDraft, readReturn, roomCode } from "../../ui/join";

// Preserve module initialization order.

import { prepareHome } from "../../ui/home";

// Preserve module initialization order.

import Peer, { type DataConnection } from "peerjs";
import { canUseRooms, roomNotice } from "../../ui/roomSupport";
import { devPanel, type MatchSettings } from "./devPanel";
import { admitStart, lobbyCount, roomSeed, watchCountLimit } from "./online/admit";
import { type EventBinding, type EventFrame, eventReceiver, eventSender } from "./online/events";

// Preserve module initialization order.

import { type Cursor, cursorMatches, raceCheckpoint } from "./online/checkpoint";
import { guestSeat, seatHoldMs, seatToken } from "./online/guest";
import { authorityLease, presenceReply } from "./online/lease";
import { standbyLinks, standbyRoster } from "./online/standby";
import { succession } from "./online/succession";

// Preserve module initialization order.

import { raceContinuation } from "./online/continuation";

// Preserve module initialization order.

import { portraitTest } from "./landscape";
import { openingPolicy, takeMapSeed } from "./mapSeed";

// Preserve module initialization order.

import {
  acceptsInvitation,
  assignedRole,
  confirmsStart,
  type Invitation,
  invitationText,
} from "./admission";
import { replayProfile } from "./raceLink";
import { isCourseProfile, legacyRoomMap } from "./terrain";

// Preserve module initialization order.

import { names, portrait } from "./millwater";
import type { PartyOptions, PartyRoute } from "./product";

declare const __BUILD__: { sha: string; upstream?: string };
// The compatibility publisher pins every game path to a verified upstream
// commit. Its deployment ID remains separate for diagnostics and updates.
const roomRevision = __BUILD__.upstream ?? __BUILD__.sha;
const address = (code: string) => "gtfm-river-" + code;
const mismatch = "Different game versions. Reload the game and ask P1 for a new code.";
const sandboxSettings: MatchSettings = { shareItems: true };
const historyPacketKinds = new Set([
  "buildCrossing",
  "controller",
  "finish",
  "go",
  "next",
  "start",
  "step",
]);
type Options = {
  title?: string;
  crew?: PartyOptions["crew"];
  home?: string;
  routes?: readonly PartyRoute[];
  onController: (seat: number, covered: boolean) => void;
  seatSummary: (seat: number) => string;
  eventFrame: () => EventFrame;
  releaseInputs: () => void;
  onSettled: () => void;
  onTransfer: () => void;
  stoppedRace: () => HTMLElement;
};
function newSeatKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
function matchingSeatKey(code: string) {
  const key = "gtfm.match-seat." + code;
  const created = newSeatKey();
  try {
    const existing = sessionStorage.getItem(key);
    if (existing && seatToken(existing)) return { token: existing, returning: true };
    sessionStorage.setItem(key, created);
  } catch {
    // Private sessions can join, but a reload may discard the reservation key.
  }
  return { token: created, returning: false };
}
function newSandboxCode() {
  return String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, "0");
}
type Receive = (seat: number, packet: unknown[]) => boolean | void;

// Like Classic, the host binds each connection to a seat. Only that connection
// can provide the seat's controls. Matches freeze the roster at launch. In a
// sandbox P1 sequences seat changes alongside creation and movement.
export function raceRoom(
  receive: Receive,
  begin: (humans: number[], settings: MatchSettings & { mapSeed: number }) => void,
  changeSeat: (seat: number, active: boolean) => void,
  options: Options,
) {
  const roster = options.crew?.names ?? names;
  const pass = options.crew?.portrait ?? portrait;
  const routes = options.routes ?? [];
  const query = new URLSearchParams(location.search);
  const requested = query.get("route");
  const preferred = routes.findIndex(({ name }) => name === requested);
  const dialog = document.createElement("dialog");
  dialog.id = "raceRoom";
  dialog.setAttribute("aria-labelledby", "roomTitle");
  dialog.className = "home";
  dialog.innerHTML = `<h2 id="roomTitle">GTFM_Party</h2>
    <div class="passes">${roster.map((name, i) => `<div><img alt="" src="${pass(i)}"><b>P${i + 1}</b> ${name}</div>`).join("")}</div>
    <form novalidate>
      <div class="homeQuick">
        <a href="?quick=1" aria-describedby="quickHelp quickRules">Make &amp; Race</a>
        <p id="quickHelp">Take turns placing tools like a spring. All six race. Jump onto it first. Each class works once per match. Miss it? Turn left below. Highest score wins.</p>
        <p id="quickRules" class="homeNote">6 turns · 36 s to build · 40 s to race · CPUs fill open seats.</p>
      </div>
      <div class="raceChoices">
        <h3>Play a race</h3>
        <p id="raceHelp">Type a different tool of your own for the hill, lake and cliff. Each class works once per match for all six.</p>
        <div class="homeActions">
          <button type="button" aria-describedby="raceHelp raceRules">Host a match</button>
          <button type="button" id="soloRace" aria-describedby="raceHelp raceRules">Solo</button>
          <button type="button" id="demo" aria-describedby="raceHelp raceRules">Demo</button>
        </div>
        <p id="raceRules" class="homeNote"><b>Land before jumping again. You can’t jump off walls.</b> With flight gear, release Jump and hold Use. Release Use and the flight ends.<br>1–6 players · 6 timed races. CPUs fill empty seats. If the first racer finishes in 25 seconds, you get 25 more. Ranked by time alone. Ties share places. Demo runs six CPUs. Camera icons mark the racers in view.</p>
      </div>
      <div class="homeJoin">
        <div class="joinHeading"><h3>Join friends</h3>
          <select id="roomMode" aria-label="Room type">
            <option value="race">Race or Sandbox</option>
            <option value="quick">Quick</option>
            <option value="estuary">Estuary trial</option>
          </select>
        </div>
        <p>Six letters for Race, Make &amp; Race or Estuary. Four digits for Sandbox.</p>
        <span class="joinRoom"><input aria-label="Room code" aria-describedby="roomHelp" placeholder="Code" required pattern="[A-Za-z]{6}|[0-9]{4}"
          title="4 digits for Sandbox or 6 letters for a match" autocapitalize="characters" spellcheck="false" autocomplete="off">
        <button>Join</button><button type="submit" id="watchRoom" formnovalidate>Watch</button></span>
        <div class="homeBoard"><a href="?estuary" aria-describedby="boardHelp">The Long Estuary</a>
          <p class="homeNote" id="boardHelp">Board trial · Plot a route and vote for supplies. Six connected players can race at two stops.</p></div>
      </div>
      <div class="homeExplore">
        <h3>Explore</h3>
        <button type="button" id="sandbox">Sandbox</button>
        <a href="?studio">Studio</a>
        <a href="?classic">Classic</a>
        <p class="homeNote">Build freely, edit a course or race the grid.</p>
      </div>
    </form>
    <label id="roomAtlas" hidden>Atlas route <select aria-label="Atlas route"></select></label>
    <output aria-live="polite"></output><button id="startRoom" hidden>Start match</button>
    <p id="invitationRules" class="homeNote" hidden></p>
    <p id="roomHelp" aria-live="polite"></p>
    <a id="retryRoom" href="?online" hidden>Try again</a> <a id="leaveRoom" href="?party">Other modes</a>
    <div class="homeTools"><button id="homeSettings" type="button">Settings</button></div>`;
  document.body.append(dialog);
  dialog.oncancel = (e) => e.preventDefault();
  const form = dialog.querySelector("form")!;
  const start = dialog.querySelector<HTMLButtonElement>("#startRoom")!;
  const output = dialog.querySelector("output")!;
  const resume = document.createElement("button");
  resume.textContent = "Resume";
  resume.setAttribute("aria-describedby", "roomHelp");
  resume.hidden = true;
  start.after(resume);
  const input = dialog.querySelector("input")!;
  const help = dialog.querySelector<HTMLElement>("#roomHelp")!;
  const rules = dialog.querySelector<HTMLElement>("#invitationRules")!;
  function showRules(facts: Invitation) {
    rules.textContent = invitationText(facts);
    rules.hidden = false;
  }
  const retry = dialog.querySelector<HTMLAnchorElement>("#retryRoom")!;
  const leave = dialog.querySelector<HTMLAnchorElement>("#leaveRoom")!;
  leave.href = options.home ?? "?party";
  dialog.querySelector("h2")!.textContent = options.title ?? "GTFM_Party";
  const atlas = dialog.querySelector<HTMLLabelElement>("#roomAtlas")!;
  const routeChoice = atlas.querySelector("select")!;
  routeChoice.add(new Option("Automatic", "-1"));
  for (const [i, route] of routes.entries()) routeChoice.add(new Option(route.name, String(i)));
  routeChoice.value = String(preferred);
  atlas.hidden = routes.length === 0;
  const studio = form.querySelector<HTMLAnchorElement>('a[href="?studio"]')!;
  function linkStudio() {
    const route = routes[Number(routeChoice.value)];
    studio.href = route ? `?${new URLSearchParams({ studio: "", route: route.name })}` : "?studio";
  }
  linkStudio();
  function connection() {
    if (closed) return "Disconnected" as const;
    if (!peer) return active ? ("Local" as const) : ("Not connected" as const);
    if (!peer.open)
      return peer.disconnected ? ("Signaling offline" as const) : ("Connecting" as const);
    return [...wires.values(), ...observers].filter((wire) => wire.open).length;
  }
  const panel = devPanel(dialog, connection);
  prepareHome(dialog);
  dialog.showModal();
  // Keep the first mode visible. At large text sizes leave focus on Settings
  // if the Host button would scroll the heading out of the dialog.
  const hostButton = form.querySelector("button")!;
  if (hostButton.getBoundingClientRect().bottom <= dialog.getBoundingClientRect().bottom)
    hostButton.focus({ preventScroll: true });
  if (query.has("dev")) panel.show();
  const lobbyUrl = portraitTest ? "?portrait&online" : "?online";
  retry.href = lobbyUrl;
  const wires = new Map<number, DataConnection>();
  const seatKeys = new Map<number, string>();
  const guests = new Map<number, NonNullable<ReturnType<typeof guestSeat>>>();
  const reservations = new Map<number, { timer: ReturnType<typeof setTimeout>; until: number }>();
  const observers = new Set<DataConnection>();
  const votes = new Map<number, number>();
  let journal: ReturnType<typeof raceCheckpoint>;
  let standby: ReturnType<typeof standbyLinks<DataConnection>>;
  let rosterRevision = 0;
  let lease: ReturnType<typeof authorityLease>;
  let fenced = false;
  let recovery: ReturnType<typeof succession> | undefined;
  let continuation: ReturnType<typeof raceContinuation>;
  let recovering = false;
  let hostEpoch = 0;
  let hostCode = "";
  let initial: Cursor;
  const generations = [1, 0, 0, 0, 0, 0];
  let replayFrame: (() => void) | undefined;
  let showSeat: (() => void) | undefined;
  let watching = false;
  let replaying = false;
  let beginPacket: unknown[] | undefined;
  let routeIndex = -1;
  let peer: Peer | undefined,
    active = false,
    closed = false;
  let seat = -1;
  let authority = 0;
  let sandboxCode: string | undefined;
  let deadline: ReturnType<typeof setTimeout>;
  let rejoinUrl = lobbyUrl;
  let exit: ReturnType<typeof guardRoomExit> | undefined;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  function later(callback: () => void, delay: number) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!closed) callback();
    }, delay);
    timers.add(timer);
    return timer;
  }
  function cancelTimer(timer?: ReturnType<typeof setTimeout>) {
    if (timer !== undefined) timers.delete(timer);
    clearTimeout(timer);
  }
  let departing = false;
  const closingPeers = new Set<DataConnection>();
  function acknowledgeClosure(wire: DataConnection) {
    if (closingPeers.delete(wire) && !closingPeers.size) finishDeparture();
  }
  function finishDeparture() {
    if (closed) return;
    close();
    location.replace(options.home ?? lobbyUrl);
  }
  function leaveNow() {
    if (departing) return;
    rejoinUrl = options.home ?? lobbyUrl;
    departing = true;
    if (seat === 0 && !sandboxCode) {
      for (const wire of [...wires.values(), ...observers]) {
        if (wire.open) closingPeers.add(wire);
      }
      if (!closingPeers.size) return finishDeparture();
      later(finishDeparture, 800);
      for (const wire of closingPeers) wire.send(["roomClosed"]);
      return;
    }
    const authority = wires.get(0);
    if (!sandboxCode && seat > 0 && authority?.open) {
      // Wait for the host to release this seat. A dropped acknowledgement
      // must never strand a player who has already chosen to leave.
      later(finishDeparture, 800);
      authority.send(["depart"]);
    } else finishDeparture();
  }
  function protectRoom() {
    exit ??= guardRoomExit(options.home ?? lobbyUrl, options.releaseInputs, leaveNow);
  }
  leave.onclick = (event) => {
    if (!exit || closed) return;
    event.preventDefault();
    exit.ask();
  };
  dialog.addEventListener("cancel", () => {
    if (form.hidden && !closed) exit?.ask();
  });
  function close() {
    closed = true;
    exit?.dispose();
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    reservations.clear();
    continuation?.stop();
    recovery?.close();
    standby?.close();
    peer?.destroy();
  }
  window.addEventListener("pagehide", () => {
    if (!closed && exit) close();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && closed) location.replace(rejoinUrl);
  });
  function fail(reason: string) {
    if (closed) return;
    const stopped = active && !sandboxCode && invitation;
    if (stopped) options.releaseInputs();
    close();
    if (stopped) retry.before(options.stoppedRace());
    resume.hidden = true;
    start.hidden = true;
    output.textContent = reason;
    help.hidden = true;
    retry.hidden = false;
    if (active && sandboxCode) retry.textContent = "Back to menu";
    leave.hidden = !!(active && sandboxCode);
    leave.href = options.home ?? lobbyUrl;
    leave.textContent = "Home";
    rules.hidden = atlas.hidden = true;
    // Back or refresh after a failure must not repeat an obsolete auto-join.
    exit?.rejoin(retry.href);
    if (!dialog.open) dialog.showModal();
  }
  let encode: ReturnType<typeof eventSender> | undefined;
  function broadcastRace(packet: unknown[]) {
    for (const wire of wires.values()) if (wire.open) wire.send(packet);
    for (const wire of observers) if (wire.open) wire.send(packet);
  }

  // A silent or inconsistent receipt cannot hold an otherwise live room
  // forever. Retire only that connection, using the normal seat reservation
  // and authenticated replay path to restore the player's decision.
  const resultTimers = new Map<DataConnection, ReturnType<typeof setTimeout>>();
  function clearResultTimer(wire: DataConnection) {
    cancelTimer(resultTimers.get(wire));
    resultTimers.delete(wire);
  }
  function awaitResult(wire: DataConnection) {
    clearResultTimer(wire);
    resultTimers.set(
      wire,
      later(() => wire.close(), seatHoldMs),
    );
  }
  // Fencing applies to every message on the original routes, including
  // messages queued before a suspension. The elected term owns new routes.
  function authorityLost(reason: string) {
    if (closed || fenced) return;
    if (!active || !journal || watching || sandboxCode) return fail(reason);
    fenced = true;
    fail(reason);
  }
  function authorized() {
    if (closed || fenced) return false;
    if (!lease || lease.live(performance.now())) return true;
    authorityLost("Lost contact with a majority. The race stopped.");
    return false;
  }
  const pendingAcks = new Set<number>();
  function completeResult(cursor: Cursor) {
    if (!authorized() || !journal?.provisional || pendingAcks.size || !journal.matches(cursor))
      return;
    const receipt = journal.acknowledge(0, generations[0], cursor);
    if (!receipt) return;
    broadcastRace(receipt);
    options.onSettled();
  }
  function probeAuthority() {
    if (!lease || !authorized()) return;
    // Only the host vote can close the journal. Withhold it until a fresh
    // liveness round initiated after all current controllers confirmed.
    const cursor = journal?.provisional && !pendingAcks.size ? journal.cursor : undefined;
    if (cursor && lease.majority === 1) completeResult(cursor);
    const pulse = lease.pulse(performance.now(), cursor);
    if (!pulse) return authorityLost("Race authority expired. The race stopped.");
    broadcastRace(pulse);
  }

  function send(packet: unknown[]) {
    if (continuation && !closed && !departing) return continuation.send(packet);
    if (closed || watching || replaying || !authorized()) return false;
    if (seat !== 0) {
      const host = wires.get(0);
      if (!host?.open || departing) return false;
      // Only these non-game messages bypass the command stream. Never
      // echo a host simulation packet or resend an unwrapped user action.
      if (active ? packet[0] === "echo" : packet[0] === "route") {
        host.send(packet);
        return true;
      }
      const event = active && encode?.(options.eventFrame(), packet);
      if (!event) return false;
      host.send(event);
      return true;
    }
    if (journal && historyPacketKinds.has(String(packet[0]))) {
      const diff = journal.append(packet);
      if (!diff) return fail("Race replay stopped. Start a new room.");
      broadcastRace(diff);
      if (journal.provisional) {
        pendingAcks.clear();
        for (const [id, wire] of wires)
          if (guests.get(id)?.controller) {
            pendingAcks.add(id);
            awaitResult(wire);
          }
        if (!pendingAcks.size) probeAuthority();
      }
      return true;
    }
    for (const wire of wires.values()) if (wire.open) wire.send(packet);
  }
  // A deployment can land while five players are joining. Seated guests
  // only see a closed connection when P1 reloads to update the room.
  async function versionHelp(reason: "host" | "rejected" | "lost", hostSha?: unknown) {
    const host = reason === "host";
    if (host) help.textContent = "A player has a different game version. Checking for updates…";
    else
      fail(
        reason === "lost"
          ? "Lost connection to P1. Ask P1 which code to use before rejoining."
          : mismatch,
      );
    try {
      const response = await fetch("build.json?check=" + Date.now(), {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      const { sha, upstream } = await response.json();
      if (!response.ok || typeof sha !== "string" || !/^[a-f0-9]{40}$/.test(sha)) throw new Error();
      if (host && (active || closed)) return;
      if (sha === __BUILD__.sha) {
        if (host)
          help.textContent =
            "A player needs to reload. Keep this room open and share the same code.";
        else if (reason === "rejected")
          output.textContent =
            "Your game is current. Ask P1 to reload, host again and share the new code.";
        return;
      }
      const link = host ? leave : retry;
      link.href = lobbyUrl + "&rev=" + sha;
      link.textContent = "Load latest game";
      if (host)
        help.textContent =
          "Your game needs an update. Loading it closes this room. Host again and share the new code with everyone.";
      else
        output.textContent =
          (upstream ?? sha) === hostSha
            ? "Update your game, then join with the same code."
            : "Update your game and ask P1 for a new code.";
    } catch {
      if (host && !active && !closed)
        help.textContent =
          "Different game versions. If players cannot join, everyone should reload and use a new code.";
    }
  }
  function launch(humans: number[], settings: MatchSettings) {
    if (closed || active) return;
    // Sandbox retains its code-derived field. Every race, including a
    // recovered seat or spectator, must receive P1's concrete selection.
    const mapSeed = sandboxCode ? legacyRoomMap(seed) : settings.mapSeed;
    if (!isCourseProfile(mapSeed)) return fail("Missing map seed. Refresh and rejoin.");
    if (!query.has("studio")) protectRoom();
    active = true;
    if (replaying) {
      output.textContent = "Catching up with the race…";
      help.hidden = rules.hidden = atlas.hidden = true;
    } else dialog.close();
    begin(humans, { ...settings, mapSeed });
  }
  let seed = 0;
  function selectedRoute(): number {
    const own = Number(routeChoice.value);
    const tally = routes.map(() => 0);
    for (const index of votes.values()) tally[index]++;
    if (own >= 0) tally[own]++;
    const most = Math.max(...tally);
    if (most <= 0) return -1;
    return tally[own] === most ? own : tally.indexOf(most);
  }
  function setRoute(index: number) {
    routeIndex = routes[index] ? index : -1;
    if (routeIndex >= 0) seed = routes[routeIndex].seed;
  }
  let hostSettings: MatchSettings | undefined;
  const replay = replayProfile(location.hash);
  let invitation: Invitation | undefined;
  const changedRules = "Room rules changed. Return to the menu and reconnect.";
  let opening: ReturnType<typeof openingPolicy> | undefined;
  function firstMap() {
    return takeMapSeed({
      replay,
      opening,
      route: routeIndex >= 0 ? legacyRoomMap(seed) : undefined,
    });
  }
  function local(humans: number[]) {
    if (active || closed || peer) return;
    const settings = panel.read(replay === undefined);
    if (!settings) return;
    seed = Math.floor(Math.random() * 65536);
    setRoute(Number(routeChoice.value));
    seat = 0;
    launch(humans, { ...settings, mapSeed: firstMap() });
  }
  dialog.querySelector<HTMLButtonElement>("#demo")!.onclick = () => local([]);
  dialog.querySelector<HTMLButtonElement>("#soloRace")!.onclick = () => local([0]);
  dialog.querySelector<HTMLButtonElement>("#sandbox")!.onclick = () =>
    connect(newSandboxCode(), true);
  routeChoice.onchange = () => {
    linkStudio();
    if (seat > 0 && !active && !sandboxCode) send(["route", Number(routeChoice.value)]);
  };
  start.onclick = () => {
    if (seat !== 0 || closed || active) return;
    const humans = [0, ...wires.keys()];
    if (!hostSettings || !invitation || reservations.size > 0) return;
    setRoute(selectedRoute());
    const settings = { ...hostSettings, mapSeed: firstMap() };
    if (!confirmsStart(invitation, settings)) return fail(changedRules);
    if (invitation.policy === "Room") return fail(changedRules);
    journal = raceCheckpoint({
      game: hostCode,
      epoch: hostEpoch,
      build: invitation.build,
      policy: invitation.policy,
      shareItems: settings.shareItems,
      roomSeed: seed,
      seed: settings.mapSeed,
      members: generations,
    });
    lease = authorityLease(hostEpoch, generations, performance.now());
    if (!journal || !lease) return fail(changedRules);
    for (const id of wires.keys()) {
      const guest = guestSeat(id, generations[id], seatKeys.get(id));
      if (!guest) return fail(changedRules);
      guests.set(id, guest);
    }
    beginPacket = ["begin", humans, settings, seed, routeIndex];
    send(beginPacket);
    for (const wire of observers) if (wire.open) wire.send(beginPacket);
    initial = journal.cursor;
    broadcastRace(["checkpoint", hostEpoch, generations, initial, null]);
    shareStandby();
    // A silent peer connection may remain open well beyond the recovery budget.
    // Include results, where the simulation sends no further ticks.
    function markPresence() {
      if (closed || departing) return;
      probeAuthority();
      if (closed) return;
      later(markPresence, 500);
    }
    later(markPresence, 500);
    launch(humans, settings);
  };
  // Peer IDs go only to currently controlling guests. Keep the roster out
  // of both the public replay and the Watch broadcast.
  function shareStandby() {
    if (closed || departing || !journal) return;
    const current = [];
    for (const [seat, wire] of wires) {
      const membership = guests.get(seat)?.controller;
      if (membership && wire.open) current.push({ seat, membership, peer: wire.peer });
    }
    const roster = standbyRoster(hostEpoch, ++rosterRevision, current);
    if (roster) for (const { seat } of current) wires.get(seat)?.send(roster);
  }
  function controller(id: number, member: number) {
    options.onController(id, !member);
    send(["controller", options.eventFrame().round, id, member]);
    if (!member) shareStandby();
  }
  function checkGuests() {
    if (!guests.size || !authorized()) return;
    const now = performance.now();
    const frame = options.eventFrame();
    for (const [id, guest] of guests) {
      if (!guest.sample(frame, now)) continue;
      controller(id, 0);
      wires.get(id)?.close();
    }
  }
  function connect(code: string, host: boolean, attempt = 0) {
    if (!canUseRooms || closed || active || (peer && !attempt)) return;
    if (!navigator.onLine) {
      output.textContent = "Offline. Reconnect and try again. Settings are available here.";
      if (!host) input.focus();
      return;
    }
    if (!host) retry.href = lobbyUrl + "&code=" + encodeURIComponent(code);
    const sandbox = /^[0-9]{4}$/.test(code);
    sandboxCode = sandbox ? code : undefined;
    const key = !host && !sandbox && !watching ? matchingSeatKey(code) : undefined;
    if (host) {
      hostSettings = sandbox ? sandboxSettings : panel.read(replay === undefined);
      if (!hostSettings) return;
      opening = sandbox ? undefined : openingPolicy(replay);
      invitation = {
        mode: sandbox ? "Sandbox" : "Race",
        watching: false,
        seats: 1,
        build: roomRevision,
        shareItems: hostSettings.shareItems,
        ...(opening ?? { policy: "Room" as const, seed: null }),
      };
      showRules(invitation);
    }
    panel.lock(host && !sandbox);
    seed = roomSeed(code);
    form.hidden = true;
    protectRoom();
    atlas.hidden = sandbox || watching || routes.length === 0;
    leave.textContent = "Leave room";
    leave.href = lobbyUrl;
    help.textContent = watching
      ? "You can watch the shared course without taking a seat."
      : sandbox
        ? "Up to six players can join the sandbox at any time."
        : host
          ? "Share the code. Start anytime with CPU racers or wait for six."
          : "Keep this tab active. P1 starts the match.";
    output.textContent = "Connecting…";
    if (!attempt)
      deadline = later(() => fail("Room unavailable. Check the code or network."), 20000);
    const p = host ? new Peer(address(code)) : new Peer();
    peer = p;
    // Scope membership to this host incarnation, separately from course
    // entropy. Reclaiming a reserved seat always creates a new stream.
    const epoch = host
      ? new DataView(crypto.getRandomValues(new Uint8Array(4)).buffer).getUint32(0) || 1
      : 0;
    if (host) {
      hostEpoch = epoch;
      hostCode = code;
    }
    let membership = 0;
    function binding(seat: number, generation: number, member: number): EventBinding {
      return {
        game: code,
        mode: sandbox ? "Sandbox" : "Race",
        shareItems: invitation!.shareItems,
        seat,
        epoch: generation,
        membership: member,
      };
    }
    function report() {
      const n = wires.size + 1;
      if (invitation) showRules({ ...invitation, seats: n });
      const audience = observers.size ? " · " + observers.size + " watching" : "";
      output.textContent = "Share code " + code + " · P1 · " + n + "/6" + audience;
      send(["count", n, observers.size]);
      for (const wire of observers) if (wire.open) wire.send(["count", n, observers.size]);
      start.hidden = false;
      start.disabled = reservations.size > 0;
      start.textContent = start.disabled
        ? "Waiting for reconnect…"
        : n === 6
          ? "Start match"
          : "Start with " + (6 - n) + " CPU";
      if (n === 6) start.click();
    }
    function attach(wire: DataConnection) {
      let id = -1;
      let observer = false;
      let pendingReplay: Cursor | undefined;
      let reviewing: Cursor | undefined;
      let refused = false;
      let boundEpoch = 0;
      let member = 0;
      let disconnectTimer: ReturnType<typeof setTimeout>;
      let offered: Invitation | undefined;
      let confirmation: ReturnType<typeof setTimeout> | undefined;
      let acceptedRules = false;
      let confirmedRole: ReturnType<typeof assignedRole>;
      let accept: ReturnType<typeof eventReceiver<boolean | void>> | undefined;
      let count: number | undefined;
      const lost = () => {
        clearResultTimer(wire);
        cancelTimer(confirmation);
        offered = undefined;
        cancelTimer(disconnectTimer);
        if (!authorized()) return;
        if (host && departing) return acknowledgeClosure(wire);
        if (!host) {
          if (departing) return finishDeparture();
          if (sandbox && active) fail("Sandbox closed. P1 disconnected.");
          else if (!watching && seat > 0 && !sandbox) {
            retry.href = rejoinUrl;
            retry.textContent = "Rejoin this seat";
            if (!electSuccessor())
              authorityLost("Connection lost. Rejoin from this tab within 15 seconds.");
          } else if (!active && seat > 0) void versionHelp("lost");
          else fail("Host disconnected or room full.");
          return;
        }
        if (observer) {
          observers.delete(wire);
          if (!active) report();
          return;
        }
        if (wires.get(id) !== wire) return;
        wires.delete(id);
        lease?.retire(id, member);
        if (!active) generations[id] = 0;
        if (sandbox) {
          changeSeat(id, false);
          return;
        }
        if (active) {
          if (guests.get(id)?.disconnect(member, performance.now())) controller(id, 0);
          return;
        }
        if (seatKeys.has(id)) {
          const timer = later(() => {
            reservations.delete(id);
            seatKeys.delete(id);
            votes.delete(id);
            report();
          }, seatHoldMs);
          reservations.set(id, { timer, until: Date.now() + seatHoldMs });
          report();
        } else {
          votes.delete(id);
          report();
        }
      };
      wire.on("close", lost);
      wire.on("error", lost);
      // Abrupt tab closure can leave the data channel open long after ICE
      // disconnects. Give transient network changes time to recover first.
      if (sandbox || host)
        wire.on("iceStateChanged", (state) => {
          cancelTimer(disconnectTimer);
          if (state === "disconnected" && wire.open)
            disconnectTimer = later(() => wire.close(), 3000);
        });
      wire.on("open", () => {
        if (p !== peer || !authorized()) return wire.close();
        if (!host) {
          wires.set(0, wire);
          return;
        }
        const revision =
          typeof wire.metadata === "string" ? wire.metadata : wire.metadata?.revision;
        if (revision !== roomRevision || !invitation) {
          reject(mismatch);
          if (!sandbox) void versionHelp("host");
          return;
        }
        if (sandbox && wire.metadata?.watch === true) return reject("Use Join for a sandbox.");
        offered = { ...invitation, seats: wires.size + 1, watching: wire.metadata?.watch === true };
        wire.send(["rules", offered]);
        confirmation = later(() => {
          offered = undefined;
          wire.close();
        }, 12000);
      });
      function reject(reason: string) {
        wire.send(["reject", reason, roomRevision]);
        later(() => wire.close(), 500);
      }
      function admit() {
        if (!wire.open || closed || departing || peer !== p) return;
        if (wire.metadata?.watch === true) {
          const reason =
            wire.metadata.revision !== roomRevision
              ? mismatch
              : sandbox
                ? "Use Join for a sandbox."
                : observers.size >= watchCountLimit
                  ? "The audience is full."
                  : journal && !journal.available
                    ? "Watch is full for this match. Try again for the next match."
                    : "";
          if (reason) {
            wire.send(["reject", reason, roomRevision]);
            later(() => wire.close(), 500);
            return;
          }
          observer = true;
          observers.add(wire);
          wire.send(["watch"]);
          if (beginPacket) {
            recover(beginPacket);
          } else report();
          return;
        }
        const token = wire.metadata?.token;
        const supplied =
          !sandbox && typeof token === "string" && seatToken(token) ? token : undefined;
        const prior = supplied
          ? [...seatKeys].find(([, saved]) => saved === supplied)?.[0]
          : undefined;
        if (prior !== undefined && wires.has(prior))
          return reject("That seat still has a connection. Try again.");
        const reservation = prior !== undefined ? reservations.get(prior) : undefined;
        const reclaim = reservation && reservation.until > Date.now() ? reservation : undefined;

        if ((!active || sandbox) && wires.size >= 5) return reject("Room full.");
        if (active && !sandbox) {
          if (
            prior === undefined ||
            !journal?.available ||
            !guests.get(prior)?.claim(supplied, membership + 1, performance.now())
          )
            return reject("Room already playing. Try Watch.");
          id = prior;
        } else if (reclaim && prior !== undefined) {
          cancelTimer(reclaim.timer);
          reservations.delete(prior);
          id = prior;
        } else {
          id = 1;
          while (wires.has(id) || reservations.has(id)) id++;
          if (id > 5) return reject("All seats are taken or reserved. Try Watch.");
        }
        wires.set(id, wire);
        if (supplied) seatKeys.set(id, supplied);
        const vote = wire.metadata?.route;
        if (!sandbox && !active && Number.isInteger(vote) && routes[vote]) votes.set(id, vote);
        member = ++membership;
        if (!active) generations[id] = member;
        accept = eventReceiver<boolean | void>(binding(id, epoch, member));
        wire.send(["seat", id, epoch, membership]);
        if (sandbox) {
          // Every guest starts from P1 alone. Its ordered replay follows
          // begin and ends with the new seat entering the running world.
          wire.send(["begin", [0], sandboxSettings]);
          changeSeat(id, true);
        } else if (active && beginPacket) {
          recover([...beginPacket, "recover"]);
        } else report();
      }
      function recover(begin: unknown[]) {
        const replay = journal?.replay();
        if (!journal || !replay) return reject("Replay unavailable. Try the next match.");
        pendingReplay = journal.cursor;
        wire.send(begin);
        wire.send(["checkpoint", epoch, generations, initial, pendingReplay]);
        for (const diff of replay) wire.send(diff);
        wire.send(["caught-up", pendingReplay]);
        confirmation = later(() => wire.close(), 30000);
      }

      let admission: ReturnType<typeof admitStart>;
      let target: unknown;
      let receipt: Cursor | undefined;
      function replayFailed() {
        if (closed) return;
        if (seat > 0 && !watching) {
          retry.href = rejoinUrl;
          retry.textContent = "Rejoin this seat";
        }
        fail("Race replay interrupted. Reconnect to recover.");
      }
      let observedEpoch = 0;
      let lastPulse = 0;
      let lastContact = 0;
      function electSuccessor() {
        if (
          closed ||
          fenced ||
          departing ||
          !active ||
          host ||
          sandbox ||
          watching ||
          replaying ||
          !standby ||
          !journal ||
          !invitation ||
          seat <= 0 ||
          journal.controllers[seat] !== member
        )
          return false;
        const peers = standby.peers();
        const members = journal.members;
        if ((peers.length + 1) * 2 <= members.filter(Boolean).length) return false;
        const checkpoint = journal.cursor;
        const shareItems = invitation.shareItems;
        const mesh = standby;
        const current = journal;
        const local = { ...binding(seat, boundEpoch, member), controller: member };
        const ballot = succession({
          send: (id, raw) => mesh.send(id, raw),
          stop: () => fail("Players could not agree on a new host. The race stopped."),
          data: (from, raw) => continuation?.receive(from, raw),
          install(decision) {
            if (closed || departing || !recovering || !current.transfer(decision, checkpoint))
              return false;
            authority = decision.authority;
            continuation = raceContinuation({
              journal: current,
              seat,
              authority,
              game: code,
              shareItems,
              now: () => performance.now(),
              eventFrame: options.eventFrame,
              receive,
              onSettled: options.onSettled,
              onController: options.onController,
              fail,
              sendTo: (id, packet) => {
                ballot.send(id, packet);
              },
            });
            if (!continuation) return false;
            recovering = false;
            dialog.close();
            for (const [i, generation] of before.entries())
              if (generation && !current.controllers[i]) options.onController(i, true);
            options.onTransfer();
            return continuation.tick(performance.now());
          },
        });
        const before = current.controllers;
        if (
          !ballot.begin(
            { game: code, epoch: boundEpoch, shareItems, members, authority, checkpoint },
            local,
            peers,
            lastContact,
          )
        )
          return false;
        recovery = ballot;
        fenced = recovering = true;
        options.releaseInputs();
        wires.delete(0);
        wire.close();
        output.textContent = "Host disconnected. Checking the last shared race time…";
        help.hidden = false;
        help.textContent =
          "Your controls are frozen. The players have up to 13 seconds to agree on a new host.";
        leave.hidden = false;
        leave.textContent = "Leave room";
        leave.href = options.home ?? lobbyUrl;
        if (!dialog.open) dialog.showModal();
        function poll() {
          if (closed || departing) return;
          const now = performance.now();
          if (continuation) continuation.tick(now);
          else ballot.tick(now);
          if (!closed) later(poll, recovering ? 75 : 250);
        }
        poll();
        return true;
      }
      function checkPresence() {
        if (closed || departing || fenced) return;
        if (performance.now() - lastContact >= 5000) return lost();
        later(checkPresence, 500);
      }
      function readHeader(raw: unknown[]) {
        const [, generation, members, start, end] = raw;
        if (
          !admission ||
          !invitation ||
          invitation.policy === "Room" ||
          raw[0] !== "checkpoint" ||
          raw.length !== 5 ||
          typeof generation !== "number" ||
          !Array.isArray(members) ||
          members.length !== 6 ||
          !members.every((value, i) => !!value === admission!.humans.includes(i)) ||
          (!watching &&
            (generation !== boundEpoch ||
              (replaying ? members[seat] >= member : members[seat] !== member))) ||
          (replaying ? !end : end !== null)
        )
          return replayFailed();
        journal = raceCheckpoint({
          game: code,
          epoch: generation,
          build: invitation.build,
          policy: invitation.policy,
          shareItems: invitation.shareItems,
          seed: admission.settings.mapSeed!,
          roomSeed: seed,
          members,
        });
        if (!journal || !journal.matches(start)) return replayFailed();
        observedEpoch = generation;
        lastContact = performance.now();
        later(checkPresence, 500);
        target = end;
        if (!replaying) cancelTimer(confirmation);
      }
      function applyRace(raw: unknown[]) {
        if (raw[0] === "standby" && journal && !watching && !replaying) {
          standby ??= standbyLinks(
            binding(seat, boundEpoch, member),
            p.id,
            (target, metadata) => {
              if (closed || departing || peer !== p || !p.open || p.disconnected || p.destroyed)
                return;
              return p.connect(target, {
                label: "race-standby-v1",
                reliable: true,
                serialization: "json",
                metadata,
              });
            },
            {
              data: (peer, raw) => recovery?.receive(peer, raw, performance.now()),
              lost: (peer) => {
                recovery?.lost(peer);
                continuation?.lost(peer.seat);
              },
            },
          );
          // Standby traffic grants no command authority or host liveness.
          if (!standby?.approve(raw)) return replayFailed();
          return;
        }
        if (!journal) return replayFailed();
        if (
          raw[0] === "caught-up" &&
          raw.length === 2 &&
          replaying &&
          !receipt &&
          journal.matches(target) &&
          journal.matches(raw[1])
        ) {
          receipt = journal.cursor;
          wire.send(["caught-up", receipt]);
          return;
        }
        if (
          raw[0] === "review" &&
          !watching &&
          replaying &&
          receipt &&
          raw.length === 2 &&
          cursorMatches(receipt, raw[1])
        ) {
          cancelTimer(confirmation);
          resume.hidden = resume.disabled = help.hidden = false;
          help.setAttribute("aria-live", "off");
          let shown = options.eventFrame();
          showSeat = () => {
            shown = options.eventFrame();
            const { round, phase } = shown;
            const stage = phase === "result" ? "Result" : phase === "race" ? "Race" : "Ready";
            const title =
              "P" + (seat + 1) + " · CPU cover · Round " + ((round % 6) + 1) + " · " + stage;
            if (output.textContent !== title) output.textContent = title;
            const details = options.seatSummary(seat);
            if (help.textContent !== details) help.textContent = details;
          };
          resume.onclick = () => {
            if (resume.disabled || closed || !wire.open) return;
            resume.disabled = true;
            wire.send(["takeSeat", shown.round, shown.phase]);
            confirmation = later(replayFailed, 15000);
          };
          showSeat();
          resume.focus();
          return;
        }
        if (
          raw[0] === "resume" &&
          (watching
            ? raw.length === 2
            : !!showSeat && resume.disabled && raw.length === 3 && seatToken(raw[2])) &&
          replaying &&
          receipt &&
          cursorMatches(receipt, raw[1])
        ) {
          cancelTimer(confirmation);
          if (!watching) {
            try {
              sessionStorage.setItem("gtfm.match-seat." + code, String(raw[2]));
            } catch {
              /* This tab cannot retain another reservation. */
            }
          }
          showSeat = undefined;
          resume.hidden = true;
          resume.onclick = null;
          options.releaseInputs();
          replaying = false;
          dialog.close();
        } else if (raw[0] === "sync" || raw[0] === "rejectCrossing") {
          if (!replaying) receive(0, raw);
          return;
        } else if (
          !journal.apply(raw, (packet) => packet[0] === "settled" || receive(0, packet) === true)
        )
          return replayFailed();
        if (journal.settled) options.onSettled();
        if (!watching && !replaying && journal.provisional)
          wire.send(["finishAck", journal.cursor]);
      }
      // Replay at most one frame budget at a time. Live diffs join the end
      // of this same ordered stream until P1 confirms the applied cursor.
      const backlog: unknown[][] = [];
      let index = 0;
      function incoming(raw: unknown[]) {
        if (!journal) return readHeader(raw);
        if (!replaying) return applyRace(raw);
        if (backlog.length >= 20000) return replayFailed();
        backlog.push(raw);
        replayFrame ??= () => {
          const until = performance.now() + 12;
          while (!closed && index < backlog.length) {
            applyRace(backlog[index++]);
            if (replaying && performance.now() >= until) return;
          }
          index = backlog.length = 0;
          replayFrame = undefined;
        };
      }

      wire.on("data", (raw) => {
        if (closed || peer !== p || !authorized()) return;
        if (!host && journal && !departing && performance.now() - lastContact >= 5000)
          return lost();
        if (
          !Array.isArray(raw) ||
          (raw.length > 10 && !(host && active && raw.length === 14 && raw[0] === "event"))
        ) {
          if (!host && !active && !departing) fail(changedRules);
          else if (!host && active && !sandbox && !departing) replayFailed();
          return;
        }
        if (host && departing) {
          if (raw.length === 1 && raw[0] === "closedAck") acknowledgeClosure(wire);
          return;
        }
        if (!host && departing) {
          if (raw[0] === "departed") finishDeparture();
          return;
        }
        if (!host && !sandbox && raw.length === 1 && raw[0] === "roomClosed") {
          wire.send(["closedAck"]);
          // An explicit, acknowledged shutdown is final. Only an unknown
          // disconnect can transfer authority to a backup connection.
          fail("P1 closed the room. Ask for a new code.");
          return;
        }
        if (host) {
          if (offered) {
            cancelTimer(confirmation);
            const offer = offered;
            offered = undefined;
            if (
              raw.length !== 2 ||
              raw[0] !== "acceptRules" ||
              !acceptsInvitation(raw[1], offer) ||
              raw[1].seats !== offer.seats ||
              raw[1].shareItems !== offer.shareItems ||
              raw[1].policy !== offer.policy ||
              raw[1].seed !== offer.seed
            )
              return reject(changedRules);
            return admit();
          }
          if (observer ? !observers.has(wire) : wires.get(id) !== wire) return;
          if (lease && raw[0] === "present") {
            if (
              !observer &&
              !pendingReplay &&
              (reviewing || guests.get(id)?.controller === member)
            ) {
              const cursor = lease.confirm(id, member, raw, performance.now());
              if (cursor) completeResult(cursor);
            }
            return;
          }
          if (pendingReplay && !departing && raw[0] !== "depart") {
            // Seat assignment can queue one pre-start route choice before
            // the returning client learns the match is already underway.
            if (refused || raw[0] === "route") return;
            if (
              raw.length !== 2 ||
              raw[0] !== "caught-up" ||
              !cursorMatches(pendingReplay, raw[1])
            ) {
              refused = true;
              return wire.send(["replayFailed"]);
            }
            cancelTimer(confirmation);
            if (observer) wire.send(["resume", pendingReplay]);
            else {
              if (!guests.get(id)?.caughtUp(member) || !lease?.review(id, member))
                return wire.close();
              reviewing = pendingReplay;
              wire.send(["review", reviewing]);
            }
            pendingReplay = undefined;
            return;
          }
          if (observer) return;
          if (!sandbox && raw.length === 1 && raw[0] === "depart") {
            seatKeys.delete(id);
            votes.delete(id);
            wires.delete(id);
            lease?.retire(id, member);
            if (!active) generations[id] = 0;
            wire.send(["departed"]);
            if (active) {
              clearResultTimer(wire);
              if (guests.get(id)?.disconnect(member, performance.now(), true)) controller(id, 0);
              later(() => wire.close(), 800);
            } else {
              report();
              later(() => wire.close(), 800);
            }
            return;
          }
          if (reviewing) {
            // A stale press cannot take over a different round or phase.
            // Continue streaming the CPU's decisions until a fresh choice.
            if (raw.length !== 3 || raw[0] !== "takeSeat") return;
            const frame = options.eventFrame();
            if (raw[1] !== frame.round || raw[2] !== frame.phase)
              return wire.send(["review", reviewing]);
            const fresh = newSeatKey();
            if (
              !guests
                .get(id)
                ?.resume(member, { round: raw[1], phase: raw[2] }, frame, fresh, performance.now())
            )
              return wire.close();
            seatKeys.set(id, fresh);
            controller(id, member);
            wire.send(["resume", reviewing, fresh]);
            shareStandby();
            reviewing = undefined;
            return;
          }
          if (active && !sandbox && raw.length === 2 && raw[0] === "finishAck") {
            if (
              journal?.provisional &&
              journal.matches(raw[1]) &&
              guests.get(id)?.controller === member &&
              pendingAcks.delete(id)
            ) {
              clearResultTimer(wire);
              journal.acknowledge(id, member, raw[1]);
              if (!pendingAcks.size) probeAuthority();
            }
            return;
          }
          if (active) {
            const frame = options.eventFrame();
            if (
              raw[0] === "echo" &&
              raw.length === 5 &&
              frame.phase === "ready" &&
              raw[1] === frame.round &&
              Number.isFinite(raw[2]) &&
              Number.isFinite(raw[3]) &&
              (raw[4] === null || Number.isFinite(raw[4]))
            ) {
              receive(id, raw);
              return;
            }
            const guest = guests.get(id);
            const now = performance.now();
            if (guest?.sample(frame, now)) {
              controller(id, 0);
              return wire.close();
            }
            if (!sandbox && guest?.controller !== member) return;
            const accepted = accept?.(frame, raw, receive, (reason, round) => {
              if (wire.open && round === frame.round)
                wire.send(["rejectCrossing", round, id, reason]);
            });
            if (accepted && !accepted.duplicate) guest?.sample(frame, now, member);
          } else if (raw.length === 2 && raw[0] === "route") {
            if (raw[1] === -1) votes.delete(id);
            else if (Number.isInteger(raw[1]) && routes[raw[1]]) votes.set(id, raw[1]);
          }
        } else if (active) {
          if (sandbox) receive(0, raw);
          else if (
            journal &&
            raw.length === 3 &&
            raw[0] === "presence" &&
            raw[1] === observedEpoch &&
            Number.isSafeInteger(raw[2]) &&
            raw[2] > lastPulse
          ) {
            const receipt = presenceReply(raw, observedEpoch, member, lastPulse);
            if (receipt && !watching && (!replaying || showSeat)) wire.send(receipt);
            lastPulse = raw[2];
            lastContact = performance.now();
          } else {
            incoming(raw);
            if (journal && !closed && raw[0] === "diff") lastContact = performance.now();
          }
        } else if (raw[0] === "reject") {
          if (raw[1] === mismatch || raw[1] === "Refresh to match the host version.")
            void versionHelp("rejected", raw[2]);
          else fail(String(raw[1]).slice(0, 80));
        } else if (raw[0] === "rules") {
          if (
            raw.length !== 2 ||
            invitation ||
            !acceptsInvitation(raw[1], {
              build: roomRevision,
              mode: sandbox ? "Sandbox" : "Race",
              watching,
            })
          )
            return fail(changedRules);
          const facts = raw[1];
          invitation = facts;
          showRules(facts);
          // Leave the rules visible before the last seat can trigger automatic Ready.
          confirmation = later(() => {
            if (closed || !wire.open || peer !== p) return;
            acceptedRules = true;
            wire.send(["acceptRules", facts]);
          }, 1000);
        } else if (!acceptedRules || !invitation) {
          fail(changedRules);
        } else if (confirmedRole === undefined) {
          if (
            !watching &&
            (raw.length !== 4 ||
              !raw.slice(2).every((n) => Number.isInteger(n) && n > 0 && n <= 0xffff_ffff))
          )
            return fail(changedRules);
          const role = assignedRole(watching ? raw : raw.slice(0, 2), watching);
          if (role === undefined) return fail(changedRules);
          confirmedRole = role;
          if (role === "watch") {
            output.textContent = "Watching " + code + " · Waiting for P1";
            return;
          }
          seat = role;
          boundEpoch = raw[2];
          member = raw[3];
          encode = eventSender(binding(role, boundEpoch, member));
          if (!sandbox) {
            rejoinUrl = lobbyUrl + "&action=join&code=" + code;
            exit?.rejoin(rejoinUrl);
          }
          routeChoice.dispatchEvent(new Event("change"));
        } else if (raw[0] === "count") {
          const next = lobbyCount(raw, invitation);
          if (next === undefined) return fail(changedRules);
          // P1 can wait indefinitely in a partial lobby. At six seats
          // Ready is automatic, so a missing start is a connection failure.
          if (next < 6) cancelTimer(deadline);
          else if (count !== 6) {
            cancelTimer(deadline);
            deadline = later(() => fail("Room did not start. Reconnect and try again."), 20000);
          }
          count = next;
          const audience = raw[2] ? " · " + raw[2] + " watching" : "";
          showRules({ ...invitation, seats: count });
          output.textContent =
            "Room " +
            code +
            " · " +
            (watching ? "Watch" : "P" + (seat + 1)) +
            " · " +
            count +
            "/6" +
            audience;
        } else {
          const opening = admitStart(raw, {
            facts: invitation,
            role: confirmedRole,
            code,
            routes,
            count,
            returning: key?.returning === true,
          });
          if (!opening) return fail(changedRules);
          cancelTimer(deadline);
          setRoute(opening.route);
          replaying = opening.recovering || (watching && count === undefined);
          if (!sandbox) {
            admission = opening;
            confirmation = later(replayFailed, 30000);
          }
          launch(opening.humans, opening.settings);
        }
      });
    }
    p.on("open", () => {
      if (closed || peer !== p || active) return;
      if (host) {
        seat = 0;
        cancelTimer(deadline);
        if (sandbox) launch([0], sandboxSettings);
        else report();
      } else
        attach(
          p.connect(address(code), {
            reliable: true,
            serialization: "json",
            metadata:
              watching || key
                ? {
                    watch: watching,
                    route: Number(routeChoice.value),
                    revision: roomRevision,
                    token: key?.token,
                  }
                : roomRevision,
          }),
        );
    });
    p.on("connection", (wire) => {
      if (closed || departing || peer !== p) wire.close();
      else if (host) attach(wire);
      else if (standby && wire.label === "race-standby-v1") standby.accept(wire);
      else wire.close();
    });
    p.on("error", (e) => {
      if (closed || peer !== p) return;
      // The signalling server reserves the code. A colliding host must
      // choose another before entering play or showing the code to anyone.
      if (sandbox && host && !active && e.type === "unavailable-id" && attempt < 5) {
        connect(newSandboxCode(), true, attempt + 1);
        p.destroy();
        return;
      }
      if (sandbox && host && active && e.type === "unavailable-id") {
        fail("Sandbox code lost. Start a new sandbox to get a fresh code.");
        return;
      }
      if (!active || p.destroyed || p.disconnected)
        fail(
          e.type === "peer-unavailable"
            ? "Room not found. Check the code or request a new one."
            : !navigator.onLine
              ? "Offline. Reconnect and try again."
              : host
                ? "Could not connect. Try hosting again."
                : "Could not reach the room. Try again.",
        );
    });
    p.on("close", () => {
      if (peer === p) fail("Connection closed.");
    });
    p.on("disconnected", () => {
      if (closed || peer !== p) return;
      if (!active) fail("Room disconnected.");
      // Existing data channels survive a signalling interruption. Restore
      // the host's registration so new players can still find this sandbox.
      else if (sandbox && host)
        later(() => {
          if (!closed && !p.destroyed && p.disconnected) p.reconnect();
        }, 1500);
    });
  }
  hostButton.onclick = () => {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) =>
      String.fromCharCode(65 + (n % 26)),
    ).join("");
    connect(code, true);
  };
  const mode = form.querySelector<HTMLSelectElement>("#roomMode")!;
  const watch = form.querySelector<HTMLButtonElement>("#watchRoom")!;
  function clearCodeError() {
    if (!input.hasAttribute("aria-invalid")) return;
    input.removeAttribute("aria-invalid");
    help.textContent = "";
  }
  input.oninput = clearCodeError;
  mode.onchange = () => {
    clearCodeError();
    watch.hidden = watch.disabled = mode.value === "estuary";
    input.pattern = mode.value === "race" ? "[A-Za-z]{6}|[0-9]{4}" : "[A-Za-z]{6}";
    input.title =
      mode.value === "race"
        ? "4 digits for Sandbox or 6 letters for a match"
        : "6 letters for a match";
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!canUseRooms || active || closed || peer) return;
    const wantsWatch = (e.submitter as HTMLButtonElement | null)?.id === "watchRoom";
    if (wantsWatch && mode.value === "estuary") return;
    const code = roomCode(input.value, wantsWatch || mode.value !== "race");
    if (!code) {
      input.setAttribute("aria-invalid", "true");
      help.textContent = wantsWatch
        ? "Enter the six letters from P1 to watch a match."
        : mode.value === "race"
          ? "Enter exactly six letters for a race or four digits for Sandbox."
          : "Enter exactly six letters for this room.";
      input.focus();
      return;
    }
    input.removeAttribute("aria-invalid");
    input.value = code;
    // The mode is a deliberate choice. Never probe a second room with the same code.
    if (mode.value === "estuary") return location.assign("?estuary=" + code);
    if (mode.value === "quick")
      return location.assign("?quick=" + code + (wantsWatch ? "&watch=1" : ""));
    watching = wantsWatch;
    connect(code, false);
  };
  const codes = query.getAll("code");
  input.value = invitationDraft(codes);
  const correction = readReturn(new URL(location.href));
  if (correction) {
    history.replaceState(history.state, "", location.pathname);
    input.value = correction.draft;
    mode.value = correction.mode;
    mode.dispatchEvent(new Event("change"));
    mode.focus();
    mode.scrollIntoView({ block: "center" });
  }
  const ambiguous = codes.length > 1;
  if (ambiguous) {
    input.setAttribute("aria-invalid", "true");
    help.textContent = "This link has more than one code. Enter one room code.";
  }
  const action = ambiguous ? null : query.get("action");
  const selector =
    action === "host"
      ? "form button"
      : action === "watch"
        ? "#watchRoom"
        : action === "join"
          ? ".joinRoom button"
          : action === "demo"
            ? "#demo"
            : action === "solo"
              ? "#soloRace"
              : "";
  // Resolve before removing Host. A host link must never fall through to Solo.
  const launchButton = selector ? dialog.querySelector<HTMLButtonElement>(selector) : null;
  if (!canUseRooms) {
    hostButton.remove();
    form.querySelector("#sandbox")?.remove();
    const note = form.querySelector(".homeExplore .homeNote");
    if (note) note.textContent = "Edit a course in Studio or try Classic.";
    const reason = roomNotice(input.value, "Solo and Demo work here.");
    form.querySelector(".homeJoin")?.replaceChildren(reason);
    if (input.value || action === "host") reason.scrollIntoView({ block: "nearest" });
    else dialog.querySelector<HTMLButtonElement>("#soloRace")?.focus({ preventScroll: true });
  }
  if (launchButton?.isConnected) queueMicrotask(() => launchButton.click());
  return {
    connection,
    checkGuests,
    startStudio() {
      local([0]);
    },
    get invitation() {
      return invitation;
    },
    get route() {
      return routes[routeIndex];
    },
    get watching() {
      return watching;
    },
    get settled() {
      // A closed room still needs the last settled result for its recap.
      if (!closed && lease && !authorized()) return false;
      return !journal || journal.settled;
    },
    catchUp() {
      replayFrame?.();
      if (!closed) showSeat?.();
      return replaying;
    },
    get replaying() {
      return replaying;
    },
    get seed() {
      return seed;
    },
    get authority() {
      return authority;
    },
    get isAuthority() {
      return seat === authority && !watching;
    },
    get seat() {
      return seat;
    },
    get recovering() {
      return recovering && !closed;
    },
    get live() {
      if (continuation) return !closed && continuation.tick(performance.now());
      // Check before the first animation frame after a suspended tab.
      return active && authorized();
    },
    get sandboxCode() {
      return sandboxCode;
    },
    sendTo(id: number, packet: unknown[]) {
      if (continuation) return continuation.sendTo(id, packet);
      const wire = wires.get(id);
      if (wire?.open && authorized()) wire.send(packet);
    },
    replaceUrl(url: string) {
      if (exit) exit.rejoin(url);
      else window.history.replaceState(window.history.state, "", url);
    },
    leave() {
      if (exit && !closed) exit.ask();
      else leaveNow();
    },
    send,
    fail,
  };
}
