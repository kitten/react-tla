---- MODULE FabricPropContract ----

(* Empty raw props, omission from non-empty raw props, and explicit null differ. *)
Own(value) == [owned |-> TRUE, value |-> value]

ReactSlot(slot, patch) ==
  IF slot.owned /\ patch.kind = "set" THEN Own(patch.value) ELSE slot

ReactValue(slot, mounted, patch) ==
  IF patch.kind = "empty" THEN mounted
  ELSE IF slot.owned THEN slot.value
  ELSE IF patch.kind = "set" THEN patch.value ELSE mounted

====
