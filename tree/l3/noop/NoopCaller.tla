---- MODULE NoopCaller ----
EXTENDS NoopContract
VARIABLE position

Create(x) == Call("create",x,"","","value outside explorer",<<>>)
PutRoot(x) == Call("insert",x,"","","",<<>>)
RemoveRoot(x) == Call("remove",x,"","","",<<>>)
Update(x) == Call("update",x,"","","updated",<<>>)

MutationWord == <<Create("first"), Create("second"), Create("third"), C("prepare"),
          PutRoot("first"), PutRoot("second"), PutRoot("third"), C("reset"),
          C("prepare"), RemoveRoot("second"), C("reset")>>

AppendRoot(x) == Call("append",x,"","","",<<>>)
Hide(x, p) == Call("cloneHidden",x,p,"","hidden",<<>>)
Swap == <<C("seal"), C("prepare"), C("replace"), C("reset")>>
Publish(x) == <<C("set"), AppendRoot(x)>> \o Swap
Mount == <<Create("first")>> \o Publish("first")
Hidden == Mount \o <<Hide("second","first")>> \o Publish("second")
Revealed == Hidden \o Publish("first")
HiddenAgain == Revealed \o <<Hide("third","first")>> \o Publish("third")
PersistenceWord == HiddenAgain \o <<C("set")>> \o Swap
Word == IF mode = "mutation" THEN MutationWord ELSE PersistenceWord

Begin == position = 0 /\ host = Start /\ mode \in {"mutation","persistence"} /\ calls = 0
Advance ==
  /\ position < Len(Word)
  /\ Offer(mode,host,Word[position+1],host')
  /\ position' = position+1
  /\ UNCHANGED <<mode,calls>>
CallerSpec == Begin /\ [][Advance]_<<vars,position>>

\* Expected public image at each reset, including the intervening calls.
ExpectedRoots(n) ==
  IF mode = "mutation" THEN
    IF n < 8 THEN <<>> ELSE
    IF n < 11 THEN <<"first","second","third">> ELSE <<"first","third">>
  ELSE CASE n < 7 -> <<>>
         [] n < 14 -> <<"first">>
         [] n < 20 -> <<"second">>
         [] n < 27 -> <<"first">>
         [] n < 32 -> <<"third">>
         [] OTHER -> <<>>

\* Replacement precedes reset by one call. Neither sealing nor preparing
\* may write the live roots or consume the candidate.
WorkingState ==
  IF mode = "mutation" THEN
    host.roots = (CASE position < 5 -> <<>>
                    [] position = 5 -> <<"first">>
                    [] position = 6 -> <<"first","second">>
                    [] position < 10 -> <<"first","second","third">>
                    [] OTHER -> <<"first","third">>)
  ELSE
    /\ host.roots = ExpectedRoots(position + 1)
    /\ host.stage = (CASE position \in {2,3,9,10,15,16,22,23,28} -> "building"
                       [] position \in {4,5,11,12,17,18,24,25,29,30} -> "sealed"
                       [] OTHER -> "none")
    /\ host.pending = (CASE position \in (3..5) \cup (16..18) -> <<"first">>
                         [] position \in 10..12 -> <<"second">>
                         [] position \in 23..25 -> <<"third">>
                         [] OTHER -> <<>>)

ExpectedImage ==
  [roots |-> ExpectedRoots(position),
   nodes |-> [x \in Items(ExpectedRoots(position)) |->
       [value |-> IF mode = "persistence" /\ x /= "first" THEN "hidden" ELSE "value outside explorer",
        children |-> <<>>]]]

AnchorOrder ==
  LET move == Call("insert","third","","second","",<<>>)
  IN /\ Allows(mode,host,move)
     /\ Result(host,move) = [host EXCEPT !.roots = <<"first","third","second">>]
     /\ ~Allows(mode,host,Call("insert","third","","third","",<<>>))
     /\ ~Allows(mode,host,Call("insert","third","","missing","",<<>>))

\* @ref LLP 0071#b4
CallerIndependent ==
  /\ (Begin => position = 0 /\ host = Start /\ calls = 0 /\ mode \in {"mutation","persistence"})
  /\ \A m \in {"mutation","persistence"} :
       ENABLED (position' = 0 /\ host' = Start /\ mode' = m /\ calls' = 0 /\ Begin')
  /\ (position = 0 => ~Allows("unknown",host,Create("first")))
  /\ (mode = "mutation" /\ position = 7 => AnchorOrder)
  /\ Len(Word) = (IF mode = "mutation" THEN 11 ELSE 32)
  /\ position \in 0..Len(Word) /\ calls = 0
  /\ (ENABLED Advance) = (position < Len(Word))
  /\ ~ENABLED (Advance /\ ~(position' = 1 + position /\ UNCHANGED mode /\
                             Offer(mode, host, Word[position+1], host')))
  /\ WorkingState
  /\ host.published = ExpectedImage
  /\ host.open = (IF mode = "mutation" THEN position \in (4..7) \cup (9..10)
                  ELSE position \in {5,6,12,13,18,19,25,26,30,31})

HiddenCopy(x) ==
  /\ x \in DOMAIN host.nodes
  /\ host.nodes[x].hiddenSource = "first"
  /\ Available(host) = {"first",x}
  /\ ~Allows(mode,host,Create("first"))

OrdinaryClone ==
  LET clone == Call("clone","copy","first","","updated",<<>>)
      nodes == [x \in {"first","copy"} |->
                  IF x = "first" THEN host.nodes[x]
                  ELSE [value |-> "updated", children |-> <<>>, hiddenSource |-> ""]]
  IN /\ Allows(mode,host,clone)
     /\ Result(host,clone) = [host EXCEPT !.nodes = nodes]
     /\ ~Allows(mode,host,[clone EXCEPT !.x = "first"])

\* @ref LLP 0071#b2 @invariant INV-HOST
RejectInvalid == IF mode = "mutation" THEN
  /\ (position = 1 => ~Allows(mode,host,Create("first")))
  /\ (position = 4 => ~Allows(mode,host,Update("first")))
  /\ (position = 10 =>
       /\ ~Allows(mode,host,RemoveRoot("second"))
       /\ ~Allows(mode,host,PutRoot("second"))
       /\ ~Allows(mode,host,Update("second")))
  /\ (position = 11 => ~Allows(mode,host,Create("second")))
  ELSE
  /\ (position = 7 => OrdinaryClone)
  /\ (~host.open /\ host.stage # "none" =>
       /\ Allows(mode,host,C("discard"))
       /\ Result(host,C("discard")) = [host EXCEPT !.stage = "none", !.pending = <<>>])
  /\ host.retired = (IF position < 19 THEN {} ELSE
                      IF position < 31 THEN {"second"} ELSE {"first","second","third"})
  /\ (position \in 8..18 => HiddenCopy("second"))
  /\ (position \in 21..30 => HiddenCopy("third"))
  /\ (position = Len(PersistenceWord) =>
       /\ host.retired = {"first","second","third"}
       /\ LET building == Result(host,C("set")) IN
          \A x \in host.retired:
            /\ ~Allows(mode,host,Create(x))
            /\ ~Allows(mode,building,AppendRoot(x)))
====
