import "./chibinauts/art/fonts.css";
import { recoverImport } from "./chibinauts/product/importCommit";
import { isolateSaves } from "./ui/settings/saveAccess";

// The settings store takes a snapshot on import. Resolve an interrupted
// transaction before evaluating that module or reading the Studio shelf.
async function start() {
  try {
    await recoverImport();
  } catch {
    isolateSaves();
  }
  await import("./launch");
}
void start().catch(() => {
  document.body.innerHTML = '<p>Game unavailable. <a href="">Retry</a></p>';
  document.body.hidden = false;
});
