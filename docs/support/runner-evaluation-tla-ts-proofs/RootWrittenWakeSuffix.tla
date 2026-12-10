---- MODULE RootWrittenWakeSuffix ----
EXTENDS RootWrittenWake

\* The seed is an actual changing joint parse-entry edge with the fixed
\* reference rows and matching kept input descriptions at its source.
WrittenSeed ==
  /\ ParseStart
  /\ ~UNCHANGED pv
  /\ bprow = BR /\ sprow = SR
  /\ KeptSources

KeptCompleted ==
  BA!Complete /\ SA!Complete /\ KeptWritten /\ KeptSources

LEMMA WrittenSeedState ==
  ASSUME RowP, Widths, WrittenSeed, BA!ParsedWritten, SA!ParsedWritten
  PROVE KeptCompleted
<1>1. bdpc \in BA!ParseS /\ sdpc \in SA!ParseS
  BY DEF WrittenSeed, ParseStart, BA!ParseS, SA!ParseS
<1>2. BA!Complete /\ SA!Complete
  BY <1>1 DEF BA!ParsedWritten, SA!ParsedWritten
<1>3. ASSUME NEW j \in kept
      PROVE /\ BA!WrittenRef(BA!A!Order[j], BA!C!B!ById(Key(j)))
            /\ SA!WrittenRef(SA!A!Order[pos[j]], SA!C!B!ById(sg[Key(j)]))
  <2>1. j \in 1 .. NFb /\ pos[j] \in 1 .. NFs BY <1>3 DEF RowP, Widths
  <2>2. bprow[j][2][2] = Key(j) /\ sprow[pos[j]][2][2] = sg[Key(j)]
    BY <1>3 DEF WrittenSeed, RowP, Key
  <2>. QED BY <1>1, <2>1, <2>2 DEF BA!ParsedWritten, SA!ParsedWritten
<1>. QED BY <1>2, <1>3 DEF WrittenSeed, KeptCompleted, KeptWritten

LEMMA KeptCompletedStep ==
  ASSUME KeptCompleted, BA!CompletedMapStep, SA!CompletedMapStep
  PROVE KeptCompleted'
<1>1. BA!Complete' /\ SA!Complete' /\ UNCHANGED <<bin,bws,sin,sws>>
  BY DEF KeptCompleted, BA!CompletedMapStep, SA!CompletedMapStep
<1>. QED BY <1>1 DEF KeptCompleted, KeptWritten, KeptSources,
                       BA!WrittenRef, SA!WrittenRef, BA!SourceSym, SA!SourceSym, Key

LEMMA ProjectedWrittenFacts ==
  ASSUME BA!CP, SA!CP
  PROVE BA!Spec /\ SA!Spec =>
    /\ []BA!ParsedWritten /\ []SA!ParsedWritten
    /\ []BA!CompletedMapStep /\ []SA!CompletedMapStep
<1>1. BA!Spec => []BA!ParsedWritten /\ []BA!CompletedMapStep
  BY BA!ParsedWrittenSpec, BA!CompletedMapSpec, LinkConst DEF BA!Cardinality, Cardinality
<1>2. SA!Spec => []SA!ParsedWritten /\ []SA!CompletedMapStep
  BY SA!ParsedWrittenSpec, SA!CompletedMapSpec, LinkConst DEF SA!Cardinality, Cardinality
<1>. QED BY <1>1, <1>2, PTL

\* Each supplied live spec is a premise on the same behavior.
\* This safety implication does not assert that a seed is reached.
THEOREM WrittenSeedWakeSuffix ==
  ASSUME RowP, Widths, BA!CP, SA!CP
  PROVE BA!Spec /\ SA!Spec =>
    []([~WrittenSeed]_pv \/ [][KeptWakeAlloc]_pv)
<1>1. BA!ParsedWritten /\ SA!ParsedWritten /\ WrittenSeed => KeptCompleted
  BY WrittenSeedState
<1>2. KeptCompleted /\ []BA!CompletedMapStep /\ []SA!CompletedMapStep
      => []KeptCompleted
  BY KeptCompletedStep, PTL
<1>3. KeptCompleted => [KeptWakeAlloc]_pv
  BY WrittenWakeAtReturn DEF KeptCompleted, KeptWakeAlloc
<1>4. ~[~WrittenSeed]_pv => WrittenSeed OBVIOUS
<1>. QED BY <1>1, <1>2, <1>3, <1>4, ProjectedWrittenFacts, PTL
====
