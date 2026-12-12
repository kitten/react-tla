---- MODULE FabricPropContract ----

(* Missing patch and explicit null are separate observations. *)
Own(value) == [owned |-> TRUE, value |-> value]

ReactSlot(slot, patch) ==
  IF slot.owned /\ patch.present THEN Own(patch.value) ELSE slot

ReactValue(slot, mounted, patch) ==
  IF ~patch.present THEN mounted
  ELSE IF slot.owned THEN slot.value ELSE patch.value

====
