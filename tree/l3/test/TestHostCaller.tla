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

Begin == position = 0 /\ host = ReceivingStart /\ calls = 0
Advance ==
  /\ position < Len(Word)
  /\ Offer(host,Word[position+1],host')
  /\ position' = position+1 /\ UNCHANGED calls
CallerSpec == Begin /\ [][Advance]_<<vars,position>>

\* @ref LLP 0072#b4
CallerIndependent ==
  /\ (position > 0 => host.received = Word[position])
  /\ Len(Word) = 16 /\ position \in 0..16 /\ calls = 0
  /\ [i \in DOMAIN Word |-> Word[i].op] =
       <<"create", "create", "initial", "prepare", "insert", "reset", "prepare", "hide",
        "reset", "prepare", "update", "show", "reset", "prepare", "remove", "reset">>
  /\ (ENABLED Advance) = (position < 16)
  /\ ~ENABLED (Advance /\ ~(position' = 1 + position /\ Offer(host, Word[position+1], host')))
  /\ (position = 11 => host.nodes["inner"].value = "changed" /\ host.nodes["inner"].hidden)
  /\ (position = 16 => ~host.open /\ host.published.roots = <<>>)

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
  /\ (position \in 2..12 =>
       /\ host.nodes["inner"].value = (IF position < 11 THEN "text" ELSE "changed")
       /\ host.nodes["inner"].hidden = (position \in 8..11))
  /\ (position \in 6..15 =>
       /\ host.published.roots = <<"outer">>
       /\ host.published.nodes["outer"].children = <<"inner">>
       /\ host.published.nodes["outer"].value = "props"
       /\ host.published.nodes["inner"].value = (IF position < 13 THEN "text" ELSE "changed")
       /\ host.published.nodes["inner"].hidden = (position \in 9..12))
  /\ (position = 9 => host.published.nodes["inner"].hidden)
  /\ (position = 13 =>
        /\ ~host.published.nodes["inner"].hidden
        /\ host.published.nodes["inner"].value = "changed"
        /\ host.published.nodes["outer"].children = <<"inner">>)
====
