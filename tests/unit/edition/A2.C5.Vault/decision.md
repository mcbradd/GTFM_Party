# A2.C5.Vault.1 restoration and recap decision

Issue #3, W002/B26, L0.002. This decision uses the C5.v1 packet boundary for Vault. Resolve p0:75, p0:89, p0:90 and te:37–57 from the locked source snapshot. The work owns this test directory. The proposal is a single portable JSON record for independent replay by Cross and later consideration by Integrator.

Use a synthetic partial Orders Lock, the authorized six-seat reveal and a settled Journey. A healthy rejoin restores the original seat's accepted lock privately, the current clock and existing reservation. A new replay branches from the most recent complete common checkpoint. At Orders start it discards partial locks, at reveal it settles once, and after Journey it restarts Make with the landing and balances preserved. Keep the live binding separate from replay agreement. Refuse stale authority and changed binding, missing original seat or controls approval and a divergent record. Repeating the same sealed Journey reproduces its recorded outcome with zero additional debit.

Use a 24-page recap save with an existing completed pointer. Closing before the final page or presenting a corrupt final page preserves that pointer. A complete verified write advances it. Denial, an incompatible schema and a stale authority epoch have separately named refusals. The checks target the exported record and use verification facts and literal outcomes independently of producer code.

## Done

Supply a proposed typed vector and refusal. Only Integrator merges accepted revisions into A2. The committed decision and tests must precede the proposal. Retain the clean control and relevant assertion red for a mutated proposal. Cross independently reviews and replays the exact pair.
