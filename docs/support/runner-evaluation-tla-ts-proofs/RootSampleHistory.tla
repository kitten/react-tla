---- MODULE RootSampleHistory ----
EXTENDS RootParseCursor, RootCommittedHistory

CommitHistorySeed(k) ==
  ParseCommitEdge /\ ParsedHistory(k) => CommittedHistory(k)'

LEMMA SeedCommittedHistory ==
  ASSUME CP, HI, RA, RI, RvVI, RowIdentity, ParseCursor, CompletedMapStep,
         NEW CONSTANT k \in 1 .. NF, ParseCommitEdge, ParsedHistory(k)
  PROVE CommittedHistory(k)'
<1>1. ClientStep /\ dpc = "P1237" BY DEF ParseCommitEdge
<1>2. dpc \in ParseS BY <1>1 DEF ParseS
<1>3. Complete' BY <1>2 DEF RowIdentity, CompletedMapStep
<1>4. Committed' BY <1>1, CommitSeeds
<1>5. k < pi BY <1>1, P1237Slots
<1>6. FieldHistory(k)' BY <1>5, ParseCommitHistory
<1>. QED BY <1>3, <1>4, <1>6 DEF CommittedHistory

THEOREM LiveCommitHistorySeed ==
  ASSUME CP, NEW CONSTANT k \in 1 .. NF
  PROVE Spec => []CommitHistorySeed(k)
<1>1. Spec => [](HI /\ RA /\ RI /\ RvVI /\ RowIdentity /\ ParseCursor)
  BY HSpec, RASpecCP, LiveRootIdentity, StoredReadFactsSpec, LiveRowIdentity, LiveParseCursor,
     PTL DEF StoredReadFacts
<1>2. Spec => []CompletedMapStep BY CompletedMapSpec
<1>3. HI /\ RA /\ RI /\ RvVI /\ RowIdentity /\ ParseCursor /\ CompletedMapStep
      => CommitHistorySeed(k)
  BY SeedCommittedHistory DEF CommitHistorySeed
<1>. QED BY <1>1, <1>2, <1>3, PTL

AuthoredSampleValue(k) ==
  DecS(FieldSlot(k)) = A!Dec("sym", AuthoredKey(k), A!NoA)

SampleHistorySafety(k) ==
  /\ [](ParseEntryEdge => ActiveHistory(k)')
  /\ [](ActiveHistory(k) =>
       /\ [](ActiveHistory(k) \/ CommittedHistory(k))
       /\ [](ParseCommitEdge => CommittedHistory(k)')
       /\ [](Sample => AuthoredSampleValue(k)))
  /\ [](CommittedHistory(k) => [](Sample => AuthoredSampleValue(k)))

\* The P1344 target starts the active phase. Only an actual P1237
\* edge takes that phase into committed history. A released idle
\* sample cannot be in the active phase. No endpoint must occur.
THEOREM LiveSampleHistory ==
  ASSUME CP, NEW CONSTANT k \in 1 .. NF
  PROVE Spec => SampleHistorySafety(k)
<1>1. Spec => []HistoryBridge(k) BY LiveParsedHistory
<1>2. Spec => []CommitHistorySeed(k) BY LiveCommitHistorySeed
<1>3. Spec => [](CommittedHistory(k) => CommittedHistory(k)') BY LiveCommittedHistory
<1>4. Spec => []RA BY RASpecCP
<1>5. HistoryBridge(k) /\ CommitHistorySeed(k)
       => (ActiveHistory(k) => ActiveHistory(k)' \/ CommittedHistory(k)')
  BY DEF HistoryBridge, CommitHistorySeed, ActiveHistory
<1>6. CommitHistorySeed(k) /\ (ActiveHistory(k) \/ CommittedHistory(k))
       => (ParseCommitEdge => CommittedHistory(k)')
  BY DEF CommitHistorySeed, ActiveHistory, CommittedHistory, Committed, ParseCommitEdge
<1>7. ~ (ActiveHistory(k) /\ Sample)
  BY DEF ActiveHistory, ParsedHistory, RvPs, Sample
<1>8. RA /\ CommittedHistory(k) /\ Sample => AuthoredSampleValue(k)
  BY SampleValue DEF CommittedHistory, AuthoredSampleValue
<1>9. HistoryBridge(k) => (ParseEntryEdge => ActiveHistory(k)')
  BY DEF HistoryBridge
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, PTL
  DEF SampleHistorySafety

====
