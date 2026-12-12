---- MODULE FlightObjectStreamEmptyUint8 ----
EXTENDS Integers, Sequences

VARIABLES finalItem, live, phase, cursor, registrations, ready,
          effects, eof, issued, reads

vars == <<finalItem, live, phase, cursor, registrations, ready,
          effects, eof, issued, reads>>
Fault == "off"
Witnesses == {}

Items == IF finalItem THEN <<"head", "empty Uint8Array">>
         ELSE <<"head", "empty Uint8Array", "successor">>
ExpectedEffects == Append(Items, "C")
ExpectedReads == Append(Items, "done")
Prefix(xs, ys) == xs = SubSeq(ys, 1, Len(xs))

Init ==
  /\ finalItem \in BOOLEAN
  /\ live \in BOOLEAN
  /\ phase = "before comma"
  /\ cursor = 0
  /\ registrations = <<"head">>
  /\ ready = FALSE
  /\ effects = <<>>
  /\ eof = FALSE
  /\ issued = IF live THEN 1 ELSE 0
  /\ reads = <<>>

Comma ==
  /\ phase = "before comma"
  /\ phase' = "at comma"
  /\ registrations' = IF Fault = "dispatch at comma"
                      THEN Append(registrations, "empty Uint8Array")
                      ELSE registrations
  /\ UNCHANGED <<cursor, ready, effects, eof, issued, reads>>

DispatchEmpty ==
  /\ phase = "at comma"
  /\ phase' = "successor available"
  /\ cursor' = IF Fault = "consume trigger" THEN 1 ELSE cursor
  /\ registrations' = IF Fault = "duplicate registration"
                      THEN registrations \o <<"empty Uint8Array", "empty Uint8Array">>
                      ELSE Append(registrations, "empty Uint8Array")
  /\ UNCHANGED <<ready, effects, eof, issued, reads>>

ParseSuccessor ==
  /\ phase = "successor available"
  /\ cursor = 0
  /\ cursor' = 1
  /\ phase' = IF finalItem THEN "C received" ELSE "item received"
  /\ registrations' = Append(registrations, IF finalItem THEN "C" ELSE "successor")
  /\ UNCHANGED <<ready, effects, eof, issued, reads>>

ReceiveClose ==
  /\ phase = "item received"
  /\ phase' = "C received"
  /\ registrations' = Append(registrations, "C")
  /\ UNCHANGED <<cursor, ready, effects, eof, issued, reads>>

Wake ==
  /\ ~ready
  /\ ready' = TRUE
  /\ UNCHANGED <<phase, cursor, registrations, effects, eof, issued, reads>>

Apply ==
  /\ ready \/ (Fault = "overtake head" /\ Len(registrations) >= 2)
  /\ Len(effects) < Len(registrations)
  /\ LET ordinal == IF ~ready THEN 2 ELSE Len(effects) + 1
     IN effects' = Append(effects, registrations[ordinal])
  /\ UNCHANGED <<phase, cursor, registrations, ready, eof, issued, reads>>

End ==
  /\ phase = "C received" /\ ready /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<phase, cursor, registrations, ready, effects, issued, reads>>

Issue ==
  /\ live \/ eof
  /\ issued = Len(reads) /\ issued < Len(ExpectedReads)
  /\ issued' = issued + 1
  /\ UNCHANGED <<phase, cursor, registrations, ready, effects, eof, reads>>

Read ==
  /\ Len(reads) < issued
  /\ LET ordinal == Len(reads) + 1 IN
     /\ ordinal <= Len(effects) \/ (Fault = "done before drain" /\ phase = "C received")
     /\ reads' = Append(reads,
          IF ordinal > Len(effects) THEN "done"
          ELSE IF effects[ordinal] = "C" THEN "done" ELSE effects[ordinal])
  /\ UNCHANGED <<phase, cursor, registrations, ready, effects, eof, issued>>

Next ==
  /\ Comma \/ DispatchEmpty \/ ParseSuccessor \/ ReceiveClose \/ Wake \/ Apply \/ End \/ Issue \/ Read
  /\ UNCHANGED <<finalItem, live>>

Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0292#b1
RegistrationAndCursor ==
  /\ cursor = IF phase \in {"item received", "C received"} THEN 1 ELSE 0
  /\ CASE phase \in {"before comma", "at comma"} -> registrations = <<"head">>
       [] phase = "successor available" -> registrations = <<"head", "empty Uint8Array">>
       [] phase = "item received" -> registrations = Items
       [] phase = "C received" -> registrations = ExpectedEffects

\* @ref LLP 0292#b2
FifoDrain ==
  /\ Prefix(effects, registrations)
  /\ ~ready => effects = <<>>
  /\ Prefix(reads, ExpectedReads)
  /\ Len(reads) <= Len(effects)
  /\ ~live /\ ~eof => issued = 0
  /\ eof => phase = "C received"

Complete == eof /\ reads = ExpectedReads

\* @ref LLP 0292#b2
Drains == <>Complete

\* @ref LLP 0292#b3
ExcludeWitness ==
  ~ (Complete /\ <<finalItem, live>> \in Witnesses)
====
