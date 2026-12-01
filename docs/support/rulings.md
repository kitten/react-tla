# Rulings

## R-001

Phil Pluckthun, 2026-12-01, Q6: UNDOCUMENTED React behaviour. A silent
mid-render external store write caused a torn commit on the published spike
build. The [silent replay](../../spike/trace-uses-silent.ndjson) and
[notifying replay](../../spike/trace-uses.ndjson) show the difference.
[LLP 0003](../../llp/0003-sources-and-rulings.explainer.md#rulings) records
the qualification to INV-TEAR.
