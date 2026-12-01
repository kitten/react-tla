# react-tla boundaries

**Type:** Explainer
**Status:** Active
**Systems:** react-tla
**Role:** Root
**Date:** 2026-12-01

## Intent and status

Find React bugs through counterexamples that replay on real builds. Make
React's public contracts independently importable as assumptions in models
of libraries built on React. [Brief](../docs/brief.md) records both goals.

## Behaviour

### B1: build coverage from the leaves

Prose-only. Check isolated state machines at L0, subsystem compositions at L1,
the reconciler at L2, and renderer host contracts at L3. At L4 cover Fizz with
hydration, then Flight/RSC over one binding, then React Native Fabric with
imperative paths and native event priorities. At L5 map every public export
to the nodes that define it. Class components follow the completed L2
reconciler as a parity branch.

### B2: adopt behaviour and then check invariants

Prose-only. Start with React's docs, tests, source comments, and observed
behaviour. Check real build traces for conformance, then check the model
against implementation-independent invariants. Apply the ruling process in
@ref LLP 0003#rulings to backwards failures.

### B3: keep public contracts independent

Prose-only. Write public contract modules in observable API vocabulary.
Keep them importable without the harness, renderer builds, or concrete
algorithm models. A library composes its own state machine with these
contracts.

## Sources

[Brief](../docs/brief.md), [decisions](../docs/decisions.md) Q16–Q22 and NS,
and [roadmap](../plan.md#8-roadmap) record the scope.

## Invariants

The catalogue in @ref LLP 0003#invariant-catalogue applies at the
applicable tree levels.

## Model

The tree starts empty in Plan 1. See @ref LLP 0005#model for the module boundary.

## Rulings

The project-wide process is in @ref LLP 0003#rulings.

## Verification and completion

The first implementation milestone is @ref LLP 0001#verify. Later slices
pair each behaviour rule with checked properties under @ref LLP 0002#pairing.
