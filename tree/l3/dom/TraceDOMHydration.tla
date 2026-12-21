---- MODULE TraceDOMHydration ----
EXTENDS DOMHydration, DOMHydrationObservation
VARIABLES host, pos, layouts, paused

Completed(s,region) ==
  LET witness == Witnesses[region] IN
  IF witness.replaced THEN witness.target \in s.recovered
  ELSE IF witness.target = "root" THEN s.rootDone
  ELSE witness.target \in s.closed

LayoutReady(s,region) ==
  Completed(s,region) \/ Witnesses[region].target \in s.committed

Init == host = Initial(Tree) /\ pos = 0 /\ layouts = {} /\ paused = {}
Advance ==
  /\ pos < Len(Calls)
  /\ LET a == Calls[pos+1] IN
     /\ Step(Tree,host,a,host')
     /\ paused' = CASE a.op = "snapshot" -> {}
                    [] a.op = "resetAfterCommit" /\ host.attempt.target # "" /\ ~host.mismatch ->
                         paused \cup {host.attempt.target}
                    [] OTHER -> paused
     /\ CASE a.op = "layout" ->
               a.arg \in DOMAIN Witnesses \ layouts /\ LayoutReady(host,a.arg)
               /\ layouts' = layouts \cup {a.arg}
          [] a.op = "click" ->
               a.arg \in layouts /\ Completed(host,a.arg) /\ UNCHANGED layouts
          [] a.op = "snapshot" ->
               /\ host.attempt.target = "" /\ host.traversed = {} /\ host.committed = host.closed
               /\ \A r \in layouts : Completed(host,r)
               /\ (a.arg = "blocked" => Witnesses["first"].target \in paused)
               /\ UNCHANGED layouts
          [] OTHER -> UNCHANGED layouts
  /\ pos' = pos+1
Spec == Init /\ [][Advance]_<<host,pos,layouts,paused>>

\* @ref LLP 0076#b6 @invariant INV-HOST
NeverAccepted == ~(Len(Calls) > 0 /\ pos = Len(Calls) /\ Calls[pos].op = "snapshot"
                   /\ layouts = DOMAIN Witnesses)
====
