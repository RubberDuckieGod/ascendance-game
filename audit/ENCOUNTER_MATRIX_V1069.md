# Encounter matrix v10.69

Scope: all 105 distinct Encounter cards, 4 representative severity bands (1, 3, 5, 7), actual single-player local party and two independent native multiplayer browser clients: 420 paired scenarios, 840 resolutions. The matrix exercises the published game runtime and refuses manual fallback confirmations; it checks prompt ownership, discard count, printed simple Gold and enemy groups, peer agreement, and comparable state deltas. It records per-branch before/after state, errors and choices. A failing scenario must be diagnosed rather than suppressed.

Limitations: one deterministic legal choice per branch is not exhaustive coverage of optional choices, campaign modifiers, deferred combat victory/failure, individual enemy activations, all future turns, or reconnect at every step. These need separate effect-specific tests; matrix success alone must not be presented as full printed-effect certification. The offline fixture uses one human controlling the same two-Hero party used by the multiplayer test, to permit a fair comparison. The EN009 dedicated test also uses a true one-Hero solo party.

CI runs the six campaign groups in parallel, preserving results even when another campaign fails. Production v10.68 remains separate until candidate validation and release decision.
