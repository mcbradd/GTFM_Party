import { parentPort } from "node:worker_threads";

const port = parentPort;
if (!port) throw new Error("Expected worker");
Object.assign(globalThis, { postMessage: (data: unknown) => port.postMessage(data) });
await import("../../../src/games/edition/matter/worker.ts");
const receive = globalThis.onmessage;
if (!receive) throw new Error("Worker has no message handler");
port.on("message", (data) =>
  Reflect.apply(receive, globalThis, [new MessageEvent("message", { data })]),
);
