// Run after vite build --config scripts/studio/extension.config.ts.
// The extension publisher visits Guide and Studio before the Fieldbook,
// so keep their shared lazy module cold until the request under test.
import assert from "node:assert/strict";
import { preview } from "vite";

let delayed = false;
const server = await preview({
  configFile: "scripts/studio/extension.config.ts",
  preview: {
    host: "127.0.0.1",
    port: Number(process.env.PREVIEW_PORT ?? 4196),
    strictPort: true,
    headers: { "Cache-Control": "no-store" },
  },
  plugins: [
    {
      name: "cold-fieldbook",
      configurePreviewServer(server) {
        server.middlewares.use((request, _response, next) => {
          const from = request.headers.referer;
          if (
            !from ||
            new URL(from).searchParams.get("library") !== "fieldbook" ||
            !/\/assets\/pages-[\w-]+\.js$/.test(request.url)
          )
            return next();
          delayed = true;
          console.log("Holding the Fieldbook module for 750 ms", request.url);
          setTimeout(next, 750);
        });
      },
    },
  ],
});
try {
  process.env.LIVE_URL = server.resolvedUrls.local[0];
  await import("./chibinauts-check.mjs");
  assert(delayed, "The publisher never requested the delayed Fieldbook module");
} finally {
  await server.close();
}
