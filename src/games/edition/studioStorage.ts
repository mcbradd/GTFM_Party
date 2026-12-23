import { savedProgress } from "../../ui/settings/saveAccess.ts";

const storagePrefix = "gtfm.course-studio.1.";
const memory = new Map<string, string | null>();

function read(key: string) {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return savedProgress().getItem(storagePrefix + key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) savedProgress().removeItem(storagePrefix + key);
    else savedProgress().setItem(storagePrefix + key, value);
    memory.delete(key);
    return true;
  } catch {
    memory.set(key, value);
    return false;
  }
}

export function decode(text: string | null): unknown {
  if (text) {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}

export type Scene = { format: "shared-race-link"; course: string; title?: string };

export function sceneFrom(value: unknown): Scene | undefined {
  if (!value || typeof value !== "object" || !("format" in value)) return;
  if (value.format !== "shared-race-link" || !("course" in value)) return;
  const { course } = value;
  if (typeof course !== "string" || course.length > 9000 || !course.startsWith("#race=")) return;
  return {
    format: value.format,
    course,
    title:
      "title" in value && typeof value.title === "string" ? value.title.slice(0, 100) : undefined,
  };
}

export function sceneSlots() {
  return Array.from({ length: 12 }, (_, index) => sceneFrom(decode(read("slot" + index))));
}

export function saveScene(course: string, title?: string) {
  const scene = sceneFrom({ format: "shared-race-link", course, title });
  if (!scene) return "This layout cannot be saved.";
  const index = sceneSlots().findIndex((entry) => entry === undefined);
  if (index < 0) return "All 12 Studio slots are used. Clear one to save another scene.";
  const persistent = write("slot" + index, JSON.stringify(scene));
  return "Saved to Studio slot " + (index + 1) + (persistent ? "" : " for this page only");
}

export function clearScene(index: number) {
  return write("slot" + index, null);
}

export function pinnedWords(): string[] {
  const list = decode(read("pinned"));
  return Array.isArray(list) ? list.filter((word) => typeof word === "string") : [];
}

export function pinWord(phrase: string) {
  const value = phrase.trim();
  const words = pinnedWords();
  if (value && !words.includes(value))
    write("pinned", JSON.stringify([...words, value].slice(-24)));
}

export function unpinWord(phrase: string) {
  write("pinned", JSON.stringify(pinnedWords().filter((word) => word !== phrase)));
}
