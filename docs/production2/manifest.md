# The Wild Press · hearing manifest 2.1

**Issue 3 · H0 · first design hearing.** [Product 2.1](product.md) and [Production 2.1](production.md) form one candidate with [Verification 2.1](verification.md) and the remaining documents indexed in the [reading guide](README.md). The shared mandate, commission, hearing procedure and three research studies are pinned by content. The archive comparison uses main through `00416fd`. Recheck main at assignment lock and release.

**Candidate SHA-256** `12454be7d10ac940bc99314045c418ec059f70505213f9f64bef86ae00d55ada`

Record this digest and the full Git commit assigned by the executive producer on each ballot. The commit identifies the complete checkout. The digest covers only the sixteen listed documents. This manifest, ballots, moderation, later work records, game files and external link targets are outside the digest.

## Check the assignment

1. At the repository root confirm the assigned revision with `git rev-parse HEAD`. For each path below read the exact bytes from `git cat-file blob HEAD:<path>`, replacing `<path>` with that repository-relative path. During preparation the editor uses `git cat-file blob :<path>` for the staged version. Hash binary output directly. Text pipelines and checkout line endings can change it.
2. Compute each blob's SHA-256 as lowercase hexadecimal. Compare each result with the corresponding row below. Preserve ASCII path order, including the uppercase R in README.
3. Reconstruct each row as 64 hex digits, two ASCII spaces, the path and one LF, including the last row. Hash the concatenated ASCII rows without headings, code fences, BOM or extra lines. Compare with the candidate SHA-256 above. Report any mismatch before review.

```text
6a384aedda2d36a1ef07ca176b71804d11bb7e8e3963f4356cdc81e78a2f00e7  docs/production2/README.md
27534995e05e24c034445a2e22b64e446ff59ba33218c7a6f334ca56e75fe6cf  docs/production2/board.md
330e9840cda18c27e9df5c86f904eb492263e32e0b37dabedb71b5f5162d1580  docs/production2/commission.md
eb6781b7079737843b631ebb8f8d023320f2d3380ca299ab0ffafeae82d0eecd  docs/production2/content.md
293085efc6403df1eb99cfcbe7195f9c8d0f0a50b9828532b20af24727cb25c7  docs/production2/controls.md
80a282019c521c5770be1a2c4adf7a645bb425fa559b0288ef49d732ba8b41c1  docs/production2/direction.md
16b5c2c424abd2cb600f7bcde544aed08d1597fecff03df59966c1529a88c333  docs/production2/discovery.md
8f0d4b69e3e72af322b691bb2d139534fc0f2d79888dd5978c3b75ffdda2fe75  docs/production2/ecology.md
79be6adaa2705120dd66d9f5424408b554ae94927d5dd81ac9ff94b8fad58891  docs/production2/hearing.md
0772d72314e2c1ce7ba47b07d55b5f6e9cc73ac452255e9e1ce59c6bf1e3687a  docs/production2/language.md
f299c52b548869816293faf3d1efb9012c606172836945f3db2ca95ad75d7313  docs/production2/mandate.md
267d5f051f337bc3e1eb4dbd3a5261d99e077f1b4f56d85c5145f3a2a1ec597b  docs/production2/product.md
24d3318b64692ec2fa2791c4c458927dfd820574bfe14c1ccc76772e15f3dbd5  docs/production2/production.md
5b0c87c18cccfea10a436903f49d6a3c4864433c1aff576ae85dd691cc0991a9  docs/production2/show.md
922842cd3c03519e57d3b6efccf571e5c443c9070f9cec7656820222fffdcf60  docs/production2/technology.md
247f2edc56a3a0394e9a5f7e7bfc7a2c56493f31f19bd8b7ebb199c043f4267f  docs/production2/verification.md
```
