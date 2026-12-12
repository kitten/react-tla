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

## Q68 post-completion sweep

The bounded checks and their controls are paired with
[LLP 0092](../../llp/0092-flight-client.explainer.md).

| Guarantee | Checked property | Distinguishing controls |
| --- | --- | --- |
| Reads yield the decoded value, digest or missing result | `ReadResults` | Missing reads left pending at close, at both configured bounds |
| Each admissible public offer is enabled, and received rows persist | `OfferAvailability`, `RetainedRows` | Require a root read before accepting rows, drop unread rows at contract end |
| Binary prefixes leave all complete rows intact and the delimiter resets framing | `FramingSafety` | Leave the completed row buffered, accept a string row for either slot while buffering |
| Unread models stay raw and initialized models expose their public result | `Lifecycle`, `PublicRefinement` | Initialize without demand, expose the escape marker, drop retained models at work-model end |
| Each public offer has a corresponding enabled work action subject to framing and explorer budget | `WorkAvailability` | Forbid a read while a row is buffered |
| The independent two-row caller can progress with a zero explorer budget | `CallerProgress` | Consult the explorer budget in the public offer |
| Replay checks enabled events, observed results and stages, and end | `Replay` | `reject-missing-end`, `reject-premature-result`, `reject-premature-stage`, `reject-row-labeled-read`, `reject-row-labeled-continuation` |

The slot- and row-quantified availability and retention checks cover
the finite token alphabets without listing separate schedules for each
payload or arrival order. They add guarantees that forward refinement
and the caller's existence-of-a-next-action check alone leave open.
The new replay controls alter only replay records. Both pass if event
validation is removed. The runtime continues to use the seven
server-generated fixtures and checks the Node stream's readable end.

Everystate and TLC 1.7.4 passed all four focused model configurations
and caught all twelve mutants. Both also passed the four public and
two private replays and rejected all five replay controls.
LLP references and pairing passed. Raw replay evidence is under
`.react/flight-r2-q68/`.
