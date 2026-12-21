# GTFM_Party · Independent game design SWOT · Loop 01, second review

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `7763f148135a20a001fe4081da3c1ab6a9074ae3`, blob `3d2af9fee265a1dfe0cd27a6a5be2b202b24bdeb`. All three [prior objections](designer-v1.md) are resolved in the design. I found no new blocking design issue. This decision covers the specification only. Candidate behavior, release and player experience remain unverified.

## Strengths

- **D1 closed, lines 70 and 84–87.** A seed can steer two bots toward different piers without either gaining a place. The paired trials now isolate one racer's decision against five active rivals. Both branches must finish, each side must have a case where it saves time, and one comparison must improve the count of opponents strictly beaten. An aborted first climb cannot count as a successful route.
- **D2 closed, lines 58–64 and 76–78.** The CPU's conservative right turn can no longer hide a bad left recommendation. The two [known finish losses](../qa/README.md) now require ordinary player attempts and retained 45-second finishes alongside CPU checks. The maker must demonstrate recovery under the same rules. Counting real effects protects the difference between last place at +1 and a maker miss at −5.
- **D3 closed, lines 31–46, 62–63 and 72–74.** The player gets advance stopping information, then a neutral launch cue and a release cue on landing. Each drop depends on a supported upper ledge. The roof removes that order. The unattended player must act from visible information while an independent trace verifies doses, landings and credit. This addresses the [neutral launch](../../../../src/games/edition/river.ts#L3917-L3953) and [roof drop](../../../../src/games/edition/river.ts#L4279-L4297) failure cases.

## Weaknesses

The later climbs may still reward staying on one face. The spec appropriately limits its claim to a consequential approach choice. The pilot's 198 split races used a looser observation and do not establish the new metric.

## Opportunities

Use the required paired traces to explain one concrete change of place. Compare the deciding rival's tick with both finishes and show the maker adjustment separately. This makes the consequence legible even when both runs qualify as close.

## Threats

A late shared rope can replace the promised action. A rival can win a word claim during recovery. The required priority and refusal cases cover both. A faster assisted runner may also cross the mark in less than the nominal 100 ms. Judge the recorded approach and actual stopping result, including the compact view. The [public match](../../../production2/verification.md) and focused release evidence remain necessary. Neither establishes human enjoyment.
