---- MODULE OverlappingRequests ----
EXTENDS Naturals, Sequences

VARIABLES outcomes, first, finished, reads, reasons, replies
vars == <<outcomes, first, finished, reads, reasons, replies>>
Requests == 1..2
NextOwner == IF finished = 0 THEN first ELSE 3 - first
Identity(i) == <<i,i,i>>
Reply(i) == IF outcomes[i] = "fulfill" THEN i ELSE "error"

\* Both requests have read the same key and suspended. Each triple
\* identifies the cached result, cached exception and signal.
Init ==
  /\ outcomes \in [Requests -> {"fulfill","reject","abort"}]
  /\ first \in Requests /\ finished = 0
  /\ reads = [i \in Requests |-> <<Identity(i)>>]
  /\ reasons = <<"live","live">> /\ replies = <<"pending","pending">>

Finish ==
  /\ finished < 2 /\ finished' = finished + 1
  /\ LET i == NextOwner
         abort == outcomes[i] = "abort"
     IN /\ reads' = IF abort THEN reads ELSE [reads EXCEPT ![i] = Append(@, Identity(i))]
        /\ reasons' = [reasons EXCEPT ![i] = IF abort THEN "caller" ELSE "complete"]
        /\ replies' = [replies EXCEPT ![i] = Reply(i)]
  /\ UNCHANGED <<outcomes, first>>

Spec == Init /\ [][Finish]_vars
RangeOfReads(i) == {reads[i][j] : j \in DOMAIN reads[i]}
Done(i) == finished = 2 \/ (finished = 1 /\ first = i)

\* @ref LLP 0405#b1
SeparateEntries ==
  \A i \in Requests :
    /\ Len(reads[i]) = (IF Done(i) /\ outcomes[i] # "abort" THEN 2 ELSE 1)
    /\ (\A row \in RangeOfReads(i) : row[1] = i /\ row[2] = i)

\* @ref LLP 0405#b2
IndependentCancellation ==
  \A i \in Requests :
    /\ (\A row \in RangeOfReads(i) : row[3] = i)
    /\ reasons[i] = (IF ~Done(i) THEN "live"
                     ELSE IF outcomes[i] = "abort" THEN "caller" ELSE "complete")

\* @ref LLP 0405#b6
RoutedReplies ==
  \A i \in Requests :
    replies[i] = (IF ~Done(i) THEN "pending"
                  ELSE IF outcomes[i] \in {"reject","abort"} THEN "error" ELSE i)
====
