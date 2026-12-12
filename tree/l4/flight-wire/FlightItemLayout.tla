--------------------------- MODULE FlightItemLayout ---------------------------
\* LLP 0179: the entry layout of the item blocks of a surplus producer. Item
\* a of 1 .. N takes Width(a) entries, EStart(a) .. ELast(a); item 1 starts
\* at entry 3, after the start and root model rows. FlightPublicationBlocks,
\* FlightReturnDemand and FlightSurplusEntryRows instance it with the item
\* count and widths. R-109 records fixed importing checks. The historical
\* TLAPS result in FlightItemLayoutProof carries no broader Plan 9 credit.
EXTENDS Naturals

CONSTANTS
  N,       \* the number of items
  Width(_) \* the entries of item a

Body(g, a) == IF a <= 1 THEN 3 ELSE g[a - 1] + Width(a - 1)
EStartF[a \in 1 .. N + 1] == Body(EStartF, a)
EStart(a) == EStartF[a]
ELast(a) == EStart(a + 1) - 1
ItemOf(k) == CHOOSE a \in 1 .. N : EStart(a) <= k /\ k <= ELast(a)
=============================================================================
