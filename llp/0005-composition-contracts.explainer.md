# Composition contracts

**Type:** Explainer
**Status:** Active
**Systems:** TLA+ tree and composition boundaries
**Date:** 2026-12-01

## Intent and status

Compose small state machines while preserving the assumptions that make
their local checks sound.

## Behaviour

### B1: state the shared-field interface

Prose-only. Describe one field group per interface module and corresponding
LLP table. List the owner, readers, writers and clearers with the windows
when they may act. State the invariant required outside those windows.

### B2: discharge assumptions before checking a composition

Prose-only. Each child refines its own contract. Discharge each child's
assumptions from the other's guarantees. Use a non-circular assume-guarantee
rule by default, proving one side first by induction. Use the Abadi–Lamport
composition theorem where the dependence is mutual. The composition refines
its own contract and satisfies the applicable backwards invariants. Above
the leaves, compose child contracts.

## Sources

[Decisions](../docs/decisions.md) Q7–Q10 and
[composition checks](../plan.md#composition-checks-at-each-step).
`Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:189@f732f2ad70f3`
is an example writer of shared fiber and ancestor lane fields.

## Boundary contract

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Per group | Node retaining the field | Nodes observing it | Actions permitted to change it | Trigger and phase of each action | Obligation outside the permitted windows |

## Invariants

List each resulting node's applicable backwards invariants in its LLP.

## Model

Keep interface modules hand-written. Public contracts depend on observable
behaviour only and can be imported directly by library models. Algorithm
models, refinement checks, and trace validation import the contracts they
check.

## Rulings

Record changes to composition assumptions and guarantees with any ruling
that motivates them.

## Verification and completion

A composed node needs each child refinement, assumption discharge, composed
refinement, and applicable backwards invariant check before completion.
