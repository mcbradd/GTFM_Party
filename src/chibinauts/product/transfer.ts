import { validCourse } from "../../games/edition/savedCourse";
import { decode, sceneFrom } from "../../games/edition/studioStorage";
import { isPreferences } from "../../ui/settings/schema";

export const transferLimit = 2_000_000;
export type TransferRecord = {
  kind:
    | "scene"
    | "legacyScene"
    | "pins"
    | "legacyPins"
    | "preferences"
    | "note"
    | "reply"
    | "proof";
  key: string;
  raw: string;
};
export type Transfer = { format: "GTFM_Party"; version: 1; records: TransferRecord[] };

const press = "chibinauts.press.1.";
const archive = "gtfm.transfer.1.proof";
// Enumerate game data explicitly. Never enumerate storage or consult a room,
// a device ID, debug seed, clipboard, seat reservation or session storage.
const keys = new Map<string, TransferRecord["kind"]>([
  ["gtfm.preferences.1", "preferences"],
  ["gtfm.course-studio.1.pinned", "pins"],
  ["press-pins", "legacyPins"],
]);
for (const name of ["Wish", "Swap", "Foil"]) keys.set(`${press}reply${name}`, "reply");
for (let slot = 0; slot < 12; slot++) {
  keys.set(`gtfm.course-studio.1.slot${slot}`, "scene");
  keys.set(`chibinauts.studio.2.slot${slot}`, "scene");
  keys.set(`${press}slot${slot}`, "legacyScene");
}
for (let station = 0; station < 8; station++) {
  for (let task = 0; task < 6; task++) {
    const id = `${station}.${task}`;
    keys.set(`${press}book${id}`, "note");
    keys.set(archive + id, "proof");
  }
}

function fields(value: unknown, ...allowed: string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.includes(key))
  );
}

function word(value: unknown, max = 128) {
  return typeof value === "string" && value.length <= max && !!value.trim();
}

function words(value: unknown, limit: number) {
  return (
    Array.isArray(value) &&
    value.length <= limit &&
    value.every((item) => word(item)) &&
    new Set(value).size === value.length
  );
}

// Press 1 used a rules digest or build revision, not a numeric schema version.
// The original-slot example published with 0dc15b99 uses "original".
function revision(value: unknown) {
  return typeof value === "string" && /^(original|local|[a-f0-9]{16}|[a-f0-9]{40})$/.test(value);
}

function index(value: unknown, count: number) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < count;
}

// 72a2f77 Composition. Preserve authorship and coordinates. Conversion to
// current geometry is a separate, explicit Studio operation.
function composition(value: unknown) {
  return (
    fields(value, "version", "land", "variant", "seed", "wooden", "pieces") &&
    revision(value.version) &&
    index(value.land, 8) &&
    index(value.variant, 6) &&
    Number.isSafeInteger(value.seed) &&
    typeof value.wooden === "boolean" &&
    Array.isArray(value.pieces) &&
    value.pieces.length <= 6 &&
    value.pieces.every(
      (piece) =>
        fields(piece, "phrase", "author", "editor", "x", "y", "facing") &&
        word(piece.phrase, 64) &&
        index(piece.author, 6) &&
        (piece.editor === undefined || index(piece.editor, 6)) &&
        (piece.facing === 1 || piece.facing === -1) &&
        typeof piece.x === "number" &&
        piece.x > 95 &&
        piece.x < 902 &&
        typeof piece.y === "number" &&
        piece.y > 0 &&
        piece.y < 318,
    )
  );
}

function solution(value: unknown) {
  if (
    !fields(value, "signature", "actions", "used") ||
    typeof value.signature !== "string" ||
    !Array.isArray(value.actions) ||
    !words(value.used, 256)
  )
    return false;
  const signature = decode(value.signature);
  return (
    words(value.actions, 6) &&
    value.actions.every((action) =>
      ["shortcut", "held", "altered", "unloaded", "replaced", "roost"].includes(action),
    ) &&
    Array.isArray(signature) &&
    signature.length === 2 &&
    words(signature[0], 6) &&
    JSON.stringify(signature[0]) === JSON.stringify(value.actions) &&
    Array.isArray(signature[1]) &&
    signature[1].every((item) => word(item, 512))
  );
}

// Local completion ticks lack replay evidence. Only archival keys can cross
// the file boundary. The live Fieldbook must earn every completion locally.
function ticks(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((tick, i) => Number.isSafeInteger(tick) && tick > (i ? value[i - 1] : 0))
  );
}

