// A transitive dependency can reintroduce ambient DOM declarations. Check
// the resulting global scope even before the first worker entry is written.
type Required<T extends true> = T;
export type WorkerMessages = Required<"postMessage" extends keyof typeof globalThis ? true : false>;
export type NoDocument = Required<"document" extends keyof typeof globalThis ? false : true>;
