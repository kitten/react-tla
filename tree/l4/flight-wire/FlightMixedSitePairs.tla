----------------------- MODULE FlightMixedSitePairs -------------------------
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS Profiles, Fault, FairService
VARIABLES profile, sites, kinds, s, events
Ids == 1..2
Range(xs) == {xs[j] : j \in 1..Len(xs)}

vars == <<profile, sites, kinds, s, events>>

(* Zero marks a definition/writer row. A positive row releases an ordinal.
   The final row of each lane is C. Root grant is the initial boundary. *)
LanesFor(p) == CASE p = "x-main" -> <<<<0,1,2,0,0,3>>, <<1,0,2>>>>
           [] p = "x-alt" -> <<<<0,1,2>>, <<0,0,1>>, <<1,2>>>>
           [] p = "X-main" -> <<<<1,0,2>>, <<1,0,2>>>>
           [] p = "X-alt" -> <<<<1,2,0,3>>, <<1>>>>
Lanes == LanesFor(profile)
Handles == 1..Len(Lanes)
ProgramFor(p) == CASE p = "x-main" -> <<<<1,1>>,<<1,2>>,<<1,3>>,<<1,4>>,<<2,1>>,<<2,2>>,<<2,3>>>>
             [] p = "x-alt" -> <<<<1,1>>,<<1,2>>,<<1,3>>,<<2,1>>,<<2,2>>,<<3,1>>,<<3,2>>>>
             [] p = "X-main" -> <<<<1,1>>,<<1,2>>,<<1,3>>,<<1,1>>,<<1,2>>,<<1,3>>,<<1,1>>,<<2,1>>,<<2,2>>,<<2,3>>>>
             [] p = "X-alt" -> <<<<1,1>>,<<1,2>>,<<1,3>>,<<1,4>>,<<1,1>>,<<2,1>>,<<2,2>>>>
Program == ProgramFor(profile)
Terminal(h) == Lanes[h][Len(Lanes[h])]
Closed(h) == s.pos[h] = Len(Lanes[h])
Target(i) == s.keys[sites[i]]
Issued(i) == sites[i] <= Len(s.keys)
Direct(i) == kinds[i] = "direct"
Ready(key) == IF key[1] = 0 THEN TRUE
              ELSE LET h == key[1]
                   IN Closed(h) \/ \E r \in 1..s.pos[h] : Lanes[h][r] = key[2]

Idle == 0
Scheduled == 1
Waiting == 2
Queued == 3
Served == 4

Init ==
  \E p \in Profiles :
    LET js == 1..Len(ProgramFor(p))
    IN /\ profile = p
       /\ sites \in {pair \in js \X js : pair[1] <= pair[2]}
       /\ kinds \in {"direct", "native"} \X {"direct", "native"}
       /\ s = [pos |-> [h \in 1..Len(LanesFor(p)) |-> 0], lock |-> 0, eof |-> FALSE,
                keys |-> <<>>, jobs |-> <<Idle, Idle>>, listeners |-> <<>>, queue |-> <<>>]
       /\ events = <<>>

