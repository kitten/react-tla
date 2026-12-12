# Children.map replacement paths

**Type:** Explainer
**Status:** Active
**Systems:** React.Children.map at the pin

## Intent and status

Reuse the traversal from LLP 0315 and observe one callback result as
a replacement element, an array of replacements, or an omitted result.

## Behaviour

### B1: Compose mapped keys with the original path

Keeping the same explicit key preserves the source path. A different
mapped key prefixes the source path. For a returned array, the source
path prefixes each retained element's relative path. Null replacements
are omitted.

TLA tree/l0/children-traversal/ChildrenMapping.tla#ReplacementPaths

### B2: Accept caller-supplied paths

A fixed caller checks a changed key and a returned array with
an empty explorer budget.

TLA tree/l0/children-traversal/ChildrenMappingCaller.tla#CallerProgress
TLA tree/l0/children-traversal/ChildrenMappingCaller.tla#CallerPaths

## Sources

- COMMENTED B1, `Source packages/react/src/ReactChildren.js:202@f732f2ad70f3`.
- TESTED B1, `Test packages/react/src/__tests__/ReactChildren-test.js "should retain key across two mappings"`.
- DERIVED B2 from the imported actions.

## Invariants

Key provenance retains the original traversal position and the
admitted relative paths in the checked profiles.

## Model

`ChildrenMapping` takes source paths and returned-array paths from
`ChildrenContract`. The trace decomposes the real emitted keys
over the fixture's key alphabet.

## Rulings

R-146 records the finite profiles. General string escaping,
iterable and lazy resolution remain outside them.

## Verification and completion

Check both configurations, the zero-budget caller and the mutants.
Replay four callback results on the pin and release. The replay
rejects a dropped replacement key.
