---- MODULE RootSampleProvenance ----
EXTENDS RootLiveAllocation

\* One source slot, independently of any paired run. A placeholder
\* carries a witness on a live wait list until the corresponding return.
FieldSlot(k) == A!Order[k]
AuthoredKey(k) == in[FieldSlot(k)].c
RootWait(i,k) == \E j \in DOMAIN refs[i] :
                    refs[i][j].h = Root /\ refs[i][j].s = FieldSlot(k)
Owed(k) == \E i \in D!Ids : RootWait(i,k)
WaitSource(k) == \A i \in D!Ids :
                    RootWait(i,k) => i \in SymH /\ HasPair(i,AuthoredKey(k))
SlotValue(k,x) == x = D!SymV(AuthoredKey(k)) \/ (x = D!NullV /\ Owed(k))
FieldHistory(k) ==
  /\ WaitSource(k)
  /\ dpc \in RvPs /\ k < pi => SlotValue(k,pv[k])
  /\ dpc \notin RvPs /\ cs[Root] \in {"blocked","init"} => SlotValue(k,obj[FieldSlot(k)])

Sample == dpc = "idle" /\ Kcs[Root] = "init"

\* A substitutes NP <- 0. Separate domain arithmetic from beta reduction.
LEMMA FieldSlotShape ==
  ASSUME CP, NEW k \in 1 .. NF
  PROVE /\ FieldSlot(k) = RvSlot(k) /\ FieldSlot(k) \in A!Slots
<1>1. NF \in Nat BY DEF CP
<1>2. 1 .. (NF + 0) = 1 .. NF /\ k <= NF BY <1>1
<1>3. A!Order = [j \in 1 .. NF |-> IF j <= NF THEN <<"f", j>> ELSE <<"p", j - NF>>]
  BY <1>2 DEF A!Order
<1>4. DOMAIN A!Order = 1 .. NF BY <1>3
<1>5. A!Order[k] = <<"f", k>> BY <1>2, <1>3, <1>4
<1>. QED BY <1>5 DEF FieldSlot, RvSlot, A!Slots, A!FSlots

LEMMA NoOwed ==
  ASSUME RA, Listed = 0, NEW k
  PROVE ~Owed(k)
<1>1. ASSUME NEW i \in D!Ids
      PROVE PosR(refs[i]) = {}
  <2>1. RootCount(refs[i]) \in Nat /\ RootCount(refs[i]) <= Listed
    BY CRefs, OthersNat DEF Listed
  <2>2. IsFiniteSet(PosR(refs[i])) BY CNat DEF RA
  <2>. QED BY <2>1, <2>2, FS_EmptySet, FS_CardinalityType DEF RootCount
<1>. QED BY <1>1 DEF Owed, RootWait, PosR

\* RA and RvVI alone do not constrain the released object's field cells.
\* This bridge consumes FieldHistory, not just the release status.
THEOREM SampleValue ==
  ASSUME RA, NEW k \in 1 .. NF, FieldHistory(k), Sample
  PROVE DecS(FieldSlot(k)) = A!Dec("sym", AuthoredKey(k), A!NoA)
<1>1. dpc = "idle" /\ cs[Root] = "init" /\ Kobj = obj BY DEF Sample, Kcs, Kobj, KC
<1>2. Listed = 0 BY <1>1 DEF RA
<1>3. ~Owed(k) BY <1>2, NoOwed
<1>4. obj[FieldSlot(k)] = D!SymV(AuthoredKey(k))
  BY <1>1, <1>3 DEF FieldHistory, SlotValue, RvPs
<1>. QED BY <1>1, <1>4 DEF DecS, Kcs, KC, DecOf, D!SymV

LEMMA ParseShape ==
  ASSUME CP, HI, RowIdentity, dpc \in ParseS
  PROVE /\ DOMAIN prow = 1 .. NF /\ Len(prow) = NF
        /\ \A j \in 1 .. NF : prow[j][1] = FieldSlot(j)
<1>1. prow = EncRowH(Captured) BY DEF RowIdentity, Text
<1>2. DOMAIN prow = 1 .. NF BY <1>1 DEF EncRowH
<1>3. IsSq(prow) BY DEF HI, HC, RowGood
<1>4. DOMAIN prow = 1 .. Len(prow) /\ Len(prow) \in Nat BY <1>3, SqLen
<1>. QED BY <1>1, <1>2, <1>4 DEF CP, EncRowH, FieldSlot

