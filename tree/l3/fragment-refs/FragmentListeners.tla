---- MODULE FragmentListeners ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea.
\* ReactFiberConfigDOM.js:3046,3875-3946 and React attachment windows.
EXTENDS Naturals
CONSTANTS Budget, Children, Options
VARIABLES left, live, registered, once, bound, delivered, prior, called,
          currentInstance, mode, held, owed
Ref == INSTANCE RefsContract WITH Instances <- {"fragment"}, Handles <- {"handle"}, InitialHandle <- "handle"
refVars == <<currentInstance, mode, held, owed>>
vars == <<left, live, registered, once, bound, delivered, prior, called, refVars>>

Init ==
  /\ Ref!Init /\ left = Budget
  /\ live = {} /\ registered = FALSE /\ once = FALSE /\ bound = {}
  /\ delivered = 0 /\ prior = 0 /\ called = FALSE

Mount(child) ==
  /\ Ref!Attach("fragment", "object")
  /\ live' = {child}
  /\ UNCHANGED <<registered, once, bound, delivered, prior, called>>
Insert(child) ==
  /\ Ref!attached /\ child \notin live
  /\ live' = live \cup {child}
  /\ bound' = IF registered THEN bound \cup {child} ELSE bound
  /\ UNCHANGED <<registered, once, delivered, prior, called, refVars>>
Delete(child) ==
  /\ child \in live
  /\ live' = live \ {child} /\ bound' = bound \ {child}
  /\ UNCHANGED <<registered, once, delivered, prior, called, refVars>>
Register(runOnce) ==
  /\ Ref!attached /\ ~registered
  /\ registered' = TRUE /\ once' = runOnce /\ bound' = live
  /\ UNCHANGED <<live, delivered, prior, called, refVars>>
Remove ==
  /\ registered /\ registered' = FALSE /\ bound' = {}
  /\ UNCHANGED <<live, once, delivered, prior, called, refVars>>
Click(child) ==
  /\ called' = (child \in bound) /\ prior' = delivered
  /\ delivered' = IF called' THEN delivered + 1 ELSE delivered
  /\ registered' = (registered /\ ~(called' /\ once))
  /\ bound' = IF registered' THEN bound ELSE {}
  /\ UNCHANGED <<live, once, refVars>>
Unmount ==
  /\ Ref!Detach
  /\ live' = {} /\ bound' = {} /\ registered' = FALSE
  /\ UNCHANGED <<once, delivered, prior, called>>

Next ==
  /\ left > 0 /\ left' = left - 1
  /\ \/ \E child \in Children : Mount(child) \/ Insert(child) \/ Delete(child) \/ Click(child)
     \/ \E runOnce \in Options : Register(runOnce)
     \/ Remove \/ Unmount
Spec == Init /\ [][Next]_vars

\* @ref LLP 0324#b1 @invariant INV-REFS
LiveAttachment ==
  /\ bound = (IF registered THEN live ELSE {})
  /\ (Ref!attached => held = "fragment")
  /\ (~Ref!attached => held = "clear" /\ live = {} /\ ~registered)

\* @ref LLP 0324#b2
ClickAccounting ==
  /\ delivered = (IF called THEN prior + 1 ELSE prior)
  /\ ~ENABLED (Next /\ ~(left > 0 /\ left - 1 = left'))
  /\ (left > 0 => \A child \in Children :
        /\ ENABLED (Click(child) /\ Next)
        /\ ~ENABLED (Click(child) /\ left' = (left - 1) /\
             ~( /\ delivered = prior' /\ (child \in bound) = called'
                /\ delivered' = delivered + (IF child \in bound THEN 1 ELSE 0)
                /\ registered' = (registered /\ ~(once /\ child \in bound))
                /\ bound' = (IF registered' THEN bound ELSE {})
                /\ UNCHANGED <<live, once, refVars>>)))
====
