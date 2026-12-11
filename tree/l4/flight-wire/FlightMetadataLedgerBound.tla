------------------- MODULE FlightMetadataLedgerBound -------------------
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Fault
VARIABLES split, empty, bit, replay, pos, installed, ends, demand, seen, close
vars == <<split, empty, bit, replay, pos, installed, ends, demand, seen, close>>

Ledger == <<"K", "Y", "Qroot", "Qhost", "Fhost", "Qcapture", "Fcapture">>
Entry == IF bit THEN <<"Qresult", "Z">> ELSE <<>>
Diagnostic == <<"owner", "consoleStack", "view">>
              \o (IF empty THEN <<"nextByte">> ELSE <<>>)
              \o <<"alias", "W", "hostStack">>
Root == <<"Dhost", "host", "root">>
Result == <<"Dresult", "result">>
FinalMain == IF Fault = "late-entry" THEN <<"valueOwner">> \o Result \o Entry
             ELSE Entry \o <<"valueOwner">> \o Result
Words == IF split
         THEN <<Ledger \o Root \o Entry \o Result, <<"N">> \o Diagnostic \o <<"valueOwner">>>>
         ELSE <<<<"N">> \o Ledger \o Diagnostic \o Root \o FinalMain>>
Channels == 1..Len(Words)
App == {"root", "result", "total"}
Expected == App \cup (IF replay THEN {"log"} ELSE {})

Init ==
  /\ split \in BOOLEAN /\ empty \in BOOLEAN /\ bit \in BOOLEAN /\ replay \in BOOLEAN
  /\ pos = [c \in Channels |-> 0]
  /\ installed = {} /\ ends = {} /\ demand = FALSE /\ seen = <<>> /\ close = FALSE

Prefix(c) == SubSeq(Words[c], 1, pos[c])
Rows(seq) == {seq[i] : i \in 1..Len(seq)}
DispatchedAt(p) ==
  LET rows == UNION {Rows(SubSeq(Words[c], 1, p[c])) : c \in Channels}
  IN IF empty /\ "nextByte" \notin rows THEN rows \ {"view"}
     ELSE rows \ {"nextByte"}

Receive(c) ==
  /\ pos[c] < Len(Words[c])
  /\ pos' = [pos EXCEPT ![c] = @ + 1]
  /\ installed' = DispatchedAt([pos EXCEPT ![c] = @ + 1])
  /\ UNCHANGED <<split, empty, bit, replay, ends, demand, seen, close>>

End(c) ==
  /\ pos[c] = Len(Words[c]) /\ c \notin ends
  /\ ends' = ends \cup {c}
  /\ UNCHANGED <<split, empty, bit, replay, pos, installed, demand, seen, close>>

Close ==
  /\ ~close /\ (ends = Channels \/ (Fault = "first-end" /\ ends # {}))
  /\ close' = TRUE
  /\ UNCHANGED <<split, empty, bit, replay, pos, installed, ends, demand, seen>>

Demand ==
  /\ ~demand /\ demand' = TRUE
  /\ UNCHANGED <<split, empty, bit, replay, pos, installed, ends, seen, close>>

HostReady == {"root", "host", "owner", "hostStack", "Dhost", "Y"} \subseteq installed
ResultReady == {"result", "Dresult", "valueOwner"} \subseteq installed
LogReady == {"W", "consoleStack", "owner", "alias", "view"} \subseteq installed
Has(role) == \E i \in 1..Len(seen) : seen[i][1] = role
AppReady == demand /\ HostReady
TotalValue == "Z" \in installed

Serve(role, value) ==
  /\ ~Has(role)
  /\ seen' = Append(seen, <<role, value>>)
  /\ UNCHANGED <<split, empty, bit, replay, pos, installed, ends, demand, close>>

Next ==
  \/ \E c \in Channels : Receive(c) \/ End(c)
  \/ Close \/ Demand
  \/ AppReady /\ Serve("root", IF Fault = "split-alias" THEN <<7, 4, 9>> ELSE <<7, 7, 9>>)
  \/ Has("root") /\ ResultReady /\ Serve("result", "done")
  \/ Has("root") /\ (1 \in ends \/ Fault = "early-total") /\ Serve("total", TotalValue)
  \/ replay /\ LogReady /\ Fault # "skip-log"
     /\ Serve("log", IF empty THEN <<>> ELSE <<65, 66>>)

Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0251#b2
Inventory ==
  /\ installed = DispatchedAt(pos)
  /\ close => ends = Channels
  /\ "Z" \in installed => {"K", "Y", "Qroot", "Qcapture", "Fcapture", "Qresult"} \subseteq installed
  /\ "result" \in installed /\ bit => "Z" \in installed
  /\ "W" \in installed => LogReady

\* @ref LLP 0251#b2
Publication ==
  \A i \in 1..Len(seen) :
    LET role == seen[i][1] IN
    CASE role = "root" -> AppReady /\ seen[i][2] = <<7, 7, 9>>
      [] role = "result" -> Has("root") /\ ResultReady /\ seen[i][2] = "done"
      [] role = "total" -> Has("root") /\ 1 \in ends /\ seen[i][2] = bit
      [] role = "log" -> replay /\ LogReady /\ seen[i][2] = (IF empty THEN <<>> ELSE <<65, 66>>)

\* @ref LLP 0251#b3
Completes == <>(close /\ \A role \in Expected : Has(role))
========================================================================
