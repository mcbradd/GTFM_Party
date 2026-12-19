# GTFM_Party · hearing manifest 2.2

**Issue 3 · H0 · second design hearing.** Review [Product](product.md) and [Production](production.md) together with [Verification](verification.md), the [participation decision](decisions/community-request.md), [Community](community.md) and the other documents in the [reading guide](README.md). This planning snapshot carries no approval, implementation or public verification.

**Candidate SHA-256** `fdde4fa61ba04a9fc1e9e8ae93dd2a33b2b98ee9da4ee88b32f0171ed43cf6c2`

Record this digest and the full Git commit assigned by the executive producer on each ballot. The digest binds the eighteen authoritative documents below. The commit fixes the full checkout, including this manifest and the prior review record. Neither the manifest itself nor reviews, ballots, game files, linked targets or later records enter this digest.

**Compatibility baseline.** Compare with [main at 141cebc3860cc41dd9e03fc880fc71f76261971d](https://github.com/mcbradd/GTFM_Party/tree/141cebc3860cc41dd9e03fc880fc71f76261971d). This includes the naming, welcome and workflow changes from #23, #21 and #20. Reconcile current main at lock and before each public cut.

## Separate historical evidence

The [original 2.1 manifest](https://github.com/mcbradd/GTFM_Party/blob/9c6c1273c2ce9f77d5572feb9e54e10e573a836a/docs/production2/manifest.md) checks the sixteen documents at that revision. Its SHA-256 is `12454be7d10ac940bc99314045c418ec059f70505213f9f64bef86ae00d55ada`. Use the [sealed submissions](https://github.com/mcbradd/GTFM_Party/tree/5f55eeb032378ba58e071c7d51e36e6f5f8f8c32/docs/production2/reviews/r1) for the [ten original ballot hashes](reviews/r1/README.md). The 2.1 digest and all ten hashes were checked against their original Git blobs at H0. Read all dissent, [moderation](reviews/r1/moderation.md) and [handoff](reviews/r1/handoff.md) alongside 2.2. Vote afresh.

## Check the assignment

1. At the repository root confirm the assigned commit with `git rev-parse HEAD`. Check that the list covers every Markdown document under `docs/production2/` except this manifest and the `reviews/` subtree. Use a clean checkout at that commit.
2. For each path read the exact bytes of `git cat-file blob HEAD:<path>`, substituting its repository-relative path. At H0 the editor reads staged blobs with `git cat-file blob :<path>`. Hash the binary output directly. A text pipeline, encoding conversion or checkout line endings can change the bytes.
3. Compute SHA-256 in lowercase hexadecimal for each blob and compare with its row below. Sort by ASCII path, including uppercase R in README. Reconstruct each row as 64 hex digits, two ASCII spaces, the path and one LF, including the last row.
4. Hash the concatenated ASCII rows with SHA-256, excluding the Markdown fences and any extra lines. Match the candidate digest above. Stop on any discrepancy before voting.

```text
8d412c6817b3b38895f830c4046e90a0046ca83f8bf0bcbfc36b41b73c4ba91d  docs/production2/README.md
6d48049782fe2497dc0f59f770f7bd4361785d8380262dd8870f7b7f5f7bb879  docs/production2/board.md
26367448090b04904144d69f3c9017f36f8ce4d39cad1f603d3a7a5f31fca0e3  docs/production2/commission.md
a8e3da3a789d65a2bb7fcab27209d260fbf853c37f3faa9f31fd56686f45ae9c  docs/production2/community.md
6d19a58f3d8a3ddc58ea5b346629223414b1f8f6a2a4bb059f2eafc60ac40597  docs/production2/content.md
212e8e9e303eb6c08b4b140fefb319f8afcedc1019f4e32606f4c3370aeaaf80  docs/production2/controls.md
a34349cc079646a25c6bcf676a73247d67f63909d7b55f9281c86fe8af034ed4  docs/production2/decisions/community-request.md
0c3fbfccd2f836d437e17dfda9976a0a5c1c10143d1650fbdc071a3125668140  docs/production2/direction.md
1137098f49647d71d5ac7699c64d281747a6f0c4a7425e66d96c00647483ebf2  docs/production2/discovery.md
cb82033e3b2320b35e6431db43ae707dcc4065b6d88dc095e455b1804bc4edc6  docs/production2/ecology.md
79be6adaa2705120dd66d9f5424408b554ae94927d5dd81ac9ff94b8fad58891  docs/production2/hearing.md
5820dabce02a89ae615ed41a9f232c22f174b3c3abab80fcf3167240a441f8f9  docs/production2/language.md
f299c52b548869816293faf3d1efb9012c606172836945f3db2ca95ad75d7313  docs/production2/mandate.md
3f41604d06bc83398c2e8d2ee67ddfa5fc36032a45ac68e541cdbb324a11792a  docs/production2/product.md
8983fcaf6dd6702bdf151127c7261a9cca28d0be01aa2074fa17d42d373b05f6  docs/production2/production.md
bf4b0eae995a1c5d3ea83505fde98552496c4106058b469797d4942137e9efaa  docs/production2/show.md
84f20ca678db7b0723e57170481af6ba418905176ffb009f4c44aad3e778058c  docs/production2/technology.md
75de7bc4a8c6261a810c93e2d27957f84dcd8055599f9a3cddd96ac83e545132  docs/production2/verification.md
```
