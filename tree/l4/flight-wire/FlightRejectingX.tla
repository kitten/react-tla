---- MODULE FlightRejectingX ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Items, LimitA, LimitB, Fault, WitnessKind
VARIABLE x

Readers == {"A", "B"}
Limit(r) == IF r = "A" THEN LimitA ELSE LimitB
Sites == UNION {{<<r, k>> : k \in 1..Limit(r)} : r \in Readers}
T == Items + 1
Max(a,b) == IF a >= b THEN a ELSE b
Demanded == {s \in Sites : s[2] <= x.calls[s[1]]}
Bound(s) == IF s[2] <= x.len THEN s[2] ELSE s
Reject == <<"reject", "reason">>
Done == <<"done", "undefined">>
Item(k) == <<"item", k>>
Pending == <<"pending", "none">>
Outcome(s) ==
  LET k == s[2] IN
  IF k > x.len THEN Done
  ELSE IF k \in x.ready THEN Item(k)
  ELSE IF k \in T..x.rejected THEN
    IF Fault = "split reason" /\ k > T THEN <<"reject", "other reason">> ELSE Reject
  ELSE Pending
Seen == DOMAIN x.obs
Idle == x.stack = <<>>

Init == x = [root |-> FALSE, received |-> 0, ready |-> {},
             closed |-> FALSE, cut |-> 0, atLatch |-> <<0, 0>>, rejected |-> Items, eof |-> FALSE,
             len |-> 0, calls |-> [r \in Readers |-> 0],
             cursor |-> [r \in Readers |-> 0], sub |-> {},
             obs |-> [s \in {} |-> s], stack |-> <<>>, nested |-> FALSE]

Root == /\ ~x.root
        /\ x' = [x EXCEPT !.root = TRUE]

Receive ==
  /\ x.root /\ Idle /\ x.received < Items
  /\ x' = [x EXCEPT !.received = @ + 1, !.len = Max(@, x.received + 1)]

Latch ==
  /\ x.root /\ Idle /\ x.received = Items /\ ~x.closed
  /\ x' = [x EXCEPT !.closed = TRUE, !.len = Max(@, T), !.cut = Max(x.len, T),
                  !.atLatch = <<x.calls["A"], x.calls["B"]>>]

RejectNext ==
  /\ x.closed /\ Idle /\ x.rejected < x.cut
  /\ ({s \in x.sub \ Seen : s[2] = x.rejected} = {} \/ x.rejected = Items)
  /\ x' = [x EXCEPT !.rejected = @ + 1]

EOF ==
  /\ x.closed /\ x.rejected = x.cut /\ Idle /\ ~x.eof
  /\ {s \in x.sub \ Seen : s[2] = x.cut} = {}
  /\ x' = [x EXCEPT !.eof = TRUE]

Demand(r) ==
  LET k == x.calls[r] + 1
      grow == ~x.closed \/ Fault = "closed growth"
      nested == IF Idle THEN FALSE
                ELSE x.closed /\ r = "B" /\ k = T + 1 /\ k <= x.cut
                     /\ x.cut > T /\ x.rejected = T /\ x.stack[Len(x.stack)][2] = T
  IN /\ x.root /\ k <= Limit(r)
     /\ x' = [x EXCEPT !.calls[r] = k,
                       !.cursor[r] = IF grow \/ k <= x.len THEN @ + 1 ELSE @,
                       !.len = IF grow THEN Max(@, k) ELSE @,
                       !.nested = @ \/ nested]

Ready(k) ==
  /\ k \in 1..x.received \ x.ready
  /\ \E s \in x.sub : s[2] = k
  /\ x' = [x EXCEPT !.ready = @ \cup {k}]

Subscribe(s) ==
  /\ s \in Demanded \ x.sub
  /\ x' = [x EXCEPT !.sub = @ \cup {s}]

Enter(s) ==
  /\ s \in x.sub \ Seen /\ Outcome(s) # Pending
  /\ x' = [x EXCEPT !.obs = [q \in Seen \cup {s} |->
                                     IF q = s THEN <<Bound(s), Outcome(s)>> ELSE x.obs[q]],
                     !.stack = Append(@, s)]

Return == /\ ~Idle
          /\ x' = [x EXCEPT !.stack = SubSeq(@, 1, Len(@) - 1)]

Next == Root \/ Receive \/ Latch \/ RejectNext \/ EOF \/ Return
        \/ (\E r \in Readers : Demand(r))
        \/ (\E k \in 1..Items : Ready(k))
        \/ (\E s \in Sites : Subscribe(s) \/ Enter(s))
Spec == Init /\ [][Next]_x

MinCursor(r) == IF x.calls[r] <= x.len THEN x.calls[r] ELSE x.len

\* @ref LLP 0130#b9
Storage ==
  /\ x.ready \subseteq 1..x.received
  /\ IF x.closed
     THEN /\ x.received = Items /\ x.len = x.cut
          /\ x.cut = Max(T, Max(x.atLatch[1], x.atLatch[2]))
          /\ x.rejected \in Items..x.cut
          /\ x.cut <= Max(T, Max(x.calls["A"], x.calls["B"]))
     ELSE x.len = Max(x.received, Max(x.calls["A"], x.calls["B"]))
  /\ \A r \in Readers :
        x.cursor[r] = IF x.closed THEN MinCursor(r) ELSE x.calls[r]

\* @ref LLP 0130#b9
Observations ==
  /\ Seen \subseteq x.sub /\ x.sub \subseteq Demanded
  /\ \A s \in Seen :
       LET k == s[2] IN
       x.obs[s] = IF k <= Items THEN <<k, Item(k)>>
                  ELSE IF k <= x.cut THEN <<k, Reject>>
                  ELSE <<s, Done>>

Witness == /\ Items = 1 /\ x.calls["A"] = 3 /\ x.calls["B"] = (IF WitnessKind = "nested" THEN 3 ELSE 2)
           /\ Seen = Demanded /\ x.eof /\ Idle

\* @ref LLP 0130#b10
ExcludeWitness ==
  IF ~Witness THEN TRUE
  ELSE CASE WitnessKind = "early" ->
              ~(x.atLatch = <<3,0>> /\ x.obs[<<"A",3>>] = <<3, Reject>>)
         [] WitnessKind = "late" ->
              ~(x.atLatch = <<0,0>> /\ x.obs[<<"A",3>>] = <<<<"A",3>>, Done>>)
         [] WitnessKind = "nested" ->
              ~(x.atLatch = <<3,0>> /\ x.nested
                /\ x.obs[<<"B",3>>] = <<3, Reject>>)
         [] OTHER -> TRUE
====
