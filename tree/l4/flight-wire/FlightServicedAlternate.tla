----------------------- MODULE FlightServicedAlternate -----------------------
EXTENDS FlightServicedList

ASSUME Profile \in {"x-alt", "X-alt"}
VARIABLES early, attached, served
all == <<vars, early, attached, served>>

AltInit == /\ Init /\ early \in BOOLEAN /\ attached = 0 /\ served = <<>>
ObserversUnchanged == UNCHANGED <<early, attached, served>>

Grant == RootGrant /\ ObserversUnchanged
Call == Issue /\ ObserversUnchanged
AttachPrefix ==
  /\ phase = "root" /\ early /\ cut > 0 /\ Len(cells) = cut /\ attached = 0
  /\ attached' = cut
  /\ UNCHANGED <<vars, early, served>>

Drain ==
  /\ Dispatch /\ attached = (IF early THEN cut ELSE 0)
  /\ served' = SubSeq(cells, 1, attached)
  /\ UNCHANGED <<early, attached>>

End == EOFDelivery /\ ObserversUnchanged
Render == Submit /\ ObserversUnchanged
Sample == ReadAll /\ ObserversUnchanged
Stable == Commit /\ ObserversUnchanged

AttachRest ==
  /\ committed /\ attached < N
  /\ attached' = N
  /\ served' = served \o SubSeq(cells, attached + 1, N)
  /\ UNCHANGED <<vars, early>>

AltNext == Grant \/ Call \/ AttachPrefix \/ Drain \/ End \/ Render \/ Sample \/ Stable \/ AttachRest
AltSafety == AltInit /\ [][AltNext]_all
AltFair == AltSafety
  /\ WF_all(Grant) /\ WF_all(Call) /\ WF_all(AttachPrefix) /\ WF_all(Drain)
  /\ WF_all(End) /\ WF_all(Render) /\ WF_all(Sample) /\ WF_all(Stable)
  /\ WF_all(AttachRest)

\* @ref LLP 0275#b2 @invariant INV-ALTERNATECALLBACKS
CallbackService ==
  served = IF phase = "waiting" \/ phase = "root" THEN <<>>
           ELSE [i \in 1..attached |-> ExpectedCell(i)]

\* @ref LLP 0275#b3 @invariant INV-ALTERNATEPRIMARY
JointPrimary == SiteIdentity /\ CompleteSnapshot /\ PrimaryTree

\* @ref LLP 0275#b3
JointCompletion == <>(committed /\ attached = N /\ Len(served) = N)
=============================================================================
