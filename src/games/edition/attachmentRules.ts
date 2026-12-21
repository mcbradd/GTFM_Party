export type AttachmentPoint = "Held" | "Single" | "Multiple";

// Resolve the noun before course placement adds an implicit "fixed" modifier.
// Dedicated climbing fixtures and fired lines retain their own controls.
export function attachmentPoint(word: string, sticky: boolean): AttachmentPoint {
  if (
    /^(rope|string|thread|twine|yarn|cord|fishing line|shoelace|ribbon|strap|chain|lasso|leash|lead rope|climbing cord|hemp rope|braided rope)$/.test(
      word,
    )
  )
    return "Multiple";
  if (sticky || /^(nail|pin|thumbtack|screw|hook|clip|clamp|sticker|tape|glue)$/.test(word))
    return "Single";
  return "Held";
}
