# FlightN–FlightQ abstract mutation evidence

The audit at `e39247c3` covered 39 checker configs for 26 module basenames in
`tree/l4/flight-wire`. It resolved each existing registration to the checked
module and config in the same order as [the checker](../../scripts/check.mjs),
using the explicit config first, then the primary config of the explicit
module or of the edited source.

Twelve distinct module/property pairs had no named registration. All twelve
qualified for the runner's named-invariant exemption and appeared in both the
primary and alternate configs of their respective modules. Another 46
config/property pairs already had a named registration through the other
config of the same module. Coverage here follows the runner's module/property
rule, with at least one mutant exercised against each alternate config.

Each new [registration](../../tree/l4/flight-wire/flight-n-to-q.mutants.mjs)
produced the named invariant violation with everystate 0.4.7 (exit 12).
The checker selected only the listed property for each mutant.

| Config (without `.cfg`) | Property | Mutant | Distinct states at violation |
| --- | --- | --- | ---: |
| FlightOrderedCompletion | Framed | `ordered-completion-premature-frame` | 41 |
| FlightOrderedCompletion | ProducerOrder | `ordered-completion-reorders-inline` | 17 |
| FlightOrderedCompletion | Writers | `ordered-completion-ignores-writer-debt` | 19 |
| FlightOrderedCompletion | StreamPrefix | `ordered-completion-bypasses-predecessor` | 205 |
| FlightOrderedCompletion | Slots | `ordered-completion-reuses-first-slot` | 584 |
| FlightOrderedTerminal | StreamPrefix | `ordered-terminal-skips-predecessor` | 131 |
| FlightOrderedTerminal.alt | IteratorSlots | `ordered-terminal-settles-unready-result` | 1044 |
| FlightOrdinaryIdentity | ContentOracle | `ordinary-identity-drops-result-content` | 29 |
| FlightOrdinaryIdentity | RoleBinding | `ordinary-identity-rebinds-roles` | 13 |
| FlightOrdinaryIdentity | OrdinaryEnabled | `ordinary-identity-blocks-root-after-reservation` | 5 |
| FlightQuiescentRender.alt | FinalTree | `quiescent-render-fixes-arity` | 5121 |
| FlightQuiescentRender | SameTree | `quiescent-render-retains-reveal-order` | 1234 |

All eight clean models and seven existing mutants selected by this focused
run also passed. The registration audit found zero uncovered module/property
pairs in the partition after the additions.

```sh
pnpm --config.verify-deps-before-run=false --offline check --jobs 6 --workers 1 --timings \
  --only FlightOrderedCompletion --only FlightOrderedCompletion.alt \
  --only FlightOrderedTerminal --only FlightOrderedTerminal.alt \
  --only FlightOrdinaryIdentity --only FlightOrdinaryIdentity.alt \
  --only FlightQuiescentRender --only FlightQuiescentRender.alt
```
