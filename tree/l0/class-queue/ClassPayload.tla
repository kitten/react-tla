---- MODULE ClassPayload ----
EXTENDS Integers, TLC

Merge(state, partial) == partial @@ state

ApplyAt(state, update, props) ==
  CASE update.kind = "force" -> state
    [] update.kind = "noop" -> state
    [] update.kind = "append" ->
        Merge(state, ("x" :> (10 * (IF "x" \in DOMAIN state THEN state["x"] ELSE 0) + props)))
    [] update.kind = "replace" -> ("x" :> update.arg)
    [] OTHER -> Merge(state, (update.key :> update.arg))

====
