---- MODULE UseReducerContract ----
EXTENDS Naturals, Sequences
CONSTANTS Initialize(_), Reduce(_, _)

\* @ref LLP 0333#b5
\* Ordinary mount. The consumer supplies the pure initializer and reducer.
Mount(arg, lazy, calls, stored) ==
  /\ calls = (IF lazy THEN <<arg>> ELSE <<>>)
  /\ stored = (IF lazy THEN Initialize(arg) ELSE arg)

RECURSIVE Fold(_, _)
Fold(previous, actions) ==
  IF actions = <<>> THEN previous
  ELSE Fold(Reduce(previous, Head(actions)), Tail(actions))

\* One measured batch ending in the dispatch at site. Tokens encode
\* Object.is classes. A render-phase update restarts the current render.
Dispatch(site, previous, actions, stored, renders, frames) ==
  /\ site \in {"render", "passive", "layout", "event"}
  /\ Len(actions) > 0
  /\ stored = Fold(previous, actions)
  /\ renders = (IF site = "render" THEN 2 ELSE 1)
  /\ frames = (IF site = "render" \/ stored # previous THEN 1 ELSE 0)
====
