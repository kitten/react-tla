# Flight cyclic row evidence

[LLP 0093 B14](../../llp/0093-flight-wire.explainer.md#b14-a-simple-row-cycle-drains-without-reading-a-hole)
states the source argument and its boundary. The replay uses the actual
webpack Node server bytes from a plain root with nested Map values and
an innermost record pointing back to the root's inline record. It
checks the generated ring shape before replaying it. No row is edited
or synthesized. The only accepted non-model row is the leading
development time prelude.

`pnpm check:flight-wire <report-directory>` runs pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and release 19.3.1 in
development and production. Each profile checks the original byte
sequence and every logical row permutation of two-, three-, and
four-row rings. First demand runs before the first row, after every
prefix, or after EOF. Each permuted model row is split before the
terminator. The report stores the captured rows, orders, demand
positions, runtime versions and bundle hashes. All 182 schedules per
profile use fresh clients and compare own fields, Map contents, and
closing identity against the authored graph. Prefix checks use a
native Promise continuation, not an instrumented chunk callback.

The model and its abstract negative controls run under `pnpm check`.
Neither the bounded checks nor the source argument changes Q55,
the final-tree clause, or the existing authored-value projections.
EOF does not finish outstanding cyclic work.
