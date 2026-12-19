# GTFM_Party · Product specification 1.3 · locked

A six-seat tabletop sprint for friends on phones and PCs. Pitch it as "Type the trap. Beat your own course." The maker plans the course. Can a rival spot a faster line? Play in a browser with no account. Original night carnival of tiny luminous courier creatures, cut-paper scenery and folding gates on the existing GTFM_Party neon skyline. Reference research in words.md and feel.md.

## Journey

1. Landscape title offers instant solo with five CPUs, watch six CPUs, host and join. A host shares four A–Z letters verbally, sees numbered occupants, starts with 1–6 people, fills the rest automatically. One human per screen. No text chat, ad tracking, identity or progression. Friends-only honor system. Tell hosts to stay connected. Reject late or seventh joins. Guests who leave become CPUs. Host loss ends room with return to menu. Show a rotation prompt covering all controls on portrait mobile and suppress input. Host clock continues.
2. A shared pawn tours six linked illustrated stops in order. Each stop previews its own 13 by 7 overhead maze with distinct permanent walls and theme. Seat 1 builds first through seat 6 last. Show active maker, local identity and score ribbon. Brief board reveal before each build. One game is one circuit, no die luck or secret bonuses.
3. Maker gets 35 seconds including door placement. Tap any floor for entry then a different distant floor for exit. Type one optional adjective and noun, then tap empty floor to stamp. Repeat up to eight, undo last, finish early. Preview meaning, offer touch shortcuts, show supported words and useful errors. Never send arbitrary text. Spectators see placements live and can plan a route. Timeouts supply missing valid doors. CPUs author short varied examples using the same rules. Always leave a traversable route.
4. Show a ready beat then race together for 20 seconds or until all arrive. Walk cardinally with arrows/WASD or touch controls. All emerge at entry. No player blocking. Exit locks success. Failed runners can retry within time. A CPU reads the same map and moves under the same constraints at variable cadence, with imperfect navigation.
5. Only the maker earns or loses points. Maker arrived gives +1 per other failure. Maker missed gives −1 per other arrival. Thus 3 others through gives +2 or −3, everyone through or everyone stuck gives zero. Show six outcomes and signed arithmetic before advancing. Highest total wins, all ties shared. Return home to play again.

## Word engine and craft

A curated vocabulary of solids (rock, tree, crate), hazards (fire, spike), terrain (water, mud, ice) and boosts (spring, star). Simple reusable traits with overrides like frozen, fiery, sticky and bouncy. Sliding and launches resolve cell by cell, walls stop travel, hazards return runners to start, mud costs time. Adjacent water extinguishes fire. Derive interactions anew after undo. Never simulate unbounded chains. Preserve gate visibility and fair paths independent of hazard reactions.

Dark plum outlines, mint start, gold finish, danger teeth, graphic arrows and numbered mascot faces. Make adjective changes visible. Keep the local runner foremost and other racers legible on overlap. Prioritize course over decoration. Use snappy anticipation, arrival sparks, results fanfare and distinct opt-in sound cues with visible equivalents. Respect reduced motion. English, readable on 640×360 through desktop. No franchise art, music or level copies.

## Evaluation

A first-time group should explain the score after one results panel, recognize both doors and place a modified object without coaching. Observe willingness to replay, room entry failures and skipped edits in consented playtests. No claim of universal vocabulary, guaranteed Internet connectivity or physical device validation.

## Revision 1.1 · binding clarifications

Legal entry is any bare floor. Exit requires at least six Manhattan steps. Undo pops stamps then exit then entry. Missing entry defaults to cell zero and missing exit to a far bare cell. Reject edits unless a four-neighbor route of at most 50 steps exists over ordinary or cleared floor, excluding every stamp with forced motion, delay, danger or collision. At one move per 200 ms this leaves ten seconds of margin. Immediate resets permit retry. A move received while race ticks remain counts, including the last tick. Zero ticks closes input. CPUs vary their delay, with no teleport or privileged speed.

Compact view reserves at least 24 CSS pixels per tile in normal landscape. Use visible target hints for gates. Picker shortcuts and text share a selected stamp. While typing, prioritize text, dismiss with Done and restore the course with selection intact. Portrait suspends controls, never the shared clock. Prioritize local numbered face, gate symbols, effective terrain marks, other seats and decorative bursts in that order. Show stacked occupancy and a steam mark on quenched fire. Silent and reduced-motion play retain static state.

Offer random four-letter codes with bounded collision retry. Show only after registration. Report failed connections visibly within 20 seconds with a path home and to retry. Direct connections can fail behind restricted networks. Share the site and code with trusted friends. No relay promised. Use “Pick from our word list” and a worked phrase on the entry surface.

## Revision 1.2 · entry and feedback

The maker has planning time. No secret information. Both doors precede all stamps, reserving defaults until resolved. Every rejected route explains that ordinary floor must connect the gates. Top band of occupied gates stays visible. Phase edges and local successes own audio priority. Expiry closes the input. A closed room requires a fresh game and code after the circuit. See contract.md for all movement and timing constants.
