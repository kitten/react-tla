---- MODULE FlightServerCaller ----
EXTENDS Sequences, Naturals
CONSTANTS SlotCount, ExplorerBudget, Payloads
VARIABLES incoming, unusedBudget, cursor
Flight == INSTANCE FlightServerContract WITH
  MaxSlots <- SlotCount, MaxEvents <- ExplorerBudget, Values <- Payloads,
  response <- incoming, events <- unusedBudget

Word == <<Flight!Event("reserve", 1, ""), Flight!Event("value", 0, "ok"),
          Flight!Signal("abort"), Flight!Event("emit", 0, "ok"),
          Flight!Event("emit", 1, ""), Flight!Signal("end")>>
Begin == incoming = Flight!Initial /\ unusedBudget = 0 /\ cursor = 0
Advance ==
  /\ cursor < Len(Word) /\ Flight!Offer(incoming, Word[cursor+1], incoming')
  /\ cursor' = cursor + 1 /\ UNCHANGED unusedBudget
CallerSpec == Begin /\ [][Advance]_<<incoming, unusedBudget, cursor>>

\* @ref LLP 0091#b4
CallerProgress ==
  /\ unusedBudget = 0 /\ cursor \in 0..6 /\ Len(Word) = 6
  /\ cursor = 0 => incoming = Flight!Initial
  /\ incoming.used = (IF cursor = 0 THEN {0} ELSE {0,1})
  /\ incoming.phase = (IF cursor < 3 THEN "open" ELSE IF cursor = 6 THEN "closed" ELSE "aborted")
  /\ incoming.outcome[0] = (IF cursor < 2 THEN "pending" ELSE "value")
  /\ incoming.outcome[1] = (IF cursor < 3 THEN "pending" ELSE "cancelled")
  /\ Len(incoming.output) = (IF cursor < 4 THEN 0 ELSE IF cursor = 4 THEN 1 ELSE 2)
  /\ IF cursor < 6
     THEN /\ ENABLED Advance
          /\ ~ENABLED (Advance /\ (cursor' # 1 + cursor \/ unusedBudget' # 0
               \/ ~Flight!DeliveryEffect(incoming, Word[cursor+1], incoming')))
     ELSE /\ ~ENABLED Advance
          /\ incoming.output = <<Flight!Event("value", 0, "ok"), Flight!Event("cancelled", 1, "")>>
====
