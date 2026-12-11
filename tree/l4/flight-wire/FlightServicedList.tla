--------------------------- MODULE FlightServicedList ---------------------------
EXTENDS Naturals, Sequences, FiniteSets, TLC
CONSTANT Profile
VARIABLES cut, phase, cells, submitted, reads, committed
vars == <<cut, phase, cells, submitted, reads, committed>>

\* Each reader is <<handle, number of calls>>, in issue order.
Readers == CASE Profile = "x-main" -> <<<<1,4>>, <<2,3>>>>
             [] Profile = "x-alt"  -> <<<<1,3>>, <<2,2>>, <<3,2>>>>
             [] Profile = "X-main" -> <<<<1,3>>, <<1,3>>, <<1,1>>, <<2,3>>>>
             [] Profile = "X-alt"  -> <<<<1,4>>, <<1,1>>, <<2,2>>>>
Terminal == CASE Profile = "x-main" -> <<3,2>>
              [] Profile = "x-alt"  -> <<2,1,2>>
              [] Profile = "X-main" -> <<2,2>>
              [] Profile = "X-alt"  -> <<3,1>>
RECURSIVE SitesThrough(_)
SitesThrough(r) ==
  IF r = 0 THEN <<>>
  ELSE SitesThrough(r - 1) \o [k \in 1..Readers[r][2] |-> <<Readers[r][1], k>>]
Sites == SitesThrough(Len(Readers))
N == Len(Sites)
Surplus(i) == Sites[i][2] > Terminal[Sites[i][1]]
First(i) == CHOOSE j \in 1..i :
  Sites[j] = Sites[i] /\ \A k \in 1..(j-1) : Sites[k] # Sites[i]
Retained(i) == ~Surplus(i) \/ \E j \in 1..cut : Sites[j] = Sites[i]
ExpectedCell(i) == IF Retained(i) THEN First(i) ELSE i

Init == /\ cut \in 0..(N-1)
        /\ phase = "waiting"
        /\ cells = <<>> /\ submitted = <<>> /\ reads = <<>>
        /\ committed = FALSE

RootGrant == /\ phase = "waiting" /\ phase' = "root"
             /\ UNCHANGED <<cut, cells, submitted, reads, committed>>
Dispatch == /\ phase = "root" /\ Len(cells) = cut
            /\ phase' = "closed"
            /\ UNCHANGED <<cut, cells, submitted, reads, committed>>
EOFDelivery == /\ phase = "closed" /\ phase' = "eof"
               /\ UNCHANGED <<cut, cells, submitted, reads, committed>>

Issue ==
  LET i == Len(cells) + 1
      buffered == {j \in 1..Len(cells) : Sites[j] = Sites[i] /\ j <= cut}
      key == IF phase = "root" \/ ~Surplus(i) \/ buffered # {}
             THEN First(i) ELSE i
  IN /\ (phase = "root" /\ i <= cut) \/ (phase = "eof" /\ i <= N)
     /\ cells' = Append(cells, key)
     /\ UNCHANGED <<cut, phase, submitted, reads, committed>>

Submit == /\ phase = "eof" /\ Len(cells) = N /\ submitted = <<>>
          /\ submitted' = cells
          /\ UNCHANGED <<cut, phase, cells, reads, committed>>

\* After EOF a read can synchronously initialize a recipe. The result token
\* identifies its handle and ordinal, and the cell key carries object identity.
ReadAll == /\ submitted # <<>> /\ reads = <<>>
           /\ reads' = [i \in 1..Len(submitted) |-> <<submitted[i], Sites[submitted[i]]>>]
           /\ UNCHANGED <<cut, phase, cells, submitted, committed>>
Commit == /\ reads # <<>> /\ ~committed /\ committed' = TRUE
          /\ UNCHANGED <<cut, phase, cells, submitted, reads>>

Next == RootGrant \/ Dispatch \/ EOFDelivery \/ Issue \/ Submit \/ ReadAll \/ Commit
SafetySpec == Init /\ [][Next]_vars
FairSpec == SafetySpec
  /\ WF_vars(RootGrant) /\ WF_vars(Dispatch) /\ WF_vars(EOFDelivery)
  /\ WF_vars(Issue) /\ WF_vars(Submit) /\ WF_vars(ReadAll) /\ WF_vars(Commit)

\* @ref LLP 0270#b1 @invariant INV-SITES
SiteIdentity == cells = [i \in 1..Len(cells) |-> ExpectedCell(i)]
\* @ref LLP 0270#b2 @invariant INV-SNAPSHOT
CompleteSnapshot == submitted # <<>> => phase = "eof" /\ Len(cells) = N /\ submitted = cells
\* @ref LLP 0270#b3 @invariant INV-PRIMARY
PrimaryTree == committed =>
  reads = [i \in 1..N |-> <<ExpectedCell(i), Sites[i]>>]
\* @ref LLP 0270#b4
EventualPrimary == <>committed
=============================================================================
