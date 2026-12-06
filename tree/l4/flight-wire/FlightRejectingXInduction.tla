---------------------- MODULE FlightRejectingXInduction ----------------------
\* LLP 0139: the inductive invariant behind the arbitrary-finite proof of
\* Storage, ObservationLaw and OwedMatchesClient of FlightRejectingXFlush.
\* The proof is the case analysis in LLP 0139 B3-B5. These profiles only
\* check that the stated strengthening holds on reachable states of fixed
\* sizes. They are regressions, not the proof and not a Q60 bound.
EXTENDS FlightRejectingXFlush

ASSUME Fault = "none"

Max3(a, b, c) == IF a >= b /\ a >= c THEN a ELSE IF b >= c THEN b ELSE c
Reg(s) == SelectSeq(s, IsRegular)
Items(s) == Len(SelectSeq(s, IsItem))
HasE(s) == \E i \in 1 .. Len(s) : IsE(s[i])
EPos == CHOOSE i \in 1 .. Len(wire) : IsE(wire[i])
BeforeE == SubSeq(wire, 1, EPos - 1)
Seen == SubSeq(wire, 1, rx)
Emitted == IF prod <= N THEN 2 + prod ELSE 2 + N
Settles == {Pend, Rej} \cup {Item(j) : j \in 1 .. N}

\* The producer and the accepted word: regular rows partition into the
\* accepted prefix and the queue, items keep their ordinals, E is accepted
\* at most once and after X, and owed counts the items after it.
\* @ref LLP 0139#b3
ProducerFrame ==
  /\ prod \in 0 .. N + 1
  /\ Reg(wire) \o reg = SubSeq(Full, 1, Emitted)
  /\ \A i \in 1 .. Len(wire) : IsItem(wire[i]) => wire[i] = Item(Items(SubSeq(wire, 1, i)))
  /\ Len(SelectSeq(wire, IsE)) <= 1
  /\ err = IF prod = N + 1 /\ ~HasE(wire) THEN <<E>> ELSE <<>>
  /\ HasE(wire) => /\ prod = N + 1
                   /\ owed = N - Items(BeforeE)
                   /\ \E h \in 1 .. EPos - 1 : wire[h] = X
  /\ ~HasE(wire) => owed = -1

\* Receipt: the client state is a function of the dispatched prefix.
\* @ref LLP 0139#b4
ReceiptFrame ==
  /\ rx \in 0 .. Len(wire)
  /\ itemsIn = Items(Seen)
  /\ closed = HasE(Seen)
  /\ rootSeen = (\E i \in 1 .. rx : wire[i] = Root)
  /\ closed => wAtE = Items(BeforeE)
  /\ ~closed => wAtE = -1 /\ F = -1

\* Shared buffer, distinct read indices and the terminal frontier.
\* @ref LLP 0139#b4
ClientFrame ==
  /\ wi \in 0 .. Len(buf)
  /\ \A r \in Readers : /\ cur[r] \in 0 .. Len(buf)
                        /\ calls[r] \in 0 .. D(r)
                        /\ \A i \in Sites(r) : bind[r][i] \in 0 .. Len(buf)
  /\ ~closed => /\ Len(buf) = Max3(wi, cur["A"], cur["B"])
                /\ \A r \in Readers : cur[r] = calls[r]
  /\ closed => /\ wAtE < F /\ F <= Len(buf)
               /\ itemsIn >= wAtE

\* The three LLP 0136 client rules, at the sizes of these profiles.
\* @ref LLP 0139#b4
Lifted == OwedMatchesClient /\ Storage /\ ObservationLaw

\* Service never revises a settled cell or a recorded binding.
\* @ref LLP 0139#b5
Settled ==
  [][ /\ Len(buf') >= Len(buf)
      /\ \A i \in 1 .. Len(buf) : /\ buf[i] # Pend => buf'[i] = buf[i]
                                  /\ buf'[i] \in Settles
      /\ \A r \in Readers : /\ Len(bind'[r]) >= Len(bind[r])
                            /\ \A i \in Sites(r) : bind'[r][i] = bind[r][i]
    ]_vars
=============================================================================