function valid(kind: TransferRecord["kind"], value: unknown) {
  switch (kind) {
    case "scene": {
      if (
        !fields(value, "format", "course", "title") ||
        (value.title !== undefined && (typeof value.title !== "string" || value.title.length > 100))
      )
        return false;
      const scene = sceneFrom(value);
      return !!scene && validCourse(scene.course);
    }
    case "legacyScene":
      return composition(value);
    case "preferences":
      return isPreferences(value);
    case "pins":
      return words(value, 24);
    case "legacyPins":
      return words(value, 12);
    case "reply":
      return word(value);
    case "proof":
      return ticks(value);
    case "note": {
      if (
        !fields(value, "version", "solutions") ||
        !revision(value.version) ||
        !Array.isArray(value.solutions) ||
        value.solutions.length < 1 ||
        value.solutions.length > 2
      )
        return false;
      // 6575d23c recipes and the later applied-object evidence from 72a2f77.
      return (
        value.solutions.every((recipe) => words(recipe, 256)) || value.solutions.every(solution)
      );
    }
  }
}

function checkRecord(row: unknown): asserts row is TransferRecord {
  if (
    fields(row, "kind", "key", "raw") &&
    typeof row.key === "string" &&
    typeof row.raw === "string" &&
    row.raw.length <= 64_000
  ) {
    const kind = keys.get(row.key);
    if (kind && row.kind === kind) {
      const value = decode(row.raw);
      const privateData = /gtfm\.match-seat\.|\b[0-9a-f]{32}\b/i;
      if (
        value !== undefined &&
        !privateData.test(row.raw) &&
        valid(kind, value) &&
        !privateData.test(JSON.stringify(value))
      )
        return;
      throw Error(`Invalid saved data for ${row.key}. No changes made.`);
    }
  }
  throw Error("Unsupported save record. No changes made.");
}

/** Validate a local destination, including the explicit empty Press slot sentinel.
 * Older shared links and press-pins are read-only sources, never destinations. */
export function checkDestination(key: string, raw: string | null) {
  const kind = keys.get(key);
  if (!kind || kind === "legacyPins" || key.startsWith("chibinauts.studio.2."))
    throw Error("Unsupported import destination.");
  if (raw === null || (kind === "legacyScene" && typeof raw === "string" && raw.trim() === "null"))
    return;
  checkRecord({ kind, key, raw });
}

function size(text: string) {
  if (
    typeof text !== "string" ||
    text.length > transferLimit ||
    new TextEncoder().encode(text).length > transferLimit
  )
    throw Error("Choose a transfer file no larger than 2 MB.");
}

/** Read-only. Initialize Rapier first so Studio can verify each shared course. */
export function previewTransfer(text: string): Transfer {
  size(text);
  const input = decode(text);
  if (
    !fields(input, "format", "version", "records") ||
    input.format !== "GTFM_Party" ||
    input.version !== 1 ||
    !Array.isArray(input.records) ||
    input.records.length > keys.size
  )
    throw Error("This transfer file is damaged or uses an unsupported version.");
  const seen = new Set<string>();
  for (const record of input.records) {
    checkRecord(record);
    if (seen.has(record.key)) throw Error("A save record appears twice. No changes made.");
    seen.add(record.key);
  }
  return { format: input.format, version: input.version, records: input.records };
}

/** Export persistent data only, without writes. Requires initialized Rapier. */
export function exportTransfer(storage?: Pick<Storage, "getItem">): string {
  function read(key: string) {
    try {
      return (storage ?? localStorage).getItem(key);
    } catch {
      throw Error("Saved data is unavailable in this browser.");
    }
  }
  const records: TransferRecord[] = [];
  for (const [key, kind] of keys) {
    let raw = read(key);
    if (kind === "proof") {
      const id = key.slice(archive.length);
      const history = new Set<number>();
      for (const source of [
        key,
        `chibinauts.fieldbook.2.proof${id}`,
        `chibinauts.studio.2.proof${id}`,
      ]) {
        const entry = source === key ? raw : read(source);
        if (entry === null) continue;
        const values = decode(entry);
        if (!ticks(values) || (source !== key && values.length > 12))
          throw Error("Invalid Fieldbook history. No changes made.");
        for (const tick of values) history.add(tick);
      }
      if (!history.size) continue;
      raw = JSON.stringify([...history].sort((a, b) => a - b));
    }
    if (raw === null || (kind === "legacyScene" && raw.trim() === "null")) continue;
    const record = { kind, key, raw };
    checkRecord(record);
    records.push(record);
  }
  const transfer: Transfer = { format: "GTFM_Party", version: 1, records };
  const text = JSON.stringify(transfer);
  size(text);
  return text;
}
