# Authoring LLPs

**Type:** Guide
**Status:** Active
**Systems:** Specification and property maintenance

Use these conventions in the checkout to keep [numbered LLPs](../../README.md#llp-index)
and their checked properties in sync. Run commands at the checkout root.

## Layout

Keep checkout procedures in `llp/private/`. The installed index and proof
lookup read only public LLPs. Link public claims to shipped evidence.

Use numbered files under `llp/` with a `.explainer.md` or `.guide.md`
suffix and a metadata block. Use Active for a current contract, Draft for
work in progress, and Deferred for intentionally postponed work. Numbers
identify documents permanently. Use sparse `@ref LLP` references to the
section that explains an implementation decision.

Explain rules, justifications and exceptions in LLPs or TLA, or cite React
docs, tests or source comments. Keep other Markdown and code comments terse.

Before adding verification material, identify the rule or ruling it supports.
Keep reproducible inputs, bounds, counterexamples and evidence that changes
the conclusion. A build revision can be part of that evidence. Leave local
pass announcements, machine timings, retry histories and temporary file
paths in the task report. Apply the same check when reviewing an LLP diff.

## Behaviour explainers

Use Intent and status, Behaviour, Sources, Invariants, Model, Rulings, and
Verification and completion. Add Boundary contract for compositions.
Number Behaviour headings `B1:`, `B2:` and so on. Cite in-repo material
only. For upstream evidence use the `Docs <page>#<anchor>`,
`Test <file> "<title>"`, and `Source <file>:<line>@<sha>` forms in the
[docs](../../conformance/docs-index.md), [test](../../conformance/test-index.md),
and [source](../../conformance/source-index.md) indexes. Keep external links in
those indexes.

Place standalone check profiles in the model node's `manual-configs/`
directory. Their launchers select them explicitly, and the bound inventory
tracks their evidence separately from ordinary model discovery.

## Pairing

Choose an LLP's scope by the behaviour it describes. Several tree nodes may
share one LLP and several modules may state the rules of one LLP.

Every invariant or temporal property named in a checker config has an
immediately preceding `@ref LLP` rule reference with a `#bN` anchor on its
TypeScript or hand-written TLA definition. Use a block comment in TypeScript
and a TLA block or line comment in hand-written modules. Name the matching
property in the rule as `TLA tree/l0/node/Module.tla#Property`. A rule with
no TLA property must explicitly say `prose-only`.

List checked backwards invariants in the Invariants section, with a TLA
property on the same line as the INV id. Add `@invariant INV-...` to the
property's comment alongside the LLP rule reference. Update prose and checked
properties together.

## Editing an LLP

In an explainer, lead with the behaviour, the conditions under which it
holds and what the observer can see. In a guide, put prerequisites before
the command and the expected result beside it. Keep examples that show
where a rule applies or why an exception matters.

Name the actor and the action. Replace introductions, repeated summaries
and vague assurances with the claim itself. Split a dense paragraph where
it moves from a premise to an argument or from a result to its limits.
Use lists for parallel cases. Cut repetition only when the claims have
the same scope. Leave clear prose alone.

Keep the force of each claim. “May” and “must”, “some” and “all”, and
“enabled” and “eventually taken” are different. Preserve quantifiers,
negation, action order, fairness assumptions and the direction of each
implication. Keep the bounds, build, host and observation point with the
result. Limit replay claims to the traces observed. A finite check alone
cannot establish an unbounded claim. Keep source arguments, checked
results and rulings distinct.

Describe the implementation or behaviour. Strip work notes such as
incidental benchmark timings and speedups, progress reports, plans,
next steps, change histories, accounts of review rounds and implementation
details outside the specification. Keep any measurement or count that
defines a bound or cutoff, records a checked result or supports a ruling.
Before cutting, check that readers can still apply the contract, follow
the proof, trace the evidence and reproduce the example. State any
remaining proof obligation as a limit on the claim.

Compare the edit with the original. Preserve formulas and symbols verbatim,
identifiers, paths, commands, quoted evidence, citations and ruling IDs.
Keep behaviour labels, property pairings, `prose-only` markers, `@ref`
targets and explicit anchors intact. Check incoming links before reflowing
line-cited passages or changing headings. Preserve every referenced anchor.
If a cut might change the meaning, keep the passage and flag it for review
outside the LLP.

## Verification

Run `pnpm check llp-refs` for numbered targets, anchors and evidence
citations. Run `pnpm check pairing` for both directions of the property
mapping and the invariants listed by each LLP.

For each check, name its passing profile or replay command and record the
inputs and assumptions that bound the claim. For a guarded property, show
how the triggering case is reachable in the credited profile. Distinguish
passing checks, expected counterexamples and recorded allowances.