Fixed == UNCHANGED <<profile, sites, kinds>>
Issue ==
  /\ Len(s.keys) < Len(Program)
  /\ LET j == Len(s.keys) + 1
         key == Program[j]
         h == key[1]
         retained == ~Closed(h) \/ key[2] <= Terminal(h)
                     \/ (Fault # "selection" /\ \E k \in 1..Len(s.keys) : s.keys[k] = key)
     IN s' = [s EXCEPT !.keys = Append(@, IF retained THEN key ELSE <<0,j>>)]
  /\ events' = <<>>
  /\ Fixed

DirectEvents(i) == <<i, -i, 0>>
Attach(i, t) ==
  IF ~Ready(Target(i))
  THEN /\ s' = [t EXCEPT !.jobs[i] = Waiting, !.listeners = Append(@, i)]
       /\ events' = <<>>
  ELSE IF Direct(i)
       THEN /\ s' = [t EXCEPT !.jobs[i] = Served]
            /\ events' = DirectEvents(i)
       ELSE /\ s' = [t EXCEPT !.jobs[i] = Queued, !.queue = Append(@, i)]
            /\ events' = <<>>

Register(i) ==
  /\ Issued(i) /\ s.jobs[i] = Idle
  /\ IF Direct(i) THEN Attach(i, s)
     ELSE /\ s' = [s EXCEPT !.jobs[i] = Scheduled, !.queue = Append(@, -i)]
          /\ events' = <<>>
  /\ Fixed

Service ==
  /\ Len(s.queue) > 0
  /\ LET entry == Head(s.queue)
         t == [s EXCEPT !.queue = Tail(@)]
     IN IF entry < 0 THEN Attach(-entry, t)
        ELSE /\ s' = [t EXCEPT !.jobs[entry] = Served]
             /\ events' = IF Fault = "delivery" THEN <<>> ELSE <<entry>>
  /\ Fixed

Release(h) == Lanes[h][s.pos[h] + 1]
Closing(h) == s.pos[h] + 1 = Len(Lanes[h])
Wakes(h, i) ==
  LET key == Target(i)
      k == Release(h)
  IN key[1] = h /\ k > 0 /\ (key[2] = k \/ (Closing(h) /\ key[2] > k))

RECURSIVE InlineEvents(_)
InlineEvents(ids) ==
  IF Len(ids) = 0 THEN <<>>
  ELSE DirectEvents(Head(ids)) \o InlineEvents(Tail(ids))

Row(h) ==
  /\ h \in Handles /\ ~Closed(h) /\ s.lock \in {0, h}
  /\ LET pending == SelectSeq(s.listeners, LAMBDA i : Wakes(h, i))
         wake == IF Fault # "order" /\ Len(pending) = 2
                    /\ Target(pending[1])[2] > Target(pending[2])[2]
                 THEN <<pending[2], pending[1]>> ELSE pending
         directs == SelectSeq(wake, LAMBDA i : Direct(i))
         natives == SelectSeq(wake, LAMBDA i : ~Direct(i))
     IN /\ s' = [s EXCEPT !.pos[h] = @ + 1,
                    !.lock = IF Release(h) = 0 THEN h ELSE 0,
                    !.listeners = SelectSeq(@, LAMBDA i : ~Wakes(h, i)),
                    !.queue = @ \o natives,
                    !.jobs = [i \in Ids |-> IF i \in Range(directs) THEN Served
                               ELSE IF i \in Range(natives) THEN Queued ELSE s.jobs[i]]]
        /\ events' = InlineEvents(directs)
  /\ Fixed

End ==
  /\ ~s.eof /\ \A h \in Handles : Closed(h)
  /\ s' = [s EXCEPT !.eof = TRUE]
  /\ events' = <<>>
  /\ Fixed

Next == Issue \/ (\E i \in Ids : Register(i)) \/ Service
        \/ (\E h \in 1..3 : Row(h)) \/ End

Spec == Init /\ [][Next]_vars
  /\ WF_vars(Issue) /\ WF_vars(End)
  /\ (\A i \in Ids : WF_vars(Register(i)))
  /\ (\A h \in 1..3 : WF_vars(Row(h)))
  /\ (IF FairService THEN WF_vars(Service) ELSE TRUE)

(* Independent selection oracle uses the frozen high-water mark. *)
Frozen(h) ==
  LET ordinals == {Terminal(h)} \cup {s.keys[j][2] :
                          j \in {k \in 1..Len(s.keys) : s.keys[k][1] = h}}
  IN CHOOSE k \in ordinals : \A n \in ordinals : k >= n
