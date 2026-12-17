---- MODULE UpdateQueueReserveAnyCheck ----
EXTENDS UpdateQueueClassSelectionCheck

\* @ref LLP 0010#b9 @source DERIVED
CoversEveryReservation ==
  [][ReserveStep => Sel!ReserveAny]_vars
====
