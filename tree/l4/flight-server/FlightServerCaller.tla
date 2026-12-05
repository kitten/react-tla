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
  /\ cursor < Len(Word) => ENABLED Advance
  /\ cursor = Len(Word) =>
       /\ incoming.phase = "closed"
       /\ incoming.output = <<Flight!Event("value", 0, "ok"), Flight!Event("cancelled", 1, "")>>
====
