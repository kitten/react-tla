# Selector subscribers to a settings store

**Type:** Explainer
**Status:** Active
**Systems:** A library using client useSyncExternalStore

## Intent and status

Two readers in one mounted client view select different bits of a shared
immutable settings record. The library keeps its subscription callback
and both getter identities stable. Each write calls every active listener
synchronously. React may coalesce the resulting work. Each selector
returns a cached equivalence class, represented by a scalar.

## Behaviour

### B1: Each published selection comes from the store read

At the synchronous publication boundary both selected fields match their
projection from the snapshot read for that publication. Two different
selectors may legitimately return different values. An existing view may
show the previous settings until React publishes another view.

TLA tree/l5/library-contracts/SelectorStore.tla#FreshSelection

### B2: Changed readers have an outstanding request

If a write changes what a reader would return relative to its published
selection, its notification must request work. A later notification may
make the value equal again. Pending requests coalesce and a publication
consumes them together.

TLA tree/l5/library-contracts/SelectorStore.tla#ChangedReadersOwed

### B3: A caller can write and drain at zero exploration budget

The caller writes the low bit, then publishes the new selected pair.
Neither operation consumes the standalone explorer budget.

TLA tree/l5/library-contracts/SelectorStoreCaller.tla#CallerCanDrain

### B4: Apply every library input and observed frame in order

Accept each real view publication and check both selected fields at each
controlled drain. The replay rejects a disabled step, including an
incorrect drain observation.

TLA tree/l5/library-contracts/SelectorStoreTrace.tla#ReplaySelectors

## Sources

- B1 and B2 derive from the library's selectors and the snapshot-read and
  requesting relations of @ref LLP 0019#b1 and @ref LLP 0019#b3.
- B3 is a derived availability check for this caller.
- B4 is observed at the React pin in the library replay.

## Model

The library calls `Reads` and `Request` in ExternalStoreContract. The
strings `off` and `on` represent the two selected equivalence classes
at that contract boundary. An outstanding request is an obligation to
make synchronous work available. The model proves neither a deadline
nor that every intermediate write is painted. It starts with both
readers mounted and excludes different roots, silent writes and
hydration. The selector package's memoization implementation remains
outside this library model.

## Rulings

R-161 records the domain adapter and why the same-value composition
cannot be assumed for different selectors. R-163 records the checked
bounds. R-165 records a stale repeated-frame control.

## Verification and completion

`pnpm check libraries` checks both finite profiles, the zero-budget caller,
and the library and contract mutants. It replays the pinned development
and production builds in mutation and persistence hosts.