LEMMA ParsePair ==
  ASSUME ParsedWritten, dpc \in ParseS, NEW j \in 1 .. NF
  PROVE HasPair(prow[j][2][2], AuthoredKey(j))
BY SourceWrittenPair DEF ParsedWritten, SourcePair, AuthoredKey, FieldSlot

LEMMA AppendWait ==
  ASSUME CP, RA, P2357, own = Root, pi \in 1 .. NF, prow[pi][1] = FieldSlot(pi),
         FieldId \in D!Ids, NEW i \in D!Ids, NEW k \in 1 .. NF
  PROVE RootWait(i,k)' <=> RootWait(i,k) \/ (i = FieldId /\ pi = k)
<1>1. refs' = [refs EXCEPT ![FieldId] = Append(@, [h |-> own, e |-> fe, s |-> prow[pi][1]])]
  BY DEF P2357, FieldId
<1>2. FieldSlot(pi) = RvSlot(pi) /\ FieldSlot(k) = RvSlot(k) BY FieldSlotShape
<1>3. CASE i # FieldId BY <1>1, <1>3 DEF RootWait, RA, FieldSlot
<1>4. CASE i = FieldId
  <2>1. DEFINE x == [h |-> own, e |-> fe, s |-> prow[pi][1]]
  <2>2. refs'[i] = Append(refs[i], x) /\ IsList(refs[i]) BY <1>1, <1>4 DEF RA
  <2>3. /\ DOMAIN refs'[i] = DOMAIN refs[i] \cup {Len(refs[i]) + 1}
        /\ refs'[i][Len(refs[i]) + 1] = x
        /\ \A j \in DOMAIN refs[i] : refs'[i][j] = refs[i][j]
    BY <2>2, AppendList, ListLen
  <2>4. (x.s = FieldSlot(k)) <=> pi = k BY <1>2 DEF RvSlot
  <2>. QED BY <1>4, <2>3, <2>4 DEF RootWait, FieldSlot
<1>. QED BY <1>3, <1>4

\* Initialization and allocation are independent premises of the read.
THEOREM SymbolWrite ==
  ASSUME CP, HI, RvVI, ClientStep, dpc = "P2821", InitGuard,
         RowIdentity, ParsedWritten, InstalledAllocation, Unique
  PROVE /\ pi \in 1 .. NF
        /\ prow[pi][1] = RvSlot(pi)
        /\ pv'[pi] = D!SymV(AuthoredKey(pi)) /\ pv'[pi] # D!NullV
<1>1. dpc \in ParseS /\ pi \in DOMAIN prow BY DEF HI, HC, ParseS
<1>2. pi \in 1 .. NF /\ prow[pi][1] = FieldSlot(pi) BY <1>1, ParseShape
<1>3. FieldId \in SymH /\ cs[FieldId] = "init"
  BY DEF InitGuard, RvVI, RvRow, RvField, FieldId
<1>4. <<FieldId, D!KeyOf(FieldId)>> \in Allocation
  BY <1>3 DEF InstalledAllocation, AllocatedKey
<1>5. HasPair(FieldId, AuthoredKey(pi)) BY <1>1, <1>2, ParsePair DEF FieldId
<1>6. D!KeyOf(FieldId) = AuthoredKey(pi) BY <1>4, <1>5 DEF Unique, HasPair
<1>7. pv'[pi] = D!SymV(D!KeyOf(FieldId)) BY <1>2, KeptFieldWrite
<1>8. prow[pi][1] = RvSlot(pi) BY <1>2, FieldSlotShape
<1>9. pv'[pi] = D!SymV(AuthoredKey(pi)) BY <1>6, <1>7
<1>10. (pv'[pi]).k = "sym" /\ D!NullV.k = "null"
  BY <1>9 DEF D!SymV, D!NullV, D!A!NullV
<1>. QED BY <1>2, <1>8, <1>9, <1>10

\* The pending action seeds the active slot and preserves the provenance
\* of older wait entries for the observed slot.
THEOREM PendingWrite ==
  ASSUME CP, HI, RA, RvVI, ClientStep, dpc = "P2357",
         RowIdentity, ParsedWritten, NEW k \in 1 .. NF, WaitSource(k)
  PROVE /\ pi \in 1 .. NF /\ prow[pi][1] = RvSlot(pi)
        /\ pv'[pi] = D!NullV /\ (pi = k => Owed(k)')
        /\ \A i \in D!Ids : RootWait(i,k)' <=> RootWait(i,k) \/ (i = FieldId /\ pi = k)
        /\ WaitSource(k)'
