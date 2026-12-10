---- MODULE RootParsedHistory ----
EXTENDS RootSampleProvenance

\* The active parse owns pv, not obj. The commit frame records the
\* copy into obj separately from the parsed value and wait provenance.
ParsedCell(k) == SlotValue(k,pv[k])
ParsedHistory(k) ==
  /\ dpc \in RvPs
  /\ WaitSource(k)
  /\ k < pi => ParsedCell(k)

ParseEntryEdge == ClientStep /\ dpc = "P1344"
ParseCommitEdge == ClientStep /\ dpc = "P1237"

LEMMA WaitFrame ==
  ASSUME NEW CONSTANT k, UNCHANGED <<refs,in>>, Allocation \subseteq Allocation'
  PROVE /\ WaitSource(k) => WaitSource(k)'
        /\ \A x : SlotValue(k,x) => SlotValue(k,x)'
<1>1. AuthoredKey(k)' = AuthoredKey(k) /\ Owed(k)' = Owed(k)
  BY DEF AuthoredKey, Owed, RootWait, FieldSlot
<1>2. \A i \in D!Ids : RootWait(i,k)' = RootWait(i,k)
  BY DEF RootWait, FieldSlot
<1>. QED BY <1>1, <1>2 DEF WaitSource, HasPair, SlotValue

LEMMA EnterParsedHistory ==
  ASSUME HI, RA, NEW CONSTANT k \in 1 .. NF, ParseEntryEdge
  PROVE ParsedHistory(k)'
<1>1. ClientStep /\ dpc = "P1344" BY DEF ParseEntryEdge
<1>2. own = Root BY <1>1 DEF HI, HC, ParseS
<1>3. Listed = 0 BY <1>1, <1>2 DEF RA
<1>4. ~Owed(k) BY <1>3, NoOwed
<1>5. UNCHANGED <<refs,in>> BY <1>1, RvBy DEF P1344, ClientStep, callerV
<1>6. ~Owed(k)' BY <1>4, <1>5 DEF Owed, RootWait, FieldSlot
<1>7. pi' = 1 /\ dpc' = "P6542" BY <1>1, RvP1344
<1>. QED BY <1>6, <1>7 DEF ParsedHistory, Owed, WaitSource, RvPs

LEMMA ParseTests ==
  ASSUME HI, RvVI, ClientStep, dpc \in {"P6542", "P2672", "P2695"}
  PROVE /\ dpc' \in RvPs /\ UNCHANGED <<pv,pi,refs>>
        /\ dpc' = "P1237" => pi > Len(prow)
<1>1. UNCHANGED <<pv,pi>> BY RvParseKeep
<1>2. HC BY DEF HI
<1>3. CASE dpc = "P6542"
  <2>1. D!P6542 BY <1>3, RvBy
  <2>2. dpc' \in {"P1237","P2672"} BY <1>2, <2>1, P6542Step
  <2>3. UNCHANGED refs BY <2>1 DEF D!P6542
  <2>4. dpc' = "P1237" => pi > Len(prow) BY <2>1 DEF D!P6542
  <2>. QED BY <1>1, <2>2, <2>3, <2>4 DEF RvPs
<1>4. CASE dpc = "P2672"
  <2>1. D!P2672 BY <1>4, RvBy
  <2>2. dpc' = "P2695" /\ UNCHANGED refs BY <2>1 DEF D!P2672
  <2>. QED BY <1>1, <2>2 DEF RvPs
<1>5. CASE dpc = "P2695"
  <2>1. D!P2695 BY <1>5, RvBy
  <2>2. dpc' \in {"P2821","P2357"} BY <1>2, <2>1, P2695Step
  <2>3. UNCHANGED refs BY <2>1 DEF D!P2695
  <2>. QED BY <1>1, <2>2, <2>3 DEF RvPs
<1>. QED BY <1>3, <1>4, <1>5

LEMMA ExtendParsedHistory ==
  ASSUME RvVI, NEW CONSTANT k \in 1 .. NF, ParsedHistory(k),
         pi' = pi + 1, dpc' = "P6542", WaitSource(k)',
         k # pi => pv'[k] = pv[k],
         k = pi => ParsedCell(k)',
         \A x : SlotValue(k,x) => SlotValue(k,x)'
  PROVE ParsedHistory(k)'
<1>1. pi \in Nat BY DEF ParsedHistory, RvVI, RvRow
<1>2. k < pi' /\ k # pi => k < pi BY <1>1
<1>. QED BY <1>2 DEF ParsedHistory, RvPs, ParsedCell

