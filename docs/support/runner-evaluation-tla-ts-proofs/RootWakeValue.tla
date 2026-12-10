---- MODULE RootWakeValue ----
EXTENDS RootAsyncValue, WakeKeys

\* Use RootAsyncValue's vr with the shared state variables and deletion map.
CONSTANT KK
V == INSTANCE RootReleaseValue

THEOREM KeptWakeAL ==
  ASSUME PInv, Joint, bdpc = "wake"
  PROVE V!AL
<1>1. sdpc = "wake" /\ bdrid \in KI /\ sdrid = sg[bdrid]
  BY DEF Joint, JOK, FP
<1>2. AL BY <1>1, WakeSlotAlignment
<1>. QED BY <1>2 DEF AL, AtSlot, Root, V!AL, V!F,
       V!B!RvListed, V!Sm!RvListed, V!B!Root, V!Sm!Root, V!B!D!Root, V!Sm!D!Root

THEOREM RemovedWakeNoKept ==
  ASSUME PInv, BAlone, bdpc = "wake", brpc = "done"
  PROVE V!NoKept
<1>1. bdrid \notin KI BY DEF BAlone, BOK, FP, B!RSt
<1>2. bdrid \in Ids /\ bwl = brefs[bdrid] /\ B!IsList(bwl)
  BY Facts DEF PInv, B!RA, B!WakeInv
<1>3. Cardinality(KPos(bwl)) = 0 BY <1>1, <1>2 DEF PInv, RemZ, KC
<1>4. IsFiniteSet(KPos(bwl)) BY <1>2, KCBound
<1>5. KPos(bwl) = {} BY <1>3, <1>4, FS_EmptySet
<1>. QED BY <1>5 DEF KPos, V!NoKept, V!Root, Root

\* WireMatch preserves key text, not chunk IDs. A value renaming that
\* implements that wire relation fixes the kept keys, independent of sg.
THEOREM KeptWakeVR ==
  ASSUME MatchedWakeKeys(KK, bprow, sprow, bchead, schead),
         \A c \in KK : vr[c] = c
  PROVE V!VR
BY DEF MatchedWakeKeys, V!VR, V!B!RvC, V!Sm!RvC

====
