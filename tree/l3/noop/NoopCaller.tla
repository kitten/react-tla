---- MODULE NoopCaller ----
EXTENDS NoopContract
VARIABLE position

Create(x) == Call("create",x,"","","value outside explorer",<<>>)
PutRoot(x) == Call("insert",x,"","","",<<>>)
RemoveRoot(x) == Call("remove",x,"","","",<<>>)
Update(x) == Call("update",x,"","","updated",<<>>)

Word == <<Create("first"), Create("second"), Create("third"), C("prepare"),
          PutRoot("first"), PutRoot("second"), PutRoot("third"), C("reset"),
          C("prepare"), RemoveRoot("second"), C("reset")>>

Begin == position = 0 /\ host = Start /\ mode = "mutation" /\ calls = 0
Advance ==
  /\ position < Len(Word)
  /\ Offer(mode,host,Word[position+1],host')
  /\ position' = position+1
  /\ UNCHANGED <<mode,calls>>
CallerSpec == Begin /\ [][Advance]_<<vars,position>>

\* @ref LLP 0071#b4
CallerIndependent ==
  IF position < Len(Word)
  THEN ENABLED Advance
  ELSE host.published.roots = <<"first","third">>

\* @ref LLP 0071#b2 @invariant INV-HOST
RejectInvalid ==
  /\ (position = 1 => ~Allows(mode,host,Create("first")))
  /\ (position = 4 => ~Allows(mode,host,Update("first")))
  /\ (position = 10 =>
       /\ ~Allows(mode,host,RemoveRoot("second"))
       /\ ~Allows(mode,host,PutRoot("second"))
       /\ ~Allows(mode,host,Update("second")))
  /\ (position = 11 => ~Allows(mode,host,Create("second")))
====
