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

\* @ref LLP 0071#b4
CallerIndependent ==
  /\ Len(Word) = (IF mode = "mutation" THEN 11 ELSE 32)
  /\ position \in 0..Len(Word) /\ calls = 0
  /\ (ENABLED Advance) = (position < Len(Word))
  /\ ~ENABLED (Advance /\ ~(position' = 1 + position /\ UNCHANGED mode /\
                             Offer(mode, host, Word[position+1], host')))
  /\ (mode = "mutation" /\ position = 8 => host.published.roots = <<"first", "second", "third">>)
  /\ (mode = "persistence" /\ position = 27 => host.published.roots = <<"third">>)
  /\ (position = Len(Word) =>
       /\ ~host.open
       /\ host.published.roots = (IF mode = "mutation" THEN <<"first","third">> ELSE <<>>))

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
  /\ (position = Len(Hidden) =>
       /\ host.published.roots = <<"second">>
       /\ "first" \in Available(host)
       /\ ~Allows(mode,host,Create("first")))
  /\ (position = Len(Revealed) =>
       /\ host.published.roots = <<"first">>
       /\ "second" \in host.retired)
  /\ (position = Len(PersistenceWord) =>
       /\ host.retired = {"first","second","third"}
       /\ LET building == Result(host,C("set")) IN
          \A x \in host.retired:
            /\ ~Allows(mode,host,Create(x))
            /\ ~Allows(mode,building,AppendRoot(x)))
====