LEMMA WriteParsedHistory ==
  ASSUME CP, HI, RA, RvVI, RowIdentity, ParsedWritten, InitGuard,
         InstalledAllocation, Unique, ClientStep, dpc \in {"P2357","P2821"},
         NEW CONSTANT k \in 1 .. NF, ParsedHistory(k)
  PROVE ParsedHistory(k)'
<1>1. WaitSource(k) /\ k \in DOMAIN pv BY DEF ParsedHistory, RvVI, RvDom
<1>2. UNCHANGED <<in,ws,pc,sid,v>> BY DEF ClientStep, callerV
<1>3. AuthoredKey(k)' = AuthoredKey(k) /\ UNCHANGED Allocation
  BY <1>2 DEF AuthoredKey, FieldSlot, Allocation, Written, WrittenOf, Reserved
<1>4. CASE dpc = "P2357"
  <2>1. /\ WaitSource(k)' /\ pv'[pi] = D!NullV /\ (pi = k => Owed(k)')
        /\ \A i \in D!Ids : RootWait(i,k)' <=> RootWait(i,k) \/ (i = FieldId /\ pi = k)
    BY <1>1, <1>4, PendingWrite
  <2>2. Owed(k) => Owed(k)' BY <2>1 DEF Owed
  <2>3. pv' = [pv EXCEPT ![pi] = D!NullV] /\ pi' = pi + 1 /\ dpc' = "P6542"
    BY <1>4, RvP2357
  <2>4. k # pi => pv'[k] = pv[k] BY <1>1, <2>3
  <2>5. /\ k = pi => ParsedCell(k)'
        /\ \A x : SlotValue(k,x) => SlotValue(k,x)'
    BY <1>3, <2>1, <2>2 DEF SlotValue, ParsedCell
  <2>. QED BY <2>1, <2>3, <2>4, <2>5, ExtendParsedHistory
<1>5. CASE dpc = "P2821"
  <2>1. pv'[pi] = D!SymV(AuthoredKey(pi)) BY <1>5, SymbolWrite
  <2>2. UNCHANGED refs BY <1>5, RvBy DEF D!P2821, D!client
  <2>3. /\ WaitSource(k)' /\ \A x : SlotValue(k,x) => SlotValue(k,x)'
    BY <1>1, <1>2, <1>3, <2>2, WaitFrame
  <2>4. pv' = [pv EXCEPT ![pi] = cval[prow[pi][2][2]]] /\ pi' = pi + 1 /\ dpc' = "P6542"
    BY <1>5, RvP2821
  <2>5. k # pi => pv'[k] = pv[k] BY <1>1, <2>4
  <2>6. k = pi => ParsedCell(k)' BY <1>3, <2>1 DEF SlotValue, ParsedCell, AuthoredKey, FieldSlot
  <2>. QED BY <2>3, <2>4, <2>5, <2>6, ExtendParsedHistory
<1>. QED BY <1>4, <1>5

LEMMA ParseCommitFrame ==
  ASSUME CP, HI, NEW CONSTANT k \in 1 .. NF, ParsedHistory(k), k < pi, ParseCommitEdge
  PROVE /\ obj'[FieldSlot(k)] = pv[k]
        /\ dpc' \notin RvPs /\ UNCHANGED <<pv,refs>>
        /\ WaitSource(k)' /\ ParsedCell(k)'
<1>1. ClientStep /\ dpc = "P1237" BY DEF ParseCommitEdge
<1>2. HC /\ P1237 BY <1>1, RvBy DEF HI
<1>3. dpc' \notin RvPs BY <1>2, P1237Step DEF RvPs
<1>4. UNCHANGED <<refs,in,ws,pc,sid,v,pv>>
  BY <1>1, <1>2 DEF P1237, ClientStep, callerV, dlocals
<1>5. UNCHANGED Allocation BY <1>4 DEF Allocation, Written, WrittenOf, Reserved
<1>6. obj'[FieldSlot(k)] = pv[k] BY <1>1, RvP1237, FieldSlotShape
<1>7. WaitSource(k)' /\ ParsedCell(k)' BY <1>4, <1>5, WaitFrame DEF ParsedHistory, ParsedCell
<1>. QED BY <1>3, <1>4, <1>6, <1>7

LEMMA ParseCommitHistory ==
  ASSUME CP, HI, NEW CONSTANT k \in 1 .. NF, ParsedHistory(k), k < pi, ParseCommitEdge
  PROVE FieldHistory(k)'
<1>1. /\ obj'[FieldSlot(k)] = pv[k]
      /\ dpc' \notin RvPs /\ UNCHANGED pv
      /\ WaitSource(k)' /\ ParsedCell(k)'
  BY ParseCommitFrame
<1>2. obj'[FieldSlot(k)] = pv'[k] BY <1>1
<1>3. SlotValue(k,pv[k])' BY <1>1 DEF ParsedCell
<1>4. SlotValue(k,obj[FieldSlot(k)])' BY <1>2, <1>3
<1>. QED BY <1>1, <1>4 DEF FieldHistory

\* The cursor is past every slot once the loop has selected P1237.
ParseCursor == dpc = "P1237" => pi > NF
ActiveHistory(k) == ParsedHistory(k) /\ ParseCursor

HistoryBridge(k) ==
  /\ ParseEntryEdge => ActiveHistory(k)'
  /\ ActiveHistory(k) /\ ~ParseCommitEdge => ActiveHistory(k)'

LEMMA FrameParsedHistory ==
  ASSUME NEW CONSTANT k, ActiveHistory(k), CompletedMapStep, Complete,
         Allocation \subseteq Allocation', UNCHANGED <<dpc,pi,pv,refs>>
  PROVE ActiveHistory(k)'
<1>1. UNCHANGED in BY DEF CompletedMapStep
<1>2. WaitSource(k)' /\ \A x : SlotValue(k,x) => SlotValue(k,x)'
  BY <1>1, WaitFrame DEF ActiveHistory, ParsedHistory
<1>. QED BY <1>2 DEF ActiveHistory, ParsedHistory, ParseCursor, ParsedCell

LEMMA ContinueParsedHistory ==
  ASSUME CP, HI, RA, RvVI, RowIdentity, ParsedWritten, InitGuard, InstalledAllocation, Unique,
         CompletedMapStep, Allocation \subseteq Allocation', [Next]_vars,
         NEW CONSTANT k \in 1 .. NF, ActiveHistory(k), ~ParseCommitEdge
  PROVE ActiveHistory(k)'
<1>1. dpc \in RvPs /\ Complete /\ ParsedHistory(k)
  BY DEF ActiveHistory, ParsedHistory, ParsedWritten, RvPs, ParseS
<1>2. CASE Producer \/ UNCHANGED vars
  <2>1. UNCHANGED <<dpc,pi,pv,refs>>
    BY <1>2, RvProducer, ProducerFrame DEF RvV, RV, vars, clientV, dstate, dlocals
  <2>. QED BY <1>1, <2>1, FrameParsedHistory
<1>3. CASE ClientStep
  <2>1. dpc # "P1237" BY <1>3 DEF ParseCommitEdge
  <2>2. CASE dpc \in {"P2357","P2821"}
    <3>1. ParsedHistory(k)' BY <1>1, <1>3, <2>2, WriteParsedHistory
    <3>2. dpc' = "P6542" BY <1>3, <2>2, RvP2357, RvP2821
    <3>. QED BY <3>1, <3>2 DEF ActiveHistory, ParseCursor
  <2>3. CASE dpc \in {"P6542","P2672","P2695"}
    <3>1. /\ dpc' \in RvPs /\ UNCHANGED <<pv,pi,refs>>
          /\ dpc' = "P1237" => pi > Len(prow)
      BY <1>3, <2>3, ParseTests
    <3>2. Len(prow) = NF BY <1>1, ParseShape DEF RvPs, ParseS
    <3>3. UNCHANGED in BY <1>3 DEF ClientStep, callerV
    <3>4. WaitSource(k)' /\ \A x : SlotValue(k,x) => SlotValue(k,x)'
      BY <1>1, <3>1, <3>3, WaitFrame DEF ParsedHistory
    <3>. QED BY <1>1, <3>1, <3>2, <3>4 DEF ActiveHistory, ParsedHistory, ParseCursor, ParsedCell
  <2>. QED BY <1>1, <2>1, <2>2, <2>3 DEF RvPs
<1>. QED BY <1>1, <1>2, <1>3 DEF Next, Client, BeginRow, BeginRead, EndClient, Finished, RvPs

LEMMA HistoryStep ==
  ASSUME CP, HI, RA, RvVI, RowIdentity, ParsedWritten, InitGuard, InstalledAllocation, Unique,
         CompletedMapStep, Allocation \subseteq Allocation', [Next]_vars, NEW CONSTANT k \in 1 .. NF
  PROVE HistoryBridge(k)
<1>1. ParseEntryEdge => ActiveHistory(k)'
  <2>. SUFFICES ASSUME ParseEntryEdge PROVE ActiveHistory(k)' OBVIOUS
  <2>1. ParsedHistory(k)' BY EnterParsedHistory
  <2>2. dpc' = "P6542" BY RvP1344 DEF ParseEntryEdge
  <2>. QED BY <2>1, <2>2 DEF ActiveHistory, ParseCursor
<1>2. ActiveHistory(k) /\ ~ParseCommitEdge => ActiveHistory(k)' BY ContinueParsedHistory
<1>. QED BY <1>1, <1>2 DEF HistoryBridge

\* Action safety from actual entry until the commit edge. ParseCommitFrame
\* states the local copy and frames used by ParseCommitHistory at that
\* edge. LiveParsedHistory does not cover subsequent wake edges.
THEOREM LiveParsedHistory ==
  ASSUME CP, NEW CONSTANT k \in 1 .. NF
  PROVE Spec => []HistoryBridge(k)
<1>1. Spec => [](HI /\ RA /\ RowIdentity /\ ParsedWritten)
  BY HSpec, RASpecCP, LiveRowIdentity, ParsedWrittenSpec, PTL
<1>2. Spec => [](RvVI /\ InitGuard /\ InstalledAllocation /\ Unique)
  BY StoredReadFactsSpec, PTL DEF StoredReadFacts
<1>3. Spec => [](CompletedMapStep /\ Allocation \subseteq Allocation')
  BY CompletedMapSpec, LiveAllocation, PTL
<1>4. HI /\ RA /\ RowIdentity /\ ParsedWritten /\ RvVI /\ InitGuard /\ InstalledAllocation /\ Unique
       /\ CompletedMapStep /\ Allocation \subseteq Allocation' /\ [Next]_vars
       => HistoryBridge(k)
  BY HistoryStep
<1>. QED BY <1>1, <1>2, <1>3, <1>4, PTL DEF Spec

\* Once committed, FieldHistory reduces to a source and object slot.
LEMMA CommittedSlot ==
  ASSUME Committed, NEW CONSTANT k
  PROVE FieldHistory(k) <=> WaitSource(k) /\ SlotValue(k,obj[FieldSlot(k)])
BY DEF Committed, FieldHistory, RvPs

LEMMA WakeHistory ==
  ASSUME CP, RA, RvVI, ClientStep, dpc = "wake", rpc = "done",
         InstalledAllocation, Unique, NEW CONSTANT k \in 1 .. NF,
         Committed, Committed', FieldHistory(k),
         UNCHANGED in, Allocation \subseteq Allocation'
  PROVE FieldHistory(k)'
<1>1. WaitSource(k) /\ SlotValue(k,obj[FieldSlot(k)]) BY CommittedSlot
<1>2. /\ obj'[FieldSlot(k)] =
          IF RootWait(drid,k) THEN D!SymV(AuthoredKey(k)) ELSE obj[FieldSlot(k)]
      /\ \A i \in D!Ids : RootWait(i,k)' <=> i # drid /\ RootWait(i,k)
  BY WakeSlot
<1>3. AuthoredKey(k)' = AuthoredKey(k) BY DEF AuthoredKey, FieldSlot
<1>4. WaitSource(k)' BY <1>1, <1>2, <1>3 DEF WaitSource, HasPair
<1>5. SlotValue(k,obj[FieldSlot(k)])'
  <2>1. CASE RootWait(drid,k)
    <3>1. obj'[FieldSlot(k)] = D!SymV(AuthoredKey(k)') BY <1>2, <1>3, <2>1
    <3>. QED BY <3>1 DEF SlotValue
  <2>2. CASE ~RootWait(drid,k)
    <3>1. \A i \in D!Ids : RootWait(i,k)' <=> RootWait(i,k) BY <1>2, <2>2
    <3>2. Owed(k)' <=> Owed(k) BY <3>1 DEF Owed
    <3>3. obj'[FieldSlot(k)] = obj[FieldSlot(k)] BY <1>2, <2>2
    <3>. QED BY <1>1, <1>3, <3>2, <3>3 DEF SlotValue
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>4, <1>5 DEF Committed, RvPs, FieldHistory

LEMMA FrameCommittedHistory ==
  ASSUME NEW CONSTANT k, Committed, Committed', FieldHistory(k),
         UNCHANGED <<obj,refs,in>>, Allocation \subseteq Allocation'
  PROVE FieldHistory(k)'
<1>1. WaitSource(k) /\ SlotValue(k,obj[FieldSlot(k)]) BY CommittedSlot
<1>2. WaitSource(k)' /\ \A x : SlotValue(k,x) => SlotValue(k,x)'
  BY <1>1, WaitFrame
<1>3. obj'[FieldSlot(k)] = obj[FieldSlot(k)] BY DEF FieldSlot
<1>4. SlotValue(k,obj[FieldSlot(k)])' BY <1>1, <1>2, <1>3
<1>. QED BY <1>2, <1>4 DEF Committed, RvPs, FieldHistory

\* Dispatch the live Family H client action. Only the done return
\* can change refs once the root is committed.
LEMMA CommittedClientRefs ==
  ASSUME RP, Committed, ClientStep, ~(dpc = "wake" /\ rpc = "done")
  PROVE UNCHANGED refs
<1>1. dpc \notin {"idle", "ret"} BY DEF ClientStep
<1>2. dpc \in {"start", "wake", "D1019", "D1040", "T370"}
  BY <1>1 DEF Committed
<1>3. CASE dpc = "start"
  <2>1. dlab \in {"imp", "reg", "read0"} BY <1>3 DEF RP
  <2>2. CASE dlab = "imp"
    <3>1. E3745 BY <1>3, <2>2, ClientBy
    <3>. QED BY <3>1 DEF E3745
  <2>3. CASE dlab = "reg"
    <3>1. E3745 BY <1>3, <2>3, ClientBy
    <3>. QED BY <3>1 DEF E3745
  <2>4. CASE dlab = "read0"
    <3>1. D!T325 BY <1>3, <2>4, ClientBy
    <3>. QED BY <3>1 DEF D!T325
  <2>. QED BY <2>1, <2>2, <2>3, <2>4
<1>4. CASE dpc = "wake"
  <2>1. rpc # "done" BY <1>4
  <2>2. D!WakeStep BY <1>4, <2>1, ClientBy
  <2>. QED BY <2>2 DEF D!WakeStep
<1>5. CASE dpc = "D1019"
  <2>1. D!D1019 BY <1>5, ClientBy
  <2>. QED BY <2>1 DEF D!D1019, D!client
<1>6. CASE dpc = "D1040"
  <2>1. D!D1040 BY <1>6, ClientBy
  <2>. QED BY <2>1 DEF D!D1040
<1>7. CASE dpc = "T370"
  <2>1. D!T370 BY <1>7, ClientBy
  <2>. QED BY <2>1 DEF D!T370
<1>. QED BY <1>2, <1>3, <1>4, <1>5, <1>6, <1>7

\* Local post-commit preservation. The state facts and allocation
\* monotonicity are premises, not a temporal history invariant.
LEMMA CommittedHistoryStep ==
  ASSUME CP, RA, RI, RP, IDP, RvVI, InstalledAllocation, Unique,
         NEW CONSTANT k \in 1 .. NF, Committed, FieldHistory(k),
         [Next]_vars, UNCHANGED in, Allocation \subseteq Allocation'
  PROVE Committed' /\ FieldHistory(k)'
<1>1. CASE ClientStep
  <2>1. Committed' /\ (~(dpc = "wake" /\ rpc = "done") => UNCHANGED obj)
    BY <1>1, CommittedClient
  <2>2. CASE dpc = "wake" /\ rpc = "done"
    BY <1>1, <2>1, <2>2, WakeHistory
  <2>3. CASE ~(dpc = "wake" /\ rpc = "done")
    <3>1. UNCHANGED refs BY <1>1, <2>3, CommittedClientRefs
    <3>. QED BY <2>1, <2>3, <3>1, FrameCommittedHistory
  <2>. QED BY <2>2, <2>3
<1>2. CASE Producer \/ BeginRow \/ BeginRead \/ EndClient \/ UNCHANGED vars
  <2>1. Committed' /\ UNCHANGED obj BY <1>2, CommittedNonClient
  <2>2. UNCHANGED refs
    <3>1. CASE Producer BY <3>1, ProducerKeeps
    <3>2. CASE BeginRow \/ BeginRead \/ EndClient BY <3>2, EdgeKeeps
    <3>3. CASE UNCHANGED vars BY <3>3 DEF vars, clientV, dstate
    <3>. QED BY <1>2, <3>1, <3>2, <3>3
  <2>. QED BY <2>1, <2>2, FrameCommittedHistory
<1>. QED BY <1>1, <1>2 DEF Next, Client, Finished

====
