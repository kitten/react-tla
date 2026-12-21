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

\* Exercise a fresh anchored insert, then a same-parent move, from a
\* constructed prefix without changing the fixed caller word.
AnchorOrder ==
  LET extra == Create("extra","text","","extra")
      add == Edge("insert","extra","","outer")
      move == Edge("insert","outer","","extra")
  IN /\ Allows(host,extra)
     /\ LET expanded == Result(host,extra)
        IN /\ Allows(expanded,Control("prepare"))
           /\ LET open == Result(expanded,Control("prepare"))
              IN /\ Allows(open,PutOuter)
                 /\ LET first == Result(open,PutOuter)
                    IN /\ Allows(first,add)
                       /\ ~Allows(first,Edge("insert","extra","","inner"))
                       /\ LET pair == Result(first,add)
                          IN /\ pair.roots = <<"extra","outer">>
                             /\ ~Allows(pair,Edge("insert","outer","","outer"))
                             /\ Allows(pair,move)
                             /\ Result(pair,move).roots = <<"outer","extra">>

\* @ref LLP 0072#b4
CallerIndependent ==
  /\ (Begin => position = 0 /\ host = ReceivingStart /\ calls = 0)
  /\ ENABLED (position' = 0 /\ host' = ReceivingStart /\ calls' = 0 /\ Begin')
  /\ (position = 3 => AnchorOrder)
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

\* Independent record images for the two allocations, their edits and retirement.
ExpectedNodes(n) ==
  [x \in (IF n = 0 THEN {} ELSE IF n = 1 THEN {"outer"} ELSE {"outer","inner"}) |->
    IF x = "outer"
    THEN [kind |-> "element", label |-> "box", value |-> "props", hidden |-> FALSE,
          children |-> IF n < 3 THEN <<>> ELSE <<"inner">>]
    ELSE [kind |-> "text", label |-> "", value |-> IF n < 11 THEN "text" ELSE "changed",
          hidden |-> n \in 8..11, children |-> <<>>]]

\* @ref LLP 0072#b3
Visibility ==
  /\ host.nodes = ExpectedNodes(position)
  /\ host.roots = (IF position \in 5..14 THEN <<"outer">> ELSE <<>>)
  /\ host.open = (position \in (4..5) \cup (7..8) \cup (10..12) \cup (14..15))
  /\ host.retired = (IF position < 15 THEN {} ELSE {"outer","inner"})
  /\ host.published =
       IF position \in 6..15
       THEN [roots |-> <<"outer">>, nodes |-> ExpectedNodes(
                IF position < 9 THEN 6 ELSE IF position < 13 THEN 9 ELSE 13)]
       ELSE [roots |-> <<>>, nodes |-> ExpectedNodes(0)]
====
