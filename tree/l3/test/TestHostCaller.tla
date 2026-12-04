---- MODULE TestHostCaller ----
EXTENDS TestHostContract
VARIABLE position

Element == Create("outer","element","box","props")
Text == Create("inner","text","","text")
PutOuter == Edge("insert","outer","","")
RemoveOuter == Edge("remove","outer","","")
TextWrite == Write("update","inner","text","changed")
Word == <<Element, Text, Edge("initial","inner","outer",""),
          Control("prepare"), PutOuter, Control("reset"),
          Control("prepare"), Write("hide","inner","text",""), Control("reset"),
          Control("prepare"), TextWrite, Write("show","inner","text",""), Control("reset"),
          Control("prepare"), RemoveOuter, Control("reset")>>

Begin == position = 0 /\ host = Start /\ calls = 0
Advance ==
  /\ position < Len(Word)
  /\ Offer(host,Word[position+1],host')
  /\ position' = position+1 /\ UNCHANGED calls
CallerSpec == Begin /\ [][Advance]_<<vars,position>>

\* @ref LLP 0072#b4
CallerIndependent == position < Len(Word) => ENABLED Advance

\* @ref LLP 0072#b2 @invariant INV-HOST
RejectInvalid ==
  /\ (position = 1 => ~Allows(host,Element))
  /\ (position = 4 => ~Allows(host,TextWrite))
  /\ (position = 15 =>
        /\ ~Allows(host,RemoveOuter)
        /\ ~Allows(host,PutOuter)
        /\ ~Allows(host,TextWrite)
        /\ ~Allows(host,Write("show","inner","text","")))
  /\ (position = 16 =>
        /\ host.retired = {"outer","inner"}
        /\ ~Allows(host,Element) /\ ~Allows(host,Text))

\* @ref LLP 0072#b3
Visibility ==
  /\ (position = 9 => host.published.nodes["inner"].hidden)
  /\ (position = 13 =>
        /\ ~host.published.nodes["inner"].hidden
        /\ host.published.nodes["inner"].value = "changed"
        /\ host.published.nodes["outer"].children = <<"inner">>)
====
