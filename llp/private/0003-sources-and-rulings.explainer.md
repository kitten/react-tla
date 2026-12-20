# Reviewing a backwards failure

**Type:** Explainer
**Status:** Active
**Systems:** Evidence maintenance and classification

## Follow a disagreement

Save the smallest replay, the expected reading and its source, and the
observed difference. Separate a checker or adapter error from a model
counterexample. Check for existing rulings before recording a new finding.
Keep upstream drafts local.

Minimise the counterexample and replay it on the pinned
development and production builds. Record the triggering inputs, mode,
and observation boundary with each outcome. If a replay cannot exercise
the modeled steps, record the obstruction with the disposition under
[Rulings](../0486-ruling-catalogue.explainer.md#rulings).

Classify each backwards failure by its cause. The categories include MODEL-CORRECTION, CALLER-CONTRACT-BREACH,
REACT-BUG, INTENDED, or UNDOCUMENTED. Record the counterexample, replay,
sources, verdict, and affected LLP rules and TLA properties
in the owning LLP or TLA annotation. See the [rulings](../0486-ruling-catalogue.explainer.md#category-counts).

Use the [source grades](../0486-ruling-catalogue.explainer.md#b1-grade-by-source) independently
of the ruling category. Add one row to the [category ledger](../0486-ruling-catalogue.explainer.md#category-counts)
with the evidence anchor, scope, disposition and status. Keep retired IDs
reserved. Regenerate the counts using the [workspace checks](0001-project-setup.guide.md#workspace-style-checks).

## Repeat the pin comparison

Production replays on both builds reproduced surplus-read failure, late-pipe failure and
R-096. The text control for R-157 also ran in development. Use
`pnpm flight pin-refresh --mode production -- main .react` and
`pnpm flight pin-refresh --mode production -- release .react`.
The command name refers to the [original refresh](../0090-flight.explainer.md#pin-refresh-evidence).
It reads the prepared bundles without advancing the pin.
