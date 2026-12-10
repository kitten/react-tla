---- MODULE RootCommittedHistory ----
EXTENDS RootParsedHistory

\* The completed map supplies the input frame throughout the suffix.
CommittedHistory(k) == Complete /\ Committed /\ FieldHistory(k)

LEMMA LiveRootIdentity ==
  ASSUME CP
  PROVE Spec => []RI
<1>1. Spec => []RA BY RASpecCP
<1>2. Spec => []RP BY RPSpec
<1>3. Init => RI BY RIInit
<1>4. RI /\ RA /\ RP /\ [Next]_vars => RI' BY RIStep
<1>. QED BY <1>1, <1>2, <1>3, <1>4, PTL DEF Spec

LEMMA PreserveCommittedHistory ==
  ASSUME CP, NEW CONSTANT k \in 1 .. NF,
         RA, RI, RP, IDP, RvVI, InstalledAllocation, Unique,
         CompletedMapStep, Allocation \subseteq Allocation', [Next]_vars,
         CommittedHistory(k)
  PROVE CommittedHistory(k)'
<1>1. Complete' /\ UNCHANGED in BY DEF CompletedMapStep, CommittedHistory
<1>2. Committed' /\ FieldHistory(k)' BY <1>1, CommittedHistoryStep DEF CommittedHistory
<1>. QED BY <1>1, <1>2 DEF CommittedHistory

LEMMA LiveCommittedHistory ==
  ASSUME CP, NEW CONSTANT k \in 1 .. NF
  PROVE Spec => [](CommittedHistory(k) => CommittedHistory(k)')
<1>1. Spec => []RA BY RASpecCP
<1>2. Spec => []RI BY LiveRootIdentity
<1>3. Spec => []RP BY RPSpec
<1>4. Spec => [](IdpStart /\ IdpRef /\ IdpCase) BY IdpSpec
<1>5. Spec => []IDP BY <1>4, IdpIsRA, PTL
<1>6. Spec => [](RvVI /\ InstalledAllocation /\ Unique)
  BY StoredReadFactsSpec, PTL DEF StoredReadFacts
<1>7. Spec => []CompletedMapStep BY CompletedMapSpec
<1>8. Spec => [](Allocation \subseteq Allocation') BY LiveAllocation
<1>9. RA /\ RI /\ RP /\ IDP /\ RvVI /\ InstalledAllocation /\ Unique
       /\ CompletedMapStep /\ Allocation \subseteq Allocation' /\ [Next]_vars
       => (CommittedHistory(k) => CommittedHistory(k)')
  BY PreserveCommittedHistory
<1>. QED BY <1>1, <1>2, <1>3, <1>5, <1>6, <1>7, <1>8, <1>9, PTL DEF Spec

====
