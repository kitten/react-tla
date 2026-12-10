---- MODULE RootWrittenWake ----
EXTENDS RootAllocatedWake

\* Separate the static KI witness from the live allocation evidence.
LEMMA KeptIdWitness ==
  ASSUME RowP, bdrid \in KI
  PROVE \E j \in kept : bdrid = Key(j)
BY DEF RowP

KeptWritten ==
  \A j \in kept :
    /\ BA!WrittenRef(BA!A!Order[j], BA!C!B!ById(Key(j)))
    /\ SA!WrittenRef(SA!A!Order[pos[j]], SA!C!B!ById(sg[Key(j)]))

KeptAllocations(input) ==
  \A j \in kept : PairedAllocation(Key(j), input[BA!A!Order[j]].c)

LEMMA WrittenKeptPairs ==
  ASSUME KeptWritten, KeptSources
  PROVE KeptAllocations(bin)
<1>1. ASSUME NEW j \in kept
      PROVE PairedAllocation(Key(j), bin[BA!A!Order[j]].c)
  <2>1. BA!WrittenRef(BA!A!Order[j], BA!C!B!ById(Key(j)))
        /\ SA!WrittenRef(SA!A!Order[pos[j]], SA!C!B!ById(sg[Key(j)]))
    BY <1>1 DEF KeptWritten
  <2>2. BA!SourcePair(BA!A!Order[j], Key(j))
    BY <2>1, BA!SourceWrittenPair, LinkConst DEF BA!Cardinality, Cardinality
  <2>3. SA!SourcePair(SA!A!Order[pos[j]], sg[Key(j)])
    BY <2>1, SA!SourceWrittenPair, LinkConst DEF SA!Cardinality, Cardinality
  <2>. QED BY <1>1, <2>2, <2>3 DEF KeptSources, PairedAllocation,
                              BA!SourcePair, SA!SourcePair
<1>. QED BY <1>1 DEF KeptAllocations

LEMMA RetainedKeptWitness ==
  ASSUME RowP, KeptAllocations(bin)
  PROVE KeptWakeAlloc
<1>1. ASSUME KeptDone
      PROVE \E j \in kept : PairedAllocation(bdrid, bin[BA!A!Order[j]].c)
  <2>1. PICK j \in kept : bdrid = Key(j) BY <1>1, KeptIdWitness DEF KeptDone
  <2>. QED BY <2>1 DEF KeptAllocations
<1>. QED BY <1>1 DEF KeptWakeAlloc

\* This local implication does not establish the temporal availability
\* of the written-map seed after commit.
THEOREM WrittenWakeAtReturn ==
  ASSUME RowP, KeptWritten, KeptSources
  PROVE KeptWakeAlloc
<1>1. KeptAllocations(bin) BY WrittenKeptPairs
<1>. QED BY <1>1, RetainedKeptWitness
====
