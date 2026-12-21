---- MODULE DOMHostCaller ----
EXTENDS DOMHostContract
VARIABLE position

Element == Create("outer","element","box","")
Text == Create("inner","text","","text")
Finish == Surface("finish","outer","attr","direct","grid",TRUE)
PutOuter == Edge("insert","outer","","")
PutText == Edge("insert","inner","outer","")
RemoveOuter == Edge("remove","outer","","")
TextWrite == Write("update","inner","text","changed")
HideText == Write("hide","inner","text","")
ShowText == Write("show","inner","text","changed")
HideElement == Write("hide","outer","element","")
ShowElement == Write("show","outer","element","grid")
Word == <<Element, Text, Finish, Control("prepare"), PutOuter,
          Write("emptyText","outer","element",""), PutText, Control("reset"),
          Control("prepare"), HideText, HideElement, Control("reset"),
          Control("prepare"), TextWrite, ShowText, ShowElement, Control("reset"),
          Control("prepare"), RemoveOuter, Control("reset")>>

Begin == position = 0 /\ host = ReceivingStart /\ calls = 0
Advance ==
  /\ position < Len(Word)
  /\ Offer(host,Word[position+1],host')
  /\ position' = position+1 /\ UNCHANGED calls
CallerSpec == Begin /\ [][Advance]_<<vars,position>>

\* @ref LLP 0073#b4
CallerIndependent ==
  /\ (position > 0 => host.received = Word[position])
  /\ Len(Word) = 20 /\ position \in 0..20 /\ calls = 0
  /\ [i \in DOMAIN Word |-> Word[i].op] =
       <<"create", "create", "finish", "prepare", "insert", "emptyText", "insert", "reset",
        "prepare", "hide", "hide", "reset", "prepare", "update", "show", "show",
        "reset", "prepare", "remove", "reset">>
  /\ (ENABLED Advance) = (position < 20)
  /\ ~ENABLED (Advance /\ ~(position' = 1 + position /\ Offer(host, Word[position+1], host')))
  /\ (position \in 3..8 =>
       /\ host.nodes["outer"].value = "attr" /\ host.nodes["outer"].display = "grid"
       /\ host.nodes["inner"].value = "text")
  /\ (position = 8 =>
       /\ host.published.nodes["outer"].display = "grid"
       /\ host.published.nodes["inner"].value = "text")
  /\ Word[10].x = "inner" /\ Word[11].x = "outer"
  /\ Word[15].x = "inner" /\ Word[16].x = "outer"
  /\ (position = 14 => host.nodes["inner"].value = "changed")
  /\ (position = 20 => ~host.open /\ host.published.roots = <<>>)

\* @ref LLP 0073#b2 @invariant INV-HOST
RejectInvalid ==
  /\ (position = 1 => ~Allows(host,Element))
  /\ (position = 3 => ~Allows(host,Finish))
  /\ (position = 4 => ~Allows(host,TextWrite))
  /\ (position = 5 => ~Allows(host,PutText))
  /\ (position = 7 => ~Allows(host,Write("emptyText","outer","element","")))
  /\ (position = 19 =>
        /\ ~Allows(host,RemoveOuter) /\ ~Allows(host,PutOuter)
        /\ ~Allows(host,TextWrite) /\ ~Allows(host,ShowText)
        /\ ~Allows(host,Surface("surface","outer","a","b","",FALSE)))
  /\ (position = 20 =>
        /\ host.retired = {"outer","inner"}
        /\ ~Allows(host,Element) /\ ~Allows(host,Text)
        /\ ~Allows(host,Write("mount","outer","element",""))
        /\ Allows(host,Write("deleted","outer","element","")))

\* @ref LLP 0073#b3
ContentAndVisibility ==
  /\ (position = 5 => host.nodes["outer"].direct = "direct")
  /\ (position = 6 => host.nodes["outer"].direct = "")
  /\ (position = 12 =>
        /\ host.published.nodes["inner"].value = ""
        /\ host.published.nodes["outer"].display = "none")
  /\ (position = 17 =>
        /\ host.published.nodes["inner"].value = "changed"
        /\ host.published.nodes["outer"].display = "grid"
        /\ host.published.nodes["outer"].children = <<"inner">>)
====
