export { reduced } from "./brush";
export { badge, colors, drawCourier } from "./crew";
export { drawItem } from "./items";
export { cue, mute } from "./sound";
export {
  drawAtlas,
  drawGoal,
  drawMachine,
  drawPlatform,
  drawResident,
  drawSky,
  drawStation,
} from "./world";

/** Press-cut masthead with a shooting parcel over the i's. */
export function wordmark() {
  return `<svg viewBox="0 0 476 131" class="wordmark" aria-label="Chibinauts" role="img">
 <g transform="translate(8 105) rotate(-3)" stroke-linejoin="round" paint-order="stroke">
 <g font-size="85" letter-spacing="-1" stroke="#162D38" stroke-width="14" fill="#162D38">
 <text textLength="448" lengthAdjust="spacingAndGlyphs" y="6">Chibinauts</text>
 <text textLength="448" lengthAdjust="spacingAndGlyphs" stroke="#fff6d7" stroke-width="9" fill="#162D38">Chibinauts</text>
 </g>
 <path fill="#f5ba4e" stroke="#162D38" stroke-width="4" d="M270 -58 Q343 -96 400 -76 Q335 -84 270 -58Z"/>
 <g transform="translate(386 -76) rotate(17)" stroke="#162D38" stroke-width="4">
 <path d="M-25 -15H25V15H-25Z" fill="#ed5033"/>
 <path d="M-25 -15L0 4L25 -15Z" fill="#fff6d7"/>
 <circle r="5" fill="#f5ba4e"/>
 </g>
 <path fill="#fff1cd" stroke="#162D38" stroke-width="3" d="M428 -82L432 -72L441 -68L432 -65L428 -54L425 -65L415 -68L425 -72Z"/>
 </g></svg>`;
}
