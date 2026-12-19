# Chibinauts

[Play in your browser](https://mcbradd.github.io/Chibinauts/) · [Live revision](https://mcbradd.github.io/Chibinauts/build.json) · [Releases](https://github.com/mcbradd/Chibinauts/actions/workflows/pages.yml)

Six couriers have until dawn to deliver the news. In each contest one courier builds the course from words. Everyone races together, including the maker. Each finisher earns one point for every later arrival or miss. Same-tick arrivals tie. A maker who finishes earns one extra point. A maker who misses scores −5.

Select **Try a log** on the opening screen. Then choose **Solo** for a CPU-filled trip or **Host** to share a four-letter room code. Friends use **Join** or **Watch** on the same build. Keep the host tab active. A returning player has 15 seconds to reclaim their seat in the same tab after the host detects a disconnect. Watchers receive the course and standings and cannot control a courier.

The browser host runs the simulation. PeerJS provides public signaling for direct WebRTC connections. Private networks that block peer traffic may prevent joining. Treat a room code as an invitation for anyone who knows it. Reload if someone is on a different release.

## Development

Use Node 24 and run `npm ci` followed by `npm run dev`. Open the printed URL under `/Chibinauts/`. For a production check run `npm run build`, `npx playwright install chromium --only-shell` and `node .github/release/smoke.mjs`. This exercises the opening and a trip from the Atlas to the maker's course on desktop and landscape phone sizes.

[Release and recovery](.github/release/README.md) explains how shared changes from [GTFM_Party main](https://github.com/mcbradd/GTFM_Party/tree/main) reach this site. Gameplay, art and interface changes specific to Chibinauts live under [src/chibinauts](src/chibinauts/). Existing documentation elsewhere in this repository describes upstream work unless it explicitly refers to Chibinauts.
