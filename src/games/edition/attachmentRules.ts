export type AttachmentPoint = "Held" | "Single" | "Multiple";

// Classify the underlying object before modifiers or placement can anchor it.
// A mounted fixture uses its host. A zipline has its own supported cable path.
export function attachmentPoint(word: string, sticky: boolean, art?: string): AttachmentPoint {
  if (
    art === "rope" ||
    art === "net" ||
    /^(rope|chain|cable|hanging) ladder$/.test(word) ||
    /^(rope bridge|rope walkway|tight ?rope|slack ?line|high ?wire|bungee|bungee cord)$/.test(
      word,
    ) ||
    /^(rope|lead rope|hemp rope|braided rope|climbing cord|string|thread|twine|yarn|cord|line|fishing line|shoelace|lace|ribbon|strap|belt|chain|lasso|leash|wire|cable|steel cable)$/.test(
      word,
    )
  )
    return "Multiple";
  if (sticky || /^(nail|pin|thumbtack|screw|hook|clip|clamp|sticker|tape|glue)$/.test(word))
    return "Single";
  return "Held";
}
