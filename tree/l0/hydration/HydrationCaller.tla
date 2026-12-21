---- MODULE HydrationCaller ----
EXTENDS HydrationContract
VARIABLE pos
W(op,r) == Request(op,r)
Word == << W("select","later"), W("begin","later"), W("pause","later"),
           W("begin","sibling"), W("reuse","sibling"), W("settle","sibling"),
           W("deliver","sibling"), W("begin","later"), W("replace","later"),
           W("settle","later"), W("deliver","later") >>
Begin == view = Initial({"later","sibling"}) /\ steps = 0 /\ pos = 0
Advance == pos < Len(Word) /\ Offer(view,Word[pos+1],view')
           /\ pos' = pos + 1 /\ UNCHANGED steps
CallerSpec == Begin /\ [][Advance]_<<view,steps,pos>>

\* @ref LLP 0076#b1 @invariant INV-HOST
Reuse == pos \in 6..Len(Word) => view.visible["sibling"] = "server"

\* @ref LLP 0076#b2 @invariant INV-HOST
Recovery == /\ (pos = 9 => view.visible["later"] = "server")
            /\ (pos >= 10 => view.visible["later"] = "client")

\* @ref LLP 0076#b4
Selection ==
  /\ (pos \in 1..9 => "later" \in view.wanted /\ "later" \notin view.ready)
  /\ (pos = 3 => view.working = "" /\ view.published.visible["later"] = "server")
  /\ (pos = 7 => view.delivered = <<"sibling">>)
  /\ (pos = 11 => view.delivered = <<"sibling","later">> /\ view.wanted = {})

\* @ref LLP 0076#b5
CallerIndependent ==
  /\ Len(Word) = 11 /\ pos \in 0..11 /\ steps = 0
  /\ (ENABLED Advance) = (pos < 11)
  /\ ~ENABLED (Advance /\ ~(pos' = 1 + pos /\ Offer(view, Word[pos+1], view')))
  /\ view.working = CASE pos \in {2, 8, 9} -> "later"
                       [] pos \in {4, 5} -> "sibling"
                       [] OTHER -> ""
  /\ view.ready = (IF pos < 6 THEN {} ELSE IF pos < 10 THEN {"sibling"} ELSE {"sibling", "later"})
  /\ view.delivered = (IF pos < 7 THEN <<>> ELSE IF pos < 11 THEN <<"sibling">> ELSE <<"sibling", "later">>)
====
