----------------------------- MODULE FlightJointRoot -----------------------------
EXTENDS Naturals, Sequences

VARIABLES program, word, piped, offered, received, closed, eof, slots, seen
vars == <<program, word, piped, offered, received, closed, eof, slots, seen>>
Fault == "off"
Witness == "off"

Boot == <<"symbol", "set", "map", "start", "root">>
Rows == {"symbol", "set", "map", "start", "root", "result", "item", "return", "close"}
Grants == {"root", "p", "again", "next1", "next2", "next3"}
Prefix(n) == {word[i] : i \in 1..n}
Id == [r \in Rows |-> CASE r = "root" -> 0
  [] r = "symbol" -> 1 [] r = "set" -> 2 [] r = "map" -> 3
  [] r = "result" -> 4 [] r = "return" -> 6 [] OTHER -> 5]
Orders == {<<"result", "item", "return", "close">>,
           <<"item", "result", "return", "close">>,
           <<"item", "return", "close", "result">>}
Needs(r) ==
  CASE r = "map" -> {"set"}
    [] r = "root" -> {"symbol", "set", "map", "start"}
    [] r = "result" -> {"root", "symbol", "set"}
    [] r = "item" -> {"start"}
    [] r = "close" -> {"item", "return"}
    [] OTHER -> {}
Inputs(r) == IF r = "root" /\ Fault = "omit symbol" THEN Needs(r) \ {"symbol"} ELSE Needs(r)
RootFields == <<"symbol", "date", "set", "map", "dag", "p", "again", "sequence">>
ResultFields == <<"symbol", "date", "set", "map", "node">>
Date(home) == <<"Date", home, "2001-02-03T04:05:06.000Z">>

Revive(r) ==
  CASE r = "symbol" -> <<"registry", "sym.joint">>
    [] r = "set" ->
      LET x == <<Id["set"], 0, <<7>>>>
          y == <<Id["set"], 1, <<7>>>>
      IN <<x, IF Fault = "merge keys" THEN x ELSE y>>
    [] r = "map" -> <<<<slots["set"][2], "right">>, <<slots["set"][1], "left">>>>
    [] r = "start" -> <<"single-shot", Id["start"]>>
    [] r = "root" ->
      LET x == slots["set"][1]
          p == <<"promise", Id["result"]>>
      IN <<RootFields, slots["symbol"], Date(0),
          <<"Set", IF Fault = "outline home" THEN Id["set"] ELSE 0, "set", slots["set"]>>,
          <<"Map", 0, "map", slots["map"]>>, <<x, x>>, p, p, slots["start"]>>
    [] r = "result" ->
      LET root == slots["root"]
      IN <<ResultFields, slots["symbol"], Date(IF Fault = "merge dates" THEN 0 ELSE 4),
          root[4], root[5], slots["set"][1]>>
    [] r = "item" -> <<"value", "$🍐">>
    [] r = "return" -> <<"done">>
    [] r = "close" -> IF Fault = "wrong terminal" THEN <<"wrong">> ELSE slots["return"]

(* Independent authored role oracle. The constructors have identities at
   their root fields. Identity names are projections, not private recipe IDs. *)
Author(g) ==
  LET x == <<2, 0, <<7>>>>
      y == <<2, 1, <<7>>>>
      sy == <<"registry", "sym.joint">>
      set == <<"Set", 0, "set", <<x, y>>>>
      map == <<"Map", 0, "map", <<<<y, "right">>, <<x, "left">>>>>>
      p == <<"promise", 4>>
  IN CASE g = "root" ->
       << <<"symbol", "date", "set", "map", "dag", "p", "again", "sequence">>,
          sy, <<"Date", 0, "2001-02-03T04:05:06.000Z">>, set, map, <<x, x>>,
          p, p, <<"single-shot", 5>> >>
     [] g \in {"p", "again"} ->
       <<4, << <<"symbol", "date", "set", "map", "node">>,
          sy, <<"Date", 4, "2001-02-03T04:05:06.000Z">>, set, map, x >> >>
     [] g = "next1" -> <<FALSE, <<"value", "$🍐">> >>
     [] g = "next2" -> <<TRUE, "done">>
     [] g = "next3" -> <<TRUE, "undefined">>

