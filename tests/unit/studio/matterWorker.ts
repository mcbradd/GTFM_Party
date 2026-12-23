import { parentPort } from "node:worker_threads";

const port = parentPort;
if (!port) throw new Error("Expected worker");
Object.assign(globalThis, { postMessage: (data: unknown) => port.postMessage(data) });
await import("../../../src/games/edition/matter/worker.ts");
port.on("message", (data) => globalThis.onmessage?.(new MessageEvent("message", { data })));
