import "./chibinauts/art/fonts.css";
import { recoverImport } from "./chibinauts/product/importCommit";

// The settings store takes a snapshot on import. Resolve an interrupted
// transaction before evaluating that module or reading the Studio shelf.
async function start() {
  try {
    await recoverImport();
  } catch {
    document.body.innerHTML =
      '<p>Could not recover the last progress import. Your saved files are still here. <a href="">Retry recovery</a></p>';
    document.body.hidden = false;
    return;
  }
  await import("./launch");
}
void start().catch(() => {
  document.body.innerHTML = '<p>Game unavailable. <a href="">Retry</a></p>';
  document.body.hidden = false;
});
