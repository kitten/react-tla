---- MODULE FlightSplitJoint ----
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLES written, replay, policy, main, debug, decoded, closed,
          hostAt, reserved, grants, logs, settled
vars == <<written, replay, policy, main, debug, decoded, closed,
          hostAt, reserved, grants, logs, settled>>

Main == <<"root", "ordinary", "item head", "item", "return row", "C", "main EOF">>
Debug == <<"comma", "alias", "W", "host stack", "debug EOF">>
App == {"host", "ordinary", "item", "terminal", "surplus", "total"}
NoValue == <<>>

Init ==
  /\ written \in BOOLEAN /\ replay \in BOOLEAN
  /\ policy \in {"early", "late main first", "late debug first"}
  /\ main = 0 /\ debug = 0 /\ decoded = {}
  /\ closed = FALSE /\ hostAt = 0 /\ reserved = FALSE
  /\ grants = [g \in App |-> NoValue]
  /\ logs = <<>> /\ settled = TRUE

(* The native recognizer supplies the fixed references and row ownership
   inside each milestone. Retain their effects across reader turns. *)
Decode(row) ==
  decoded \cup {row}
  \cup (IF row = "root" /\ written /\ Fault # "drop bit" THEN {"bit"} ELSE {})
  \cup (IF row = "alias" \/ (Fault = "cross suffix" /\ row = "root" /\ "comma" \in decoded)
        THEN {"empty view"} ELSE {})
  \cup (IF row = "main EOF" \/
           (Fault = "total at debug EOF" /\ row = "debug EOF")
        THEN {"total ready"} ELSE {})

Deliver(m, d, row) ==
  /\ main' = m /\ debug' = d /\ decoded' = Decode(row)
  /\ closed' =
       IF Fault = "close on first EOF" THEN "main EOF" \in decoded' \/ "debug EOF" \in decoded'
       ELSE {"main EOF", "debug EOF"} \subseteq decoded'
  /\ logs' =
       IF row = "W" /\ (replay \/ Fault = "ignore replay setting") /\
            (Fault # "main gates replay" \/ "root" \in decoded)
       THEN Append(logs, IF "empty view" \in decoded THEN <<"marker", "Uint8Array", 0>>
                         ELSE <<"marker">>)
       ELSE logs
  /\ settled' = FALSE
  /\ UNCHANGED <<written, replay, policy, hostAt, reserved, grants>>

Input ==
  /\ settled
  /\ \/ /\ main < Len(Main)
        /\ policy # "late debug first" \/ debug = Len(Debug)
        /\ Deliver(main + 1, debug, Main[main + 1])
     \/ /\ debug < Len(Debug)
        /\ policy # "late main first" \/ main = Len(Main)
        /\ Deliver(main, debug + 1, Debug[debug + 1])

Granted == {g \in App : grants[g] # NoValue}
DemandsHost == policy = "early" \/ closed
CanGrant(g) ==
  CASE g = "host" ->
         /\ DemandsHost /\ "root" \in decoded
         /\ "host stack" \in decoded \/ Fault = "omit host stack"
         /\ Fault # "replay gates host" \/ Len(logs) > 0
    [] OTHER ->
         /\ "host" \in Granted
         /\ CASE g = "ordinary" -> "ordinary" \in decoded /\
                                      (Fault # "ordinary waits for C" \/ "C" \in decoded)
              [] g = "item" -> "item" \in decoded \/
                              (Fault = "partial item" /\ "item head" \in decoded)
              [] g = "terminal" -> "C" \in decoded \/
                                  (Fault = "return row completes" /\ "return row" \in decoded)
              [] g = "surplus" -> "C" \in decoded
              [] g = "total" -> "total ready" \in decoded /\
                               (Fault # "total waits for close" \/ closed)

Value(g) ==
  CASE g = "host" -> <<"span", "unkeyed", "hello">>
    [] g = "ordinary" -> <<[value |-> "ordinary"]>>
    [] g = "item" -> <<[done |-> FALSE, value |-> "item"]>>
    [] g = "terminal" -> <<[done |-> TRUE, value |-> "return"]>>
    [] g = "surplus" -> IF reserved /\ Fault # "erase reserved shape"
                        THEN <<[done |-> TRUE]>>
                        ELSE <<[done |-> TRUE, value |-> "undefined"]>>
    [] g = "total" -> <<"bit" \in decoded>>

Owed == {g \in App \ Granted : CanGrant(g)}

Grant(g) ==
  /\ ~settled /\ g \in Owed
  /\ ~(Fault = "strand ordinary" /\ g = "ordinary")
  /\ grants' = [grants EXCEPT ![g] = Value(g)]
  /\ hostAt' = IF g = "host" THEN main ELSE hostAt
  /\ reserved' = IF g = "host" THEN "C" \notin decoded ELSE reserved
  /\ UNCHANGED <<written, replay, policy, main, debug, decoded, closed, logs, settled>>

Settle ==
  /\ ~settled /\ Owed = {}
  /\ settled' = TRUE
  /\ UNCHANGED <<written, replay, policy, main, debug, decoded, closed, hostAt, reserved, grants, logs>>

Next == Input \/ (\E g \in App : Grant(g)) \/ Settle
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* Independent oracle at the native adapter's numbered probe cuts.
HostCut == main >= 1 /\ debug >= 4 /\ (policy = "early" \/ (main = 7 /\ debug = 5))
Expected ==
  IF HostCut THEN
    {"host"}
    \cup (IF main >= 2 THEN {"ordinary"} ELSE {})
    \cup (IF main >= 4 THEN {"item"} ELSE {})
    \cup (IF main >= 6 THEN {"terminal", "surplus"} ELSE {})
    \cup (IF main = 7 THEN {"total"} ELSE {})
  ELSE {}

\* @ref LLP 0244#b2 @invariant INV-SPLITJOINT-GRANT
GrantCut ==
  /\ Granted \subseteq Expected
  /\ settled => Granted = Expected

\* @ref LLP 0244#b2 @invariant INV-SPLITJOINT-VALUE
GrantValue ==
  /\ "host" \in Granted => grants["host"] = <<"span", "unkeyed", "hello">>
  /\ "ordinary" \in Granted => grants["ordinary"] = <<[value |-> "ordinary"]>>
  /\ "item" \in Granted => grants["item"] = <<[done |-> FALSE, value |-> "item"]>>
  /\ "terminal" \in Granted => grants["terminal"] = <<[done |-> TRUE, value |-> "return"]>>
  /\ "surplus" \in Granted =>
       grants["surplus"] = IF hostAt < 6 THEN <<[done |-> TRUE]>>
                          ELSE <<[done |-> TRUE, value |-> "undefined"]>>
  /\ "total" \in Granted => grants["total"] = <<written>>

\* @ref LLP 0244#b2 @invariant INV-SPLITJOINT-REPLAY
ReplayCut ==
  /\ ("empty view" \in decoded) = (debug >= 2)
  /\ logs = IF replay /\ debug >= 3 THEN <<<<"marker", "Uint8Array", 0>>>> ELSE <<>>

\* @ref LLP 0244#b2 @invariant INV-SPLITJOINT-END
EndCut ==
  /\ closed = (main = 7 /\ debug = 5)
  /\ ("total ready" \in decoded) = (main = 7)

\* @ref LLP 0244#b3 @invariant INV-SPLITJOINT-SERVICE
JointService ==
  /\ (~settled ~> settled)
  /\ <>(main = 7 /\ debug = 5 /\ closed /\ settled /\ Granted = App)
====
