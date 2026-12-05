# Plan 9 round 2 audit fixes

This follow-up starts at `3f6affbc94777a7f5873440808fc9ace9e2512dc`
and keeps the [round 2 evidence](flight-client-round-2.md) intact.
The caller contract, explorer bounds, React pin and webpack Node
binding are unchanged.

- The instrumented root lookup provides a read-only view of chunk status.
  The harness samples the mapped data IDs after metadata and after every
  modeled step, without creating chunks. A fixture with no child has no
  second mapped ID. The pinned replay compares these snapshots to
  `stages` alongside the public observations and still checks progression.
  The stage-only control claims `fulfilled` immediately after lazy root
  delivery, leaving the public result `waiting`. Replay rejects it at
  cursor 1, where the model retains `resolved_model`.
- Framing safety compares the complete-row table to its snapshot at the
  binary prefix. In the alternate-slot mutant witness, `Prefix` buffers
  slot 0, then `StringRow` fills slot 1 with slot 0 still empty and one
  piece buffered. The same-slot mutant remains a separate control.
  These check the model's input boundary, not React's behavior on mixed input.
- The four client TLA module headers now cite the React source files
  listed in LLP 0092 and the exact pin.

The rebuilt pin passed four public and two private replays, and all
three replay controls were rejected by both the repository checker and
TLC 1.7.4. Each public replay reached 36 distinct states and each
private replay reached 48. Both checkers passed the four client
configurations and caught all nine client model mutants. The round 1
server replay regression passed six replays and rejected its truncated
control.

Raw evidence is in `.react/flight-r2-audit-fixes/`. The repository gate
results in the round 2 evidence are historical and were not rerun for
these changes.
