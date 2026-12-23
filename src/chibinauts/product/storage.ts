import { savedProgress } from "../../ui/settings/saveAccess.ts";

// Preserve module initialization order.

import { decode } from "../../games/edition/studioStorage";

const scenes = "chibinauts.fieldbook.2.";
const legacy = "chibinauts.press.1.";
const memory = new Map<string, string | null>();

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return savedProgress().getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) savedProgress().removeItem(key);
    else savedProgress().setItem(key, value);
    memory.delete(key);
    return true;
  } catch {
    memory.set(key, value);
    return false;
  }
}

export const oldSlots = () => Array.from({ length: 12 }, (_, i) => read(`${legacy}slot${i}`));
export const oldNote = (station: number, task: number) => read(`${legacy}book${station}.${task}`);
export const proofs = (id: string) => {
  const entries = decode(read(`${scenes}proof${id}`));
  return Array.isArray(entries) ? entries.filter((tick) => Number.isInteger(tick) && tick > 0) : [];
};

export function recordProof(id: string, tick: number) {
  const prior = proofs(id);
  if (prior.includes(tick)) return;
  write(`${scenes}proof${id}`, JSON.stringify([...prior, tick].sort((a, b) => a - b).slice(0, 12)));
}

export const getNotes = (key: string) => decode(read(key));
export const saveNotes = (key: string, value: unknown) => write(key, JSON.stringify(value));
