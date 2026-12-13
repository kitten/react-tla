# Plan 14b package and bound audit

React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`, starting from
react-tla `931e6c85ac3670b851a3e6a213e3704104002890`.

- [x] Map both pinned package workspaces and their declared and build entry points.
- [x] Close or rule the remaining runtime and package surfaces.
- [x] Revisit R-103–R-107 and Row 70 with the existing controls.
- [x] Review proof prose, enumeration and speculative lifts under Q68.
- [ ] Verify coverage and bound evidence and land the independently reviewed commit.

## Scope and source reading

The inventory reads the pinned Git object. The root and compiler
manifests both declare `packages/*` within their respective
workspaces. That gives 40 packages under `packages/` and nine under
`compiler/packages/`. Package manifests hold public export conditions,
wildcards, binaries, module targets and published files. Rollup declares
87 distinct React workspace entry names. Private sources and npm
wrappers remain visible in the inventory. Fixture apps, test manifests
embedded inside packages, and standalone build scripts are outside these
two package workspaces.

The Plan 11 core map and Plan 14a renderer map establish the baseline
for public names. The Plan 12 bound table and Q68 sweep distinguish
positive profiles, expected counterexamples, trace templates and
prose-only evidence. On Flight, R-100 and R-103–R-107 name the remaining
public correspondence gaps. Plan 12's dispositions preserve them.
Plan 14b re-evaluates those gaps separately from the check counts.

The source review starts with `react/src/jsx/ReactJSXElement.js` and
`ReactJSX.js` for the public element construction seams that remained
open under R-122. The selector-local reuse logic in
`use-sync-external-store/src/useSyncExternalStoreWithSelector.js`
belongs to the wrapper package. The shim dispatch and comparison remain
uncovered under R-152. The [package map](react-package-coverage.md) records
the runtime, renderer, compiler, tooling and transport family dispositions.
The strict API coverage check compares the inventory to the pinned Git
object and requires a disposition for each package.

## Final configured bound inventory

The [property table](plan-12-bound-table.tsv) covers 1,374 distinct
operators from 519 tree configurations and the live standalone controls.
494 tree configurations exhausted. The other 25 are trace templates
and receive only concrete-word credit under R-129. Across the four
Everystate ledgers, 531 profiles passed and four named negative controls
rejected. The positive and negative records retain checker state counts
and the configuration paths retain bounds, constraints and overrides.
The live Map/Set witness uses the separate `actual.cfg` and its two
recorded variations. The Everystate front-end experiment, the four
archived `Wire*MC` tool evaluation configs, and the original spike
queue config supply historical evidence only.

The disposition column contains 1,339 finite positive property
dispositions under R-127/R-128 and R-130–R-147, 30 trace-only
dispositions under R-129, three Map/Set boundary dispositions under
R-093, and one expected violation under R-128. The single Q60 case is
`FlightScalarIndependence!DistinguishPreserved`. A collision would require
two distinct same-kind content identities to map to one. The admitted
renamings are injective within each kind. The collapse control violates
the predicate at initialization (11 generated and distinct states,
exit 12). Its [configuration](../../tree/l4/flight-wire/manual-configs/FlightScalarIndependence.collapse.cfg)
and [record](plan-14b-bound-evidence.ndjson) are both indexed on that row.
The Q60 classification stays local to the predicate. The convergence and
step operators retain finite R-128 credit.

The [Flight recheck](plan-14b-flight-review.md) records R-103–R-107
and the Row 70 obstruction. The property table credits exact configured
operators. Public correspondence beyond those profiles remains in the
end-review list.

## Q68 sweep

The final scan inventories 216 LLPs and 1,361 numbered behavior rules.
After the scope clarifications below, 642 rules are marked prose-only and
none of those are cited as a property guarantee. Pairing checks the
remaining rules against the configured TLA operators.

| Review surface | Finding and disposition |
| --- | --- |
| Plans 1–8 | The process rules in LLPs 0000–0005 catalog the invariants. Credit starts at the paired checks. The scheduler clock stops at time 3, so its Low and Idle expiry at 4 and 9 remains outside the checked horizon. The context nested-and-following case and larger tree histories stay open. Fixed host and Fizz callers establish their named traces at zero exploration budget. |
| Plan 9 prose scope | LLP 0091 B1 now limits credit to reservation and preservation. Payload-reference correspondence stays open. LLP 0141 B7 limits credit to the one-cell continuation. Its host assimilation premises stay open. LLPs 0104 and 0259 retain their explicitly unchecked projection and isolation assumptions. |
| Plans 2–11 per-cell products | Transition counter rotation, renderer frame projections, and the Flight occurrence, close and callback families still lack checked quotients preserving the distinct pending lanes, frames or observations. Existing controls stay active. The author table in LLP 0250 and the Flight matrix are fixture indexes. |
| Plan 9 optional lifts | The general composed-renaming statement is gone from the bounded generator comment. LLP 0165 B6 and the associated step configs have finite credit. LLP 0162 B30–B46 and the archived row product add no checked guarantee. |
| Plans 10–14b | Event branches, class parity, core APIs and element records cite exact finite profiles and report the domains they omit. Alternates vary the experiment. They provide no cutoff or verdict-stabilization evidence. |