Ready == {r \in Rows : slots[r] # <<>>}
Owner(g) ==
  CASE g = "root" -> "root"
    [] g \in {"p", "again"} -> "result"
    [] g = "next1" -> "item"
    [] OTHER -> "close"
Observed(g) ==
  CASE g = "root" -> slots["root"]
    [] g \in {"p", "again"} -> <<Id["result"], slots["result"]>>
    [] g = "next1" -> <<FALSE, slots["item"]>>
    [] g = "next2" -> <<TRUE, slots["close"][1]>>
    [] g = "next3" -> <<TRUE, "undefined">>

Demanded ==
  (IF program # "all late" \/ eof THEN {"root"} ELSE {})
  \cup (IF "root" \in seen /\ (program = "result early" \/ eof) THEN {"p", "again"} ELSE {})
  \cup (IF "root" \in seen /\ (program = "calls early" \/ eof) THEN {"next1", "next2", "next3"} ELSE {})

Init ==
  /\ program \in {"calls early", "result early", "all late"}
  /\ word = <<>>
  /\ piped = FALSE
  /\ offered = 0
  /\ received = 0
  /\ closed = FALSE
  /\ eof = FALSE
  /\ slots = [r \in Rows |-> <<>>]
  /\ seen = {}

Publish ==
  /\ \/ word = <<>> /\ word' = Boot
     \/ /\ word # <<>>
        /\ \E batch \in {<<"result">>, <<"item">>, <<"return", "close">>} :
             /\ Prefix(Len(word)) \intersect {batch[i] : i \in 1..Len(batch)} = {}
             /\ batch[1] # "return" \/ "item" \in Prefix(Len(word))
             /\ word' = word \o batch
  /\ UNCHANGED <<program, piped, offered, received, closed, eof, slots, seen>>

Pipe == /\ ~piped /\ piped' = TRUE
        /\ UNCHANGED <<program, word, offered, received, closed, eof, slots, seen>>
Offer ==
  /\ piped /\ offered' \in (offered + 1)..Len(word)
  /\ UNCHANGED <<program, word, piped, received, closed, eof, slots, seen>>
Receive ==
  /\ received' \in (received + 1)..offered
  /\ UNCHANGED <<program, word, piped, offered, closed, eof, slots, seen>>
Close ==
  /\ ~closed /\ (offered = 9 \/ (Fault = "early close" /\ offered = 5))
  /\ closed' = TRUE
  /\ UNCHANGED <<program, word, piped, offered, received, eof, slots, seen>>
End ==
  /\ closed /\ ~eof /\ received = offered /\ eof' = TRUE
  /\ UNCHANGED <<program, word, piped, offered, received, closed, slots, seen>>
Initialize(r) ==
  /\ r \in Prefix(received) \ Ready /\ Inputs(r) \subseteq Ready
  /\ slots' = [slots EXCEPT ![r] = Revive(r)]
  /\ UNCHANGED <<program, word, piped, offered, received, closed, eof, seen>>
Grant(g) ==
  /\ g \in Demanded \ seen
  /\ Owner(g) \in Ready \/ (Fault = "early surplus" /\ g = "next3")
  /\ seen' = seen \cup {g}
  /\ UNCHANGED <<program, word, piped, offered, received, closed, eof, slots>>
Next == Publish \/ Pipe \/ Offer \/ Receive \/ Close \/ End \/
        (\E r \in Rows : Initialize(r)) \/ (\E g \in Grants : Grant(g))
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0238#b1 @invariant INV-JOINTROOT-FIFO
FIFO ==
  /\ \E tail \in Orders : word = SubSeq(Boot \o tail, 1, Len(word))
  /\ received <= offered /\ offered <= Len(word) /\ (~piped => offered = 0)
  /\ (closed => offered = 9)
  /\ (eof => closed /\ received = 9)
  /\ Ready \subseteq Prefix(received)
  /\ \A i \in 1..Len(word) : Needs(word[i]) \subseteq Prefix(i - 1)
  /\ \A r \in Ready : Needs(r) \subseteq Ready
  /\ seen \subseteq Demanded
  /\ \A g \in seen : Owner(g) \in Ready

\* @ref LLP 0238#b2 @invariant INV-JOINTROOT-OBSERVATION
Observation == \A g \in seen : Observed(g) = Author(g)

\* @ref LLP 0238#b3 @invariant INV-JOINTROOT-DRAIN
Finishes == <>(eof /\ seen = Grants)

\* @ref LLP 0238#b3 @invariant INV-JOINTROOT-WITNESS
ExcludeWitness ==
  /\ ~(Witness = "calls first" /\ "next3" \in seen /\ "result" \notin Prefix(received))
  /\ ~(Witness = "result first" /\ {"p", "again"} \subseteq seen /\ "item" \notin Prefix(received))
  /\ ~(Witness = "late pipe" /\ Len(word) = 9 /\ ~piped)
  /\ ~(Witness = "late demand" /\ eof /\ seen = {})
  /\ ~(Witness = "interposed result" /\ word = Boot \o <<"item", "result", "return", "close">> /\ seen = Grants)
=============================================================================
