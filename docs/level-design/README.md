# Six-player level experiments

[Issue #3](https://github.com/mcbradd/GTFM_Party/issues/3) covers this prototype. The question is whether a maker and five rivals can compete and improvise on one generated course without one opening doing all the work. A course that stalls the maker or forces everyone into one route undermines that proof.

## Knowledge base

| Loop | Starting revision | Design and evidence |
| --- | --- | --- |
| 01 | [a8dddaf](https://github.com/mcbradd/GTFM_Party/commit/a8dddaf643a884286489020ef97e6d45395f59d0) | [Opening tactics and comparisons](loop-01/protocol.md) · [Ascent tactics and chalk](loop-01/ascent.md) |

The simulation owner runs `scripts/level-study/` and writes append-only events and compressed race records outside the deployable game. The analysis owner maintains this directory and `scripts/level-analysis.mjs`. The shared interface is the profile ID, the ordered six-seat race records, arm and block labels, and the hypothesis and verdict events. Independent QA checks fidelity against the real game. Runtime changes require a reviewed spec, a separate owner and the [public six-client proof](../production2/verification.md). No change to scoring, inputs or the lobby is implied by an experimental control.

A recorded race is an automated observation. Calling a route readable or interesting is a design judgment. These runs cannot measure human enjoyment, typing or network behavior.
