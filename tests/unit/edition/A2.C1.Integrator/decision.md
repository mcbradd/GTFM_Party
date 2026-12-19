# B01 · A2.C1.Integrator · C1.v1

Issue 3, W002. Integrator proposes a synthetic release for all consumers. Cross
examines it independently. Base and rollback fb25733. This fixture grants no rights,
claims or public credit. Only F01 may freeze the packet.

A consumer reads proposal.json as UTF-8. Use compact JSON arrays for hashed tuples,
no newline, unsigned decimal integers and bytewise ASCII key order. Hash each
synthetic page's UTF-8 bytes with SHA-256, then hash the ordered [name, digest]
pairs for the file manifest. Bind that manifest, the registry in ascending ID order,
credit and comparison to the content digest. Bind release versions and build
identity separately to the receipt. Exclude clocks from content. All IDs are
positive, zero means absent. The example uses one 2,048-slot sense block starting
at 1. Tombstones retain their ID. Never reassign a retired ID. The example
represents one reversible lane by a u16 ID and a separate direction bit.

Use a u32 seed. Persist each domain's next u32 draw index independently. The
proposed draw is the first unsigned big-endian word of SHA-256 over the compact
JSON tuple [packet, seed, domain, index]. No frame, preview or sound advances it.

First commit the controls. For the red project only the two sense rows
[[17,"reed"],[2048,"heron"]] and their observed reversed IDs [17,2048]
from a consumer retaining positional IDs. Run the identifiers tests. The
known-good reversal must pass and the positional result must fail. Preserve
the bad observation separately. Then supply the full portable proposal and
rerun the unchanged suite. Each refusal mutates one fact independently.
A changed sample under the same slug requires new proof and leaves the existing
reservation intact. Done requires the original red, targeted and full green,
diff review, independent replay and signed integration. Public proof stays open.
