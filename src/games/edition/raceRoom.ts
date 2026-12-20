import { devPanel, validSettings, type MatchSettings } from "./devPanel";
import { portraitTest } from "./landscape";
import Peer, { type DataConnection } from "peerjs";
import { names, portrait } from "./millwater";

declare const __BUILD__: { sha: string };
const address = (code: string) => "gtfm-river-" + code;
const mismatch = "Different game versions. Reload the game and ask P1 for a new code.";
type Receive = (seat: number, packet: unknown[]) => void;

// Like Classic, the host binds each connection to a seat. Only that connection
// can provide the seat's controls. Freeze the roster at launch so every peer simulates the same CPU seats.
export function raceRoom(receive: Receive, begin: (humans: number[], settings: MatchSettings) => void) {
  const dialog = document.createElement("dialog");
  dialog.id = "raceRoom";
  dialog.setAttribute("aria-labelledby", "roomTitle");
  dialog.innerHTML = `<h2 id="roomTitle">GTFM_Party</h2>
    <div class="edition-line">Millwater &nbsp; / &nbsp; Morning edition &nbsp; / &nbsp; Six rounds</div>
    <div class="passes">${names.map((name, i) => `<div><img alt="" src="${portrait(i)}"><b>P${i + 1}</b> ${name}</div>`).join("")}</div>
    <p>Take turns placing obstacles. The river is too wide to jump.<br>Each racer creates a crossing with words and races to the flag.<br>
    Finish your own challenge or lose 5 points.</p>
    <form><button type="button">Host a match</button><button type="button" id="soloRace">Solo</button><button type="button" id="demo">Demo</button>
    <input aria-label="Room code" maxlength="6" placeholder="CODE" required pattern="[A-Za-z]{6}" autocapitalize="characters" spellcheck="false" autocomplete="off">
    <button>Join</button></form>
    <output aria-live="polite"></output><button id="startRoom" hidden>Start match</button>
    <p id="roomHelp">CPU racers fill empty slots. Demo plays all six.</p>
    <a id="retryRoom" href="?online" hidden>Try again</a> <a id="leaveRoom" href="?party">Other modes</a>`;
  document.body.append(dialog);
  dialog.oncancel = (e) => e.preventDefault();
  const form = dialog.querySelector("form")!;
  const start = dialog.querySelector<HTMLButtonElement>("#startRoom")!;
  const output = dialog.querySelector("output")!;
  const input = dialog.querySelector("input")!;
  const help = dialog.querySelector<HTMLElement>("#roomHelp")!;
  const retry = dialog.querySelector<HTMLAnchorElement>("#retryRoom")!;
  const leave = dialog.querySelector<HTMLAnchorElement>("#leaveRoom")!;
  const panel = devPanel(dialog);
  dialog.showModal();
  const lobbyUrl = portraitTest ? "?portrait&online" : "?online";
  retry.href = lobbyUrl;
  const wires = new Map<number, DataConnection>();
  let peer: Peer | undefined,
    active = false,
    closed = false;
  let seat = -1;
  let deadline: ReturnType<typeof setTimeout>;
  function fail(reason: string) {
    if (closed) return;
    closed = true;
    start.hidden = true;
    clearTimeout(deadline);
    peer?.destroy();
    output.textContent = reason;
    help.hidden = true;
    retry.hidden = false;
    leave.hidden = true;
    if (!dialog.open) dialog.showModal();
  }
  function send(packet: unknown[]) {
    if (closed) return;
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
      const { sha } = await response.json();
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
          sha === hostSha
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
    active = true;
    dialog.close();
    begin(humans, settings);
  }
  let seed = 0;
  let hostSettings: MatchSettings | undefined;
  function local(humans: number[]) {
    const settings = panel.read();
    if (!settings) return;
    seed = Math.floor(Math.random() * 65536);
    seat = 0;
    launch(humans, settings);
  }
  dialog.querySelector<HTMLButtonElement>("#demo")!.onclick = () => local([]);
  dialog.querySelector<HTMLButtonElement>("#soloRace")!.onclick = () => local([0]);
  start.onclick = () => {
    if (seat !== 0 || closed || active) return;
    const humans = [0, ...wires.keys()];
    if (!hostSettings) return;
    send(["begin", humans, hostSettings]);
    launch(humans, hostSettings);
  };
  function connect(code: string, host: boolean) {
    if (host) {
      hostSettings = panel.read();
      if (!hostSettings) return;
    }
    panel.lock(host);
    seed = parseInt(code, 36) % 65536;
    form.hidden = true;
    leave.textContent = "Leave room";
    leave.href = lobbyUrl;
    help.textContent = host
      ? "Share the code. Start anytime with CPU racers or wait for six."
      : "Keep this tab active. P1 starts the match.";
    output.textContent = "Connecting…";
    deadline = setTimeout(() => fail("Room unavailable. Check the code or network."), 20000);
    const p = host ? new Peer(address(code)) : new Peer();
    peer = p;
    function report() {
      const n = wires.size + 1;
      output.textContent = "Share code " + code + " · P1 · " + n + "/6";
      send(["count", n]);
      start.hidden = false;
      start.textContent = n === 6 ? "Start match" : "Start with " + (6 - n) + " CPU";
      if (n === 6) start.click();
    }
    function attach(wire: DataConnection) {
      let id = -1;
      const lost = () => {
        if (closed) return;
        if (!host) {
          if (!active && seat > 0) void versionHelp("lost");
          else fail("Host disconnected or room full.");
          return;
        }
        if (wires.get(id) !== wire) return;
        wires.delete(id);
        if (active) fail("P" + (id + 1) + " disconnected. Match stopped.");
        else report();
      };
      wire.on("close", lost);
      wire.on("error", lost);
      wire.on("open", () => {
        if (!host) {
          wires.set(0, wire);
          return;
        }
        const full = active || wires.size >= 5;
        if (full || wire.metadata !== __BUILD__.sha) {
          wire.send(full ? ["reject", "Room full."] : ["reject", mismatch, __BUILD__.sha]);
          if (!full) void versionHelp("host");
          setTimeout(() => wire.close(), 500);
          return;
        }
        id = 1;
        while (wires.has(id)) id++;
        wires.set(id, wire);
        wire.send(["seat", id]);
        report();
      });
      wire.on("data", (raw) => {
        if (closed || !Array.isArray(raw) || raw.length > 10) return;
        if (host) {
          if (active && wires.get(id) === wire) receive(id, raw);
        } else if (active) receive(0, raw);
        else if (raw[0] === "reject") {
          if (raw[1] === mismatch || raw[1] === "Refresh to match the host version.")
            void versionHelp("rejected", raw[2]);
          else fail(String(raw[1]).slice(0, 80));
        } else if (raw[0] === "seat" && Number.isInteger(raw[1]) && raw[1] >= 1 && raw[1] <= 5) {
          seat = raw[1];
          clearTimeout(deadline);
        } else if (seat > 0 && raw[0] === "count" && Number.isInteger(raw[1]))
          output.textContent = "Room " + code + " · P" + (seat + 1) + " · " + raw[1] + "/6";
        else if (
          seat > 0 &&
          raw[0] === "begin" &&
          Array.isArray(raw[1]) &&
          raw[1].includes(0) &&
          raw[1].includes(seat) &&
          validSettings(raw[2])
        )
          launch(raw[1], raw[2]);
      });
    }
    p.on("open", () => {
      if (host) {
        seat = 0;
        clearTimeout(deadline);
        report();
      } else
        attach(
          p.connect(address(code), {
            reliable: true,
            serialization: "json",
            metadata: __BUILD__.sha,
          }),
        );
    });
    p.on("connection", (wire) => (host ? attach(wire) : wire.close()));
    p.on("error", (e) => {
      if (!active || p.destroyed || p.disconnected)
        fail(
          e.type === "peer-unavailable"
            ? "Room not found."
            : "Could not connect. Try hosting again.",
        );
    });
    p.on("close", () => fail("Connection closed."));
    p.on("disconnected", () => {
      if (!active) fail("Room disconnected.");
    });
  }
  form.querySelector("button")!.onclick = () => {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) =>
      String.fromCharCode(65 + (n % 26)),
    ).join("");
    connect(code, true);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    connect(input.value.toUpperCase(), false);
  };
  return {
    get seed() {
      return seed;
    },
    get seat() {
      return seat;
    },
    get live() {
      return active && !closed;
    },
    send,
    fail,
  };
}
