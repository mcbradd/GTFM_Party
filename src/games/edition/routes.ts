type Entry = "estuary" | "quick" | "classic" | "party" | "crossing";

// Resolve the entry module only. The product and room keep their full original URL.
export function gameRoute(url: URL, savedMatch?: string): { entry: Entry; allowProduct: boolean } {
  const params = url.searchParams;
  if (
    params.get("game") === "classic" ||
    ["classic", "board", "tactic"].some((key) => params.has(key))
  ) {
    return { entry: "classic", allowProduct: false };
  }
  const crossing =
    params.has("handoff") ||
    params.has("solo") ||
    url.hash.startsWith("#challenge=") ||
    savedMatch === url.href;
  if (!crossing && !url.hash.startsWith("#race=") && params.has("quick"))
    return { entry: "quick", allowProduct: false };
  if (
    !crossing &&
    !url.hash &&
    params.has("estuary") &&
    [...params.keys()].every((key) => key === "estuary" || key === "rev")
  )
    return { entry: "estuary", allowProduct: false };
  return {
    entry: crossing ? "crossing" : "party",
    allowProduct: !url.hash.startsWith("#race="),
  };
}

export function reloadForFragment(entry: Entry, hash: string) {
  return hash.startsWith("#race=") || (entry !== "crossing" && hash.startsWith("#challenge="));
}
