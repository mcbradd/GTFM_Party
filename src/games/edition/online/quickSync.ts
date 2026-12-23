import type { pinFerry } from "../maker/opening.ts";
import type { QuickOrders } from "../maker/orders.ts";
import {
  type Boundary,
  type FrameCommand,
  quickRotation,
  sameBoundary,
} from "../maker/rotation.ts";
import { isCourseProfile } from "../terrain.ts";
import { checksum } from "./checkpoint.ts";
import { quickSender } from "./quickWire.ts";

type Header = {
  game: string;
  build: string;
  seed: number;
  epoch: number;
  match: number;
  members: readonly number[];
};
type Step = NonNullable<Awaited<ReturnType<QuickOrders["advance"]>>>;
type Move = [number, number, number, FrameCommand["action"]?];
type Row = [number, number, number, Move[]];
export type QuickPage = {
  kind: "quickFrames";
  match: number;
  offset: number;
  rows: Row[];
  digest: number;
};
const phases = ["make", "count", "run", "result"] as const;
const maxFrames = 6 * (2160 + 90 + 2400 + 300);
const bytes = (text: string) => new TextEncoder().encode(text).length;
const uint = (n: unknown, max: number): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max;
function first({ game, build, seed, epoch, match, members }: Header) {
  if (
    !/^[A-Z]{6}$/.test(game) ||
    !build ||
    build.length > 128 ||
    !isCourseProfile(seed) ||
    !uint(epoch, 0xffffffff) ||
    !epoch ||
    !uint(match, 0xffffffff) ||
    !match ||
    members.length !== 6 ||
    !members[0] ||
    !Array.from(members).every((n) => uint(n, 0xffffffff))
  )
    throw Error("Invalid Quick origin");
  return checksum(
    0x811c9dc5,
    JSON.stringify(["quick-v1", game, build, seed, epoch, match, members]),
  );
}
function compact({ at, commands }: Step): Row {
  const moves: Move[] = [];
  for (const { seat, input, action } of commands) {
    const bits = Number(input.jump) + 2 * Number(!!input.grip);
    if (!input.axis && !bits && !action) continue;
    const move: Move = [seat, input.axis, bits];
    if (action !== undefined) move.push(action);
    moves.push(move);
  }
  return [at.contest, phases.findIndex((p) => p === at.phase), at.tick, moves];
}

// Like Race, the host channel supplies authority. The rolling checksum
// detects corrupt, missing and incompatible records. Never include private
// receipts, typed drafts or seat tokens. A rematch starts its own journal.
export function quickLog(origin: Header) {
  const { match } = origin;
  const rows: Row[] = [];
  const checks = [first(origin)];
  const sizes: number[] = [];
  let size = 0;
  return {
    get length() {
      return rows.length;
    },
    get digest() {
      return checks[rows.length];
    },
    record(step: Step) {
      if (step.at.match !== match || rows.length >= maxFrames) throw Error("Quick history limit");
      const row = compact(step);
      const content = JSON.stringify(row);
      const length = bytes(content) + 1;
      if (length > 11000 || size + length > 8 * 1024 * 1024) throw Error("Quick history full");
      checks.push(checksum(checks[rows.length], content));
      rows.push(structuredClone(row));
      sizes.push(length);
      size += length;
    },
    page(offset: number, limit = 96): QuickPage | undefined {
      if (!uint(offset, rows.length - 1) || !uint(limit, 96) || !limit) return;
      let end = offset,
        budget = 11000;
      while (end < rows.length && end - offset < limit && sizes[end] <= budget) {
        budget -= sizes[end++];
      }
      return {
        kind: "quickFrames",
        match,
        offset,
        rows: structuredClone(rows.slice(offset, end)),
        digest: checks[end],
      };
    },
  };
}

function parse(row: Row, h: Header) {
  if (!Array.isArray(row) || row.length !== 4) throw Error("Malformed step");
  const [contest, index, tick, moves] = row;
  if (
    !uint(contest, 5) ||
    !uint(index, 3) ||
    !uint(tick, 2399) ||
    !Array.isArray(moves) ||
    moves.length > 6
  )
    throw Error("Invalid step");
  const phase = phases[index];
  const at: Boundary = { match: h.match, contest, tick, phase };
  const commands: FrameCommand[] = [];
  for (const move of moves) {
    if (phase === "result" || !Array.isArray(move) || (move.length !== 3 && move.length !== 4))
      throw Error("Invalid move");
    const [seat, axis, flags, action] = move;
    if (!uint(seat, 5) || !uint(flags, 3) || commands.some((c) => c.seat === seat))
      throw Error("Invalid actor");
    const input = { axis, jump: !!(flags & 1), grip: !!(flags & 2) };
    // Use G27c's exact payload checks even on a replay. These are already
    // sealed public seats. CPU rows have no private transport membership.
    const frame = { match: h.match, contest, phase, seed: h.seed, startMs: 0 };
    const packet = quickSender({
      game: h.game,
      build: h.build,
      epoch: h.epoch,
      membership: h.members[seat] || 1,
      seat,
    })(frame, tick, input, action);
    if (!packet) throw Error("Invalid public action");
    commands.push({ seat, seq: tick + 1, input, action: packet.action });
  }
  return { at, commands };
}

export function quickReplica(stage: Awaited<ReturnType<typeof pinFerry>>, origin: Header) {
  const header = structuredClone(origin);
  let digest = first(header),
    length = 0,
    busy = false,
    broken = false;
  const game = quickRotation(stage, header.match);
  return {
    get length() {
      return length;
    },
    get digest() {
      return digest;
    },
    read: game.read,
    dispose() {
      broken = true;
      game.dispose();
    },
    async consume(raw: unknown) {
      if (!raw || typeof raw !== "object" || broken || busy) throw Error("Inactive replay");
      const page = raw as QuickPage;
      if (
        page.kind !== "quickFrames" ||
        page.match !== header.match ||
        page.offset !== length ||
        !Array.isArray(page.rows) ||
        !page.rows.length ||
        page.rows.length > 96 ||
        length + page.rows.length > maxFrames ||
        !uint(page.digest, 0xffffffff) ||
        bytes(JSON.stringify(page)) > 12000
      )
        throw Error("Unexpected frame page");
      let hash = digest;
      const steps = page.rows.map((row) => {
        hash = checksum(hash, JSON.stringify(row));
        return parse(row, header);
      });
      if (hash !== page.digest) throw Error("Frame checksum mismatch");
      busy = true;
      try {
        for (const { at, commands } of steps) {
          if (!sameBoundary(at, game.cursor())) throw Error("Discontinuous Quick replay");
          const replies = await game.step(at, commands);
          if (
            replies.some(
              ({ reason }) => !["accepted", "proof", "aim", "undone", "go"].includes(reason),
            )
          )
            throw Error("Divergent Quick replay");
        }
        length += steps.length;
        digest = hash;
        return game.read();
      } catch (error) {
        broken = true;
        game.dispose();
        throw error;
      } finally {
        busy = false;
      }
    },
  };
}
