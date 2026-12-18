---- MODULE HookObservationEnvironment ----
EXTENDS Naturals, Sequences

\* @ref LLP 0453#b1
Mount(kind, arg, lazy, devStrict, calls, stored, initialize(_)) ==
  /\ kind \in {"state","reducer"}
  /\ calls = (IF ~lazy THEN <<>> ELSE IF devStrict THEN <<arg,arg>> ELSE <<arg>>)
  /\ stored = (IF lazy THEN initialize(arg) ELSE arg)

StableDispatch(before, after) == before = after

\* @ref LLP 0453#b2
\* The reducer projection applies equally to useState's basicStateReducer.
Value(previous, actions, stored, reduce(_, _)) ==
  LET Keep(value) == value
      R == INSTANCE UseReducerContract WITH Initialize <- Keep, Reduce <- reduce
  IN /\ Len(actions) > 0 /\ stored = R!Fold(previous, actions)

Sites == {"event","passive","layout","render"}
Published(site, previous, stored, frames) ==
  /\ site \in Sites
  /\ frames = (IF site = "render" \/ stored # previous THEN 1 ELSE 0)

Entered(kind, site, pending, previous, stored, entries) ==
  /\ kind \in {"state","reducer"} /\ site \in Sites
  /\ pending \in {"none","queued","lane"}
  /\ ~(site = "render" /\ pending = "lane")
  /\ entries = (IF site = "render" THEN 2
                ELSE IF kind = "state" /\ pending = "none" /\ previous = stored THEN 0 ELSE 1)
====
