---- MODULE TraceDOMHydration ----
EXTENDS DOMHydration, DOMHydrationObservation
VARIABLES host, pos, layouts

Completed(s,region) ==
  LET witness == Witnesses[region] IN
  IF witness.replaced THEN witness.target \in s.recovered
  ELSE IF witness.target = "root" THEN s.rootDone
  ELSE witness.target \in s.closed

Init == host = Initial(Tree) /\ pos = 0 /\ layouts = {}
Advance ==
  /\ pos < Len(Calls)
  /\ LET a == Calls[pos+1] IN
     /\ Step(Tree,host,a,host')
     /\ CASE a.op = "layout" ->
               a.arg \in DOMAIN Witnesses \ layouts /\ layouts' = layouts \cup {a.arg}
          [] a.op = "click" ->
               a.arg \in layouts /\ Completed(host,a.arg) /\ UNCHANGED layouts
          [] a.op = "snapshot" ->
               (\A r \in layouts : Completed(host,r)) /\ UNCHANGED layouts
          [] OTHER -> UNCHANGED layouts
  /\ pos' = pos+1
Spec == Init /\ [][Advance]_<<host,pos,layouts>>

\* @ref LLP 0076#b6 @invariant INV-HOST
NeverAccepted == ~(Len(Calls) > 0 /\ pos = Len(Calls) /\ Calls[pos].op = "snapshot"
                   /\ layouts = DOMAIN Witnesses)
====