<1>1. dpc \in ParseS /\ pi \in DOMAIN prow /\ own = Root BY DEF HI, HC, ParseS
<1>2. pi \in 1 .. NF /\ prow[pi][1] = FieldSlot(pi) BY <1>1, ParseShape
<1>3. FieldId \in SymH /\ FieldId \in D!Ids
  BY DEF RvVI, RvRow, RvField, FieldId, SymH
<1>4. P2357 BY RvBy
<1>5. \A i \in D!Ids : \A j \in 1 .. NF :
        RootWait(i,j)' <=> RootWait(i,j) \/ (i = FieldId /\ pi = j)
  BY <1>1, <1>2, <1>3, <1>4, AppendWait
<1>6. pv'[pi] = D!NullV
  <2>1. pi \in DOMAIN pv BY <1>2 DEF RvVI, RvDom
  <2>2. pv' = [pv EXCEPT ![pi] = D!NullV] BY RvP2357
  <2>. QED BY <2>1, <2>2
<1>7. UNCHANGED <<in, ws, pc, sid, v>> BY DEF ClientStep, callerV
<1>8. WaitSource(k)'
  <2>. SUFFICES ASSUME NEW i \in D!Ids, RootWait(i,k)'
       PROVE i \in SymH /\ HasPair(i, AuthoredKey(k))' BY DEF WaitSource
  <2>1. HasPair(FieldId, AuthoredKey(pi)) BY <1>1, <1>2, ParsePair DEF FieldId
  <2>2. i \in SymH /\ HasPair(i, AuthoredKey(k)) BY <1>3, <1>5, <2>1 DEF WaitSource
  <2>. QED BY <1>7, <2>2 DEF AuthoredKey, HasPair, Allocation, Written, WrittenOf, Reserved
<1>9. pi = k => Owed(k)' BY <1>3, <1>5 DEF Owed
<1>. QED BY <1>2, <1>3, <1>5, <1>6, <1>8, <1>9, FieldSlotShape

LEMMA WakeSlot ==
  ASSUME CP, RA, RvVI, ClientStep, dpc = "wake", rpc = "done",
         InstalledAllocation, Unique, NEW k \in 1 .. NF, FieldHistory(k)
  PROVE /\ obj'[FieldSlot(k)] =
             IF RootWait(drid,k) THEN D!SymV(AuthoredKey(k)) ELSE obj[FieldSlot(k)]
        /\ \A i \in D!Ids : RootWait(i,k)' <=> i # drid /\ RootWait(i,k)
<1>1. WakeRet BY RvBy
<1>2. drid \in D!Ids /\ wl = refs[drid] BY DEF RA, WakeInv
<1>3. RvListed(FieldSlot(k)) = RootWait(drid,k) BY <1>2 DEF RvListed, RootWait
<1>4. RootWait(drid,k) => RvC = AuthoredKey(k)
  <2>. SUFFICES ASSUME RootWait(drid,k) PROVE RvC = AuthoredKey(k) OBVIOUS
  <2>1. drid \in SymH /\ HasPair(drid,AuthoredKey(k))
    BY <1>2 DEF FieldHistory, WaitSource
  <2>2. AllocatedKey(drid) BY <2>1 DEF InstalledAllocation
  <2>3. <<drid, RvC>> \in Allocation BY <2>2 DEF AllocatedKey, ImportKeyInv, RvC
  <2>. QED BY <2>1, <2>3 DEF HasPair, Unique
<1>5. obj'[FieldSlot(k)] =
         IF RootWait(drid,k) THEN D!SymV(AuthoredKey(k)) ELSE obj[FieldSlot(k)]
  BY <1>3, <1>4, RvRet, FieldSlotShape
<1>6. ASSUME NEW i \in D!Ids
      PROVE RootWait(i,k)' <=> i # drid /\ RootWait(i,k)
  <2>1. refs' = [refs EXCEPT ![drid] = <<>>] BY <1>1 DEF WakeRet
  <2>2. CASE i = drid BY <2>1, <2>2 DEF RA, RootWait
  <2>3. CASE i # drid BY <2>1, <2>3 DEF RA, RootWait, FieldSlot
  <2>. QED BY <2>2, <2>3
<1>. QED BY <1>5, <1>6
====
