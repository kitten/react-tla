---- MODULE RootParseCursor ----
EXTENDS RootParsedHistory

\* The live loop tests the current row. RowIdentity supplies its width
\* and RvVI supplies the parsed map domain, without a sample premise.
THEOREM ParseExhaustion ==
  ASSUME CP, HI, RowIdentity, RvVI, ClientStep, dpc = "P6542"
  PROVE /\ (dpc' = "P1237" <=> pi > Len(prow))
        /\ Len(prow) = NF /\ DOMAIN prow = 1 .. NF
        /\ dpc' = "P1237" =>
             /\ pi' > NF /\ DOMAIN pv' = 1 .. NF
             /\ UNCHANGED <<pi,prow,pv,refs>>
<1>1. D!P6542 BY RvBy
<1>2. Len(prow) = NF /\ DOMAIN prow = 1 .. NF BY ParseShape DEF ParseS
<1>3. DOMAIN pv = 1 .. NF BY DEF RvVI, RvDom
<1>4. dpc' = "P1237" <=> pi > Len(prow) BY <1>1 DEF D!P6542
<1>5. dpc' = "P1237" => UNCHANGED <<pi,prow,pv,refs>> BY <1>1, <1>4 DEF D!P6542
<1>6. dpc' = "P1237" => pi' > NF /\ DOMAIN pv' = 1 .. NF BY <1>2, <1>3, <1>4, <1>5
<1>. QED BY <1>2, <1>4, <1>5, <1>6

\* Only the exhaustion branch can newly select P1237.
LEMMA SelectCommit ==
  ASSUME HI, ClientStep, dpc' = "P1237"
  PROVE dpc = "P6542"
<1>1. HC BY DEF HI
<1>2. CASE E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T325 \/ D!T370
  BY <1>2 DEF E3745, D!WakeStep, WakeRet, D!D1019, D!D1028, D!D1040, D!T325, D!T370
<1>3. CASE P1344 \/ D!P2672 \/ D!P2821 \/ P2357
  BY <1>3 DEF P1344, D!P2672, D!P2821, P2357
<1>4. CASE D!P2695 \/ P1237 BY <1>1, <1>4, P2695Step, P1237Step
<1>5. CASE D!P6542 BY <1>5 DEF D!P6542
<1>. QED BY <1>2, <1>3, <1>4, <1>5 DEF ClientStep

THEOREM ParseCursorStep ==
  ASSUME CP, HI, RowIdentity, RvVI, ParseCursor, [Next]_vars
  PROVE ParseCursor'
<1>1. CASE ClientStep
  <2>1. ASSUME dpc' = "P1237" PROVE pi' > NF
    <3>1. dpc = "P6542" BY <1>1, <2>1, SelectCommit
    <3>. QED BY <1>1, <2>1, <3>1, ParseExhaustion
  <2>. QED BY <2>1 DEF ParseCursor
<1>2. CASE Producer \/ UNCHANGED vars
  <2>1. UNCHANGED <<dpc,pi>> BY <1>2, RvProducer DEF RvV, vars, clientV, dlocals
  <2>. QED BY <2>1 DEF ParseCursor
<1>3. CASE BeginRow \/ BeginRead \/ EndClient
  BY <1>3 DEF BeginRow, BeginRead, EndClient, ParseCursor
<1>. QED BY <1>1, <1>2, <1>3 DEF Next, Client, Finished

\* Reachable pre-states, not an eventual parse or sample assertion.
THEOREM LiveParseCursor ==
  ASSUME CP
  PROVE Spec => []ParseCursor
<1>1. Spec => [](HI /\ RowIdentity /\ RvVI)
  BY HSpec, LiveRowIdentity, StoredReadFactsSpec, PTL DEF StoredReadFacts
<1>2. Init => ParseCursor BY DEF Init, ParseCursor
<1>3. HI /\ RowIdentity /\ RvVI /\ ParseCursor /\ [Next]_vars => ParseCursor'
  BY ParseCursorStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec

THEOREM P1237Slots ==
  ASSUME CP, RvVI, ParseCursor, dpc = "P1237"
  PROVE \A k \in 1 .. NF : k < pi /\ k \in DOMAIN pv
<1>1. pi > NF BY DEF ParseCursor
<1>2. pi \in Nat /\ DOMAIN pv = 1 .. NF BY DEF RvVI, RvRow, RvDom, RvPs
<1>3. NF \in Nat BY DEF CP
<1>4. ASSUME NEW k \in 1 .. NF PROVE k < pi /\ k \in DOMAIN pv
  <2>1. k <= NF /\ k \in Nat BY <1>3, <1>4
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <2>1
<1>. QED BY <1>4

\* The actual P1237 edge copies a fully parsed map. History is an
\* explicit pre-state premise, not a temporal sample conclusion.
THEOREM ExhaustedCommitHistory ==
  ASSUME CP, HI, RA, RI, RvVI, ParseCursor, ParseCommitEdge,
         \A k \in 1 .. NF : ParsedHistory(k)
  PROVE Committed' /\ \A k \in 1 .. NF : FieldHistory(k)'
<1>1. ClientStep /\ dpc = "P1237" BY DEF ParseCommitEdge
<1>2. Committed' BY <1>1, CommitSeeds
<1>3. \A k \in 1 .. NF : k < pi /\ k \in DOMAIN pv BY <1>1, P1237Slots
<1>4. ASSUME NEW k \in 1 .. NF PROVE FieldHistory(k)'
  <2>1. k < pi /\ ParsedHistory(k) BY <1>3, <1>4
  <2>. QED BY <2>1, ParseCommitHistory
<1>. QED BY <1>2, <1>4

====
