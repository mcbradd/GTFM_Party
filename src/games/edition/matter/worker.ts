import { createMatter, type Field, type Motion, restoreMatter, type Snapshot } from "./solver.ts";

export type Request =
  | { kind: "open"; field: Field }
  | { kind: "step"; tick: number; requests: Motion[] }
  | { kind: "snapshot" }
  | { kind: "restore"; snapshot: Snapshot }
  | { kind: "dispose" };

let field: Awaited<ReturnType<typeof createMatter>> | undefined;
async function respond(message: Request) {
  if (message.kind === "dispose") {
    field?.dispose();
    field = undefined;
    return { closed: true };
  }
  if (message.kind === "open" || message.kind === "restore") {
    const next =
      message.kind === "open"
        ? await createMatter(message.field)
        : await restoreMatter(message.snapshot);
    field?.dispose();
    field = next;
    return { frame: field.frame() };
  }
  if (!field) throw new Error("Missing field");
  if (message.kind === "snapshot") return { snapshot: field.snapshot() };
  if (message.kind === "step" && message.tick === field.tick)
    return { frame: field.step(message.requests) };
  throw new Error("Unexpected step");
}

// Initialization and restoration may yield. Keep later inputs in message order.
let queue = Promise.resolve();
globalThis.onmessage = ({ data }: MessageEvent<Request>) => {
  queue = queue.then(async () => {
    try {
      postMessage(await respond(data));
    } catch {
      postMessage({ error: "Rejected physics request" });
    }
  });
};
