# Plan 11 coverage checklist

- [x] Enumerate and index the pinned client and server declarations and bundles.
- [x] Map exports to existing checked rules and record missing facets.
- [x] Map DOM and Fabric event surfaces under Q55.
- [x] Check inventory, map, rulings and TLA links in the strict gate.
- [ ] Review the exact commit, verify the gate and land atomically.

The source inventory precedes the coverage mapping. Some source exports
do not appear in the graded bundles, and build-mode aliases add names.
Keep declaration and observation separate. Coverage records the
checked rule and existing bound rather than inferring a full API
guarantee from a neighboring node.
