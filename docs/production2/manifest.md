# GTFM_Party · hearing manifest 2.3

**Issue 3 · H0 · third design hearing.** Review [Product](product.md) and [Production](production.md) together with [Verification](verification.md), the [participation decision](decisions/community-request.md), [Community](community.md) and the other documents in the [reading guide](README.md). This planning snapshot carries no approval, implementation or public verification.

**Candidate SHA-256** `6696701dff3698ffbbec701c18f287ce19de4c57e4f9ec7893818e7b5476d05f`

Record this digest and the full Git commit assigned by the executive producer on each ballot. The digest binds the eighteen authoritative documents below. The commit fixes the full checkout, including this manifest and the prior review record. Neither the manifest itself nor reviews, ballots, game files, linked targets or later records enter this digest.

**Compatibility baseline.** Compare with [main at e4ec8a91703930fd920afd6bd9eb65a816f69ba5](https://github.com/mcbradd/GTFM_Party/tree/e4ec8a91703930fd920afd6bd9eb65a816f69ba5). This includes naming, welcome and workflow changes from #23, #21 and #20, exact matching of published story entries from #24 and fixed steward summaries from #25. Reconcile current main at lock and before each public cut.

## Separate historical evidence

The [original 2.1 manifest](https://github.com/mcbradd/GTFM_Party/blob/9c6c1273c2ce9f77d5572feb9e54e10e573a836a/docs/production2/manifest.md) checks the sixteen documents at that revision. Its candidate SHA-256 is `12454be7d10ac940bc99314045c418ec059f70505213f9f64bef86ae00d55ada`. Use the [sealed submissions](https://github.com/mcbradd/GTFM_Party/tree/5f55eeb032378ba58e071c7d51e36e6f5f8f8c32/docs/production2/reviews/r1) for the [ten original ballot hashes](reviews/r1/README.md). Read all dissent, [moderation](reviews/r1/moderation.md) and [handoff](reviews/r1/handoff.md) from the first hearing.

The [original 2.2 manifest](https://github.com/mcbradd/GTFM_Party/blob/d44a9546bf13aeb27c5b28b895975925b99fff06/docs/production2/manifest.md) binds eighteen documents at that revision. Its candidate SHA-256 is `fdde4fa61ba04a9fc1e9e8ae93dd2a33b2b98ee9da4ee88b32f0171ed43cf6c2`. Use the [sealed collection](https://github.com/mcbradd/GTFM_Party/tree/370b009f65355beeb1f75960d17cb57d1ded3322/docs/production2/reviews/r2) for the [second ballot hashes](reviews/r2/README.md). H0 rechecked both prior digests and all twenty original ballot hashes. Read the [second rulings](reviews/r2/moderation.md) and [handoff](reviews/r2/handoff.md) alongside the original objections. Vote afresh on 2.3.

## Check the assignment

1. At the repository root confirm the assigned commit with `git rev-parse HEAD`. Check that the list covers every Markdown document under `docs/production2/` except this manifest and the `reviews/` subtree. Use a clean checkout at that commit.
2. For each path read the exact bytes of `git cat-file blob HEAD:<path>`, substituting its repository-relative path. At H0 the editor reads staged blobs with `git cat-file blob :<path>`. Hash the binary output directly. A text pipeline, encoding conversion or checkout line endings can change the bytes.
3. Compute SHA-256 in lowercase hexadecimal for each blob and compare with its row below. Sort by ASCII path, including uppercase R in README. Reconstruct each row as 64 hex digits, two ASCII spaces, the path and one LF, including the last row.
4. Hash the concatenated ASCII rows with SHA-256, excluding the Markdown fences and any extra lines. Match the candidate digest above. Stop on any discrepancy before voting.

```text
18d8fb98fc2c7ed0b1e0d3367469128e7b50156faa3c9aa18c62236ca574ff40  docs/production2/README.md
a2ca8eed989ac25443ad62d973d04b571b5191c9545eea6c63fb45f6bd848ff5  docs/production2/board.md
3bafb0634a59d2438d7a2ebea54d525906c262c9230d2409a42116434e83aca5  docs/production2/commission.md
b1ea32f72448eaa50f7a19a6202670ea4562cd4569716da0080840bfdf390e5d  docs/production2/community.md
d96e1119f421b44a021321d0fd5351df5d2c1071722f7c3113273ef0c7d607ca  docs/production2/content.md
be12129de61b791332dcd4b71519a961d71e064941f1013ba9671c9470140ece  docs/production2/controls.md
a34349cc079646a25c6bcf676a73247d67f63909d7b55f9281c86fe8af034ed4  docs/production2/decisions/community-request.md
cc9ed911efb4600793fe96b3df1db1f3f60ef2953c1cdd2749c5fc1759b5361d  docs/production2/direction.md
60b10946a51bf67b2ec952b02e77fd90fa321e75656e1854da67c0531a4ec74f  docs/production2/discovery.md
b032336b00aa6e51c21b3fa4546b6b1b2b0812b4f635f129b207440e4471b7a4  docs/production2/ecology.md
79be6adaa2705120dd66d9f5424408b554ae94927d5dd81ac9ff94b8fad58891  docs/production2/hearing.md
50f9f4b6e0254689cb35fdffa71af7604f100a692b61c9f034807796744dbb22  docs/production2/language.md
3a1c8c8b1adf49744a96f3c1bf3d35bbb8393647a59f470fdaa655290aa25c56  docs/production2/mandate.md
8eafa8708a3dd81c0045530298d3a7414627c4485a403c4e5dc3a588b4969294  docs/production2/product.md
fe3d923b4610d986448691f3fd21f1f4f8503b95e81354dbaf73c12a76ad7cee  docs/production2/production.md
3f671513d2a91e74811ce126001598ea748abaa02658b36379128edfa50a519d  docs/production2/show.md
fd592da3497d25c67bf63f00a71a767bba22dbe57bf5b2eb3061bfeebf6cb356  docs/production2/technology.md
6a3866c17b7d31b2e639ab26c67ad07a4b04e88e7233c038ccba494f6113c442  docs/production2/verification.md
```
