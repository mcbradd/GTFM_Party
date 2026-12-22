# Independent verification

Frozen 9139a4fd, source 33fba0b6. The geometry check compares 1,260 seeds against the retained v10 offset transform, covering all 126 profile/width/phase combinations. It verified 6,300 upper bearings and 420 exact edge contacts. Legacy and generation 12 decoding passed, with versions 8–11 and malformed multi-digit prefixes rejected.

The native parity check matched 21 rooms and 126 turns after normalizing only generation metadata and the hash header. Both ablations matched their corresponding live or full candidate on 126 turns each. The opening audit verified all file hashes, registered room order, six racers and empty GO state. QA did not draw or run confirmation rooms.
