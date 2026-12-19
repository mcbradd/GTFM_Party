# GTFM_Party · hearing manifest 2.4

**Issue 3 · H0 · fourth design hearing.** Review [Product](product.md) and [Production](production.md) together with [Verification](verification.md), the [participation decision](decisions/community-request.md), [Community](community.md) and the other documents in the [reading guide](README.md). This planning snapshot carries no approval, implementation or public verification.

**Candidate SHA-256** `519ae662025a293f3b0d43aa6fbfe1071f2acb55a3b1278c38c3f4a3a9368e09`

Record this digest and the full Git commit assigned by the executive producer on each ballot. The digest binds the eighteen authoritative documents below. The commit fixes the full checkout, including this manifest and the prior review record. Neither the manifest itself nor reviews, ballots, game files, linked targets or later records enter this digest.

**Compatibility baseline.** Compare with [main at e4ec8a91703930fd920afd6bd9eb65a816f69ba5](https://github.com/mcbradd/GTFM_Party/tree/e4ec8a91703930fd920afd6bd9eb65a816f69ba5). This includes naming, welcome and workflow changes from #23, #21 and #20, exact matching of published story entries from #24 and fixed steward summaries from #25. Reconcile current main at lock and before each public cut.

## Separate historical evidence

The [original 2.1 manifest](https://github.com/mcbradd/GTFM_Party/blob/9c6c1273c2ce9f77d5572feb9e54e10e573a836a/docs/production2/manifest.md) checks the sixteen documents at that revision. Its candidate SHA-256 is `12454be7d10ac940bc99314045c418ec059f70505213f9f64bef86ae00d55ada`. Use the [sealed submissions](https://github.com/mcbradd/GTFM_Party/tree/5f55eeb032378ba58e071c7d51e36e6f5f8f8c32/docs/production2/reviews/r1) for the [ten original ballot hashes](reviews/r1/README.md). Read all dissent, [moderation](reviews/r1/moderation.md) and [handoff](reviews/r1/handoff.md) from the first hearing.

The [original 2.2 manifest](https://github.com/mcbradd/GTFM_Party/blob/d44a9546bf13aeb27c5b28b895975925b99fff06/docs/production2/manifest.md) binds eighteen documents at that revision. Its candidate SHA-256 is `fdde4fa61ba04a9fc1e9e8ae93dd2a33b2b98ee9da4ee88b32f0171ed43cf6c2`. Use the [sealed collection](https://github.com/mcbradd/GTFM_Party/tree/370b009f65355beeb1f75960d17cb57d1ded3322/docs/production2/reviews/r2) for the [second ballot hashes](reviews/r2/README.md). Read the [second rulings](reviews/r2/moderation.md) and [handoff](reviews/r2/handoff.md) alongside the original objections.

The [original 2.3 manifest](https://github.com/mcbradd/GTFM_Party/blob/d816adc7d5962a753543ba091efadd09e5fc3bbc/docs/production2/manifest.md) binds eighteen documents at that revision. Its candidate SHA-256 is `6696701dff3698ffbbec701c18f287ce19de4c57e4f9ec7893818e7b5476d05f`. Use the [sealed collection](https://github.com/mcbradd/GTFM_Party/tree/32d2a71132d2754d66df12fb0cdb19f2c9554510/docs/production2/reviews/r3) for the [third ballot hashes](reviews/r3/README.md). Read the [third rulings](reviews/r3/moderation.md) and [joint decisions](reviews/r3/handoff.md). H0 rechecked all three prior digests and thirty original ballot hashes against Git blobs. Address both ui3-4 and ux3-2, then vote afresh on 2.4.

## Check the assignment

1. At the repository root confirm the assigned commit with `git rev-parse HEAD`. Check that the list covers every Markdown document under `docs/production2/` except this manifest and the `reviews/` subtree. Use a clean checkout at that commit.
2. For each path read the exact bytes of `git cat-file blob HEAD:<path>`, substituting its repository-relative path. At H0 the editor reads staged blobs with `git cat-file blob :<path>`. Hash the binary output directly. A text pipeline, encoding conversion or checkout line endings can change the bytes.
3. Compute SHA-256 in lowercase hexadecimal for each blob and compare with its row below. Sort by ASCII path, including uppercase R in README. Reconstruct each row as 64 hex digits, two ASCII spaces, the path and one LF, including the last row.
4. Hash the concatenated ASCII rows with SHA-256, excluding the Markdown fences and any extra lines. Match the candidate digest above. Stop on any discrepancy before voting.

```text
aa04de9b76432d79ecea15adae56a14f22f70b880cdef2c897d73f6bfe131784  docs/production2/README.md
b887c10b050c9af7950bf69e71c636adcbbdbec5a1e70f0a8e744e93a3dbcb53  docs/production2/board.md
0bb59eb7b2b7f39c7a5e322b4c24f15d70cefc348120a1d54c8dd8f9bfffd6db  docs/production2/commission.md
cde49b1319edd216a7ed25ce628e742cba9288612daaec499dba666a2764116f  docs/production2/community.md
d52a6f3e3f7510c61c1e0d90425de87eeef3be7f04060435615cc2bd0627dad4  docs/production2/content.md
f9eaf699d145ea298d3fa21461c68715a0a8b045cc82de882b12e5335c492653  docs/production2/controls.md
a34349cc079646a25c6bcf676a73247d67f63909d7b55f9281c86fe8af034ed4  docs/production2/decisions/community-request.md
e1ed77fe0dcfd6ded80fa69429eb776cbf726db42d9bc3b24cd48bcfaa9ba00f  docs/production2/direction.md
8649c603fbca302e2ab2ca23134326d932d18b710860ea0fe6f1e6ae9fca640e  docs/production2/discovery.md
509904c06b229bdf0946bcec70f36f32cdb993759915cd467988cea647efc826  docs/production2/ecology.md
79be6adaa2705120dd66d9f5424408b554ae94927d5dd81ac9ff94b8fad58891  docs/production2/hearing.md
124d1ac30443e6ef8e42c72e9a45fbd959a6eb159b2687e9e0d9d41bf868636a  docs/production2/language.md
3a1c8c8b1adf49744a96f3c1bf3d35bbb8393647a59f470fdaa655290aa25c56  docs/production2/mandate.md
eea689610a75f06d6a0fcce00f6fe23bd59c5e4fb7ed5b4e2741d7a3b8aad877  docs/production2/product.md
9f21fe4ebfa007022ddcbfcfa4a2126c57ef8ed89583eab2d9bf898715ed383f  docs/production2/production.md
08ae785a304ee1b4136cac27bf86e1ce1aef4457f6639bbd842a95b51be9e961  docs/production2/show.md
e8c75e5705db807530f71aee21ef1b18ebab46226346eb070c582b8a7d8c50e8  docs/production2/technology.md
682c956d595d4009d09216757fd4d033654a9218f49131ce7351f80acffd1d8a  docs/production2/verification.md
```
