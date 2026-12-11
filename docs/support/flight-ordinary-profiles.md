# Ordinary Date and registry-symbol producer profiles

This is exact-bound evidence for [LLP 0133 B6](../../llp/0133-flight-date-symbol.explainer.md#b6-check-the-fixed-b4-author-and-ordinary-whole-value-and-root-roles), independent of the B5 queue-stop seam. It uses the pinned webpack Node main production packages, no authored ledger use, intact FIFO input, normal end, an accepting writable and successful demand. In the three Promise profiles, the root row is accepted before either native Promise is settled. The two distinct native Promise handles each settle once, in either order. The designated root layout is `[P, Q, P, Q]`, with a result subscription through each index.

Let `d` be a valid unmodified native Date at epoch 253402300800000 (extended ISO year +010000), `e` a distinct Date at the same epoch, and `d1` a Date one millisecond later. Let `s = Symbol.for('q69-ordinary-λ')`, `t = Symbol.for('$Sline\n\ud800')` and `u = Symbol.for('react.transitional.element')`. All object own fields and array indices are in the displayed order.

| Profile | Root and outcomes | FIFO row IDs | Bytes |
| --- | --- | --- | ---: |
| B4 | Shared `H = {d}`. `P → {h: H, d, s}`, `Q → {h: H, d, e, t, s}` | `0,3,4,1,2` or `0,3,1,4,2` or `0,3,4,2,1` | 267 |
| BareDates | `P → d`, `Q → d` | `0,1,2` or `0,2,1` | 96 |
| BareSymbols | `P → s`, `Q → s` | `0,3,1,2` or `0,3,2,1` | 64 |
| DateRoot | Bare `d` | `0` | 34 |
| SymbolRoot | Bare `s` | `1,0` | 29 |
| DenseRoot | `[d,s,d1,s,u]` | `1,0` | 104 |
| SentinelRoot | Bare `u` | `0` | 6 |

In B4 the first retry owns H. With P first, s reserves 3 and t reserves 4. With Q first, t reserves 3 and s reserves 4. The middle word in the table comes from flushing after P but before Q retries, not backpressure. H.d is retained across both paths. The other Date sites P.d, Q.d and Q.e are distinct from H.d and each other even though all four epochs agree. This does not preserve the authored equality of H.d, P.d and Q.d. Likewise, the two bare Date result owners each get a separate equal-epoch Date even though they fulfill with one authored object. The repeated reads of each owner keep its one allocation. The distinct bare symbol results instead share their registry value and one definition.

The two ordinary sentinel placements were sent as authored values through `renderToPipeableStream`, then read through `createFromNodeStream`. Each produces a bare `"$"` token at the value position, not a definition. The dense profile does not put the sentinel at the head of the array and never exercises element construction. The claim does not include arbitrary sentinel placements.

## Checked seam

The producer starts with initial task debt, abstracts each fixed walk to one retry and permits flushing between the result retries or after both. The importing definition queues and regular model queues are separate. Each accepting flush emits all queued imports, then all queued regular rows, discharging one charge per emitted row. Either batching is possible independently of recipe service. The Server and Client line locations in LLP 0133 apply to these walks. In particular Date slots or bare values produce inline Date markers (B1), ordinary definitions reserve a distinct ID (B2), and the foreign H path targets the first result's own materialization (B3–B4).

The reader advances over the accepted whole-row FIFO one row at a time. Root demand, independent demand at each of four handle positions once the root publishes, each publication, and EOF are separately scheduled. Publication requires receipt of the owner recipe and its symbol and foreign H prerequisites. Each repeated result position observes the same allocation keys, because a recipe's materialized identity is by owner and slot, not by callback or by epoch. The model collapses parsing, native wake and callback execution to a publication guard and a value projection. It does not compare internal client transitions or callback order. The model checks H as one shared object with one Date slot, while native replay also asserts the actual own key `d`. The producer accounting check constrains closed words to the listed ID orders and the observation check fixes the registry key independently of definition ID.

Everystate 0.4.7 exhausts 16,166 generated and 4,147 distinct states, depth 24, empty queue, and checks fair completion over the full graph without symmetry. Each nonstuttering action permanently consumes a finite obligation, so weak fairness on their disjunction suffices here. Deliberately false assertions reach the P-first split flush, the reverse H home, EOF before any demand, and a bare symbol result grant before EOF. Dropping the symbol charge, using epoch as Date allocation identity, swapping the registry key, dropping the sentinel, and removing progress fairness are all caught by their configured properties.

The pinned public production replay checks exact bytes and all resolved artifact hashes against the [prior pin manifest](flight-date-roundtrip/pin.json). On Node v24.22.3 it runs twelve writer schedules producing eleven distinct words. It samples each schedule with eager root/result subscriptions and one-byte chunks, and again with late subscriptions after one whole-word write and clean EOF. Eager reads assert grants at every complete row boundary, and both modes assert the concrete alias partition, epochs and kinds, ordered own keys and dense indices, registry values, and fulfillment through all designated positions. Native replay checks actual publication milestones and concrete identities, not model-internal steps. Byte partitioning is sampled here, not exhaustively integrated into this model.

```sh
node docs/support/flight-ordinary-profiles/check.mjs
NODE_ENV=production node --conditions=react-server \
  docs/support/flight-ordinary-profiles/replay.mjs <workspace-with-pinned-Flight-build>
```

## Remaining scope

Only the seven exact profiles are candidates for bounded producer evidence. This is neither a Q60 cutoff nor closure of the full matrix row. In particular, the batch excludes invalid Dates (B1's location-dependent conversion is not checked), other sentinel placements, nonregistry or local symbols, other layouts and larger DAGs, cross-feature composition, non-accepting writables outside the independent B5 evidence, abnormal termination and renderer observations. R-092's authored alias loss is unchanged.