SelectionStep ==
  IF Len(s'.keys) = Len(s.keys) + 1
  THEN LET j == Len(s'.keys)
           key == Program[j]
       IN s'.keys = Append(s.keys,
                    IF Closed(key[1]) /\ key[2] > Frozen(key[1]) THEN <<0,j>> ELSE key)
  ELSE s'.keys = s.keys

\* @ref LLP 0253#b1
Selection == [][SelectionStep]_vars

(* The oracle enumerates the released interval, then the old listener list.
   In particular, it does not sort the operational wake list. *)
RECURSIVE OrdinalListeners(_, _, _)
OrdinalListeners(h, k, last) ==
  IF k > last THEN <<>>
  ELSE SelectSeq(s.listeners, LAMBDA i : Target(i) = <<h,k>>)
       \o OrdinalListeners(h, k + 1, last)

OrderStep ==
  \A h \in Handles :
    IF s'.pos[h] > s.pos[h]
    THEN LET k == Release(h)
             wake == IF k = 0 THEN <<>>
                     ELSE OrdinalListeners(h, k, IF Closing(h) THEN Frozen(h) ELSE k)
             d == SelectSeq(wake, LAMBDA i : Direct(i))
             n == SelectSeq(wake, LAMBDA i : ~Direct(i))
         IN /\ events' = InlineEvents(d)
            /\ s'.queue = s.queue \o n
            /\ s'.listeners = SelectSeq(s.listeners, LAMBDA i : i \notin Range(wake))
    ELSE TRUE

\* @ref LLP 0253#b2
Order == [][OrderStep]_vars

\* @ref LLP 0253#b2
JobState ==
  /\ Len(s.queue \o s.listeners) = Cardinality(Range(s.queue \o s.listeners))
  /\ \A i \in Ids :
       /\ s.jobs[i] \in Idle..Served
       /\ (s.jobs[i] # Idle) => Issued(i)
       /\ (i \in Range(s.listeners)) <=> (s.jobs[i] = Waiting)
       /\ (-i \in Range(s.queue)) <=> (s.jobs[i] = Scheduled)
       /\ (i \in Range(s.queue)) <=> (s.jobs[i] = Queued)
       /\ (s.jobs[i] = Waiting) => ~Ready(Target(i))
       /\ (s.jobs[i] >= Queued) => Ready(Target(i))
       /\ Direct(i) => s.jobs[i] \notin {Scheduled, Queued}

(* At attachment time readiness is read from the pre-state. A scheduled
   adoption reaches the cell only by consuming its own FIFO head. *)
RouteStep(i) ==
  LET old == s.jobs[i]
      new == s'.jobs[i]
  IN IF old = new THEN TRUE
     ELSE CASE old = Idle /\ ~Direct(i) -> new = Scheduled
                                               /\ s'.queue = Append(s.queue, -i)
            [] old \in {Idle, Scheduled} ->
                 /\ IF Ready(Target(i))
                    THEN new = (IF Direct(i) THEN Served ELSE Queued)
                    ELSE new = Waiting /\ s'.listeners = Append(s.listeners, i)
                 /\ IF old = Scheduled
                     THEN /\ Len(s.queue) > 0 /\ Head(s.queue) = -i
                          /\ s'.queue = IF new = Queued THEN Append(Tail(s.queue), i)
                                         ELSE Tail(s.queue)
                     ELSE s'.queue = s.queue
            [] old = Waiting -> /\ s'.pos # s.pos
                                /\ new = (IF Direct(i) THEN Served ELSE Queued)
            [] OTHER -> old = Queued /\ new = Served

DeliveryStep ==
  /\ \A i \in Ids :
       LET delivered == {j \in 1..Len(events') : events'[j] = i}
       IN /\ RouteStep(i) /\ s'.jobs[i] >= s.jobs[i]
          /\ Cardinality(delivered) = (IF s.jobs[i] # Served /\ s'.jobs[i] = Served THEN 1 ELSE 0)
          /\ \A j \in delivered :
               IF Direct(i) THEN SubSeq(events', j, j + 2) = <<i,-i,0>>
               ELSE /\ Len(s.queue) > 0 /\ Head(s.queue) = i
                    /\ s'.pos = s.pos /\ s'.queue = Tail(s.queue)
  /\ Len(events') = Cardinality(Range(SelectSeq(events', LAMBDA i : i > 0)))
                    + 2 * Cardinality(Range(SelectSeq(events', LAMBDA i : i > 0 /\ Direct(i))))

\* @ref LLP 0253#b2
Delivery == [][DeliveryStep]_vars

\* @ref LLP 0253#b3
Complete == <>(s.eof /\ Len(s.keys) = Len(Program) /\ s.jobs = <<Served,Served>>)
=============================================================================
