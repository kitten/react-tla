-------------------------- MODULE FlightLifecycle --------------------------
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Tasks, Streams, Items, Fault
ASSUME /\ Tasks \cap Streams = {}
       /\ Items \in Nat

Channels == Tasks \cup Streams
Last(c) == IF c \in Tasks THEN 1 ELSE Items + 1
Modes(c) == IF c \in Tasks THEN {"ok", "failed", "aborted"}
                            ELSE {"ok", "failed"}
Sites == UNION {{<<c, i>> : i \in 1..Last(c)} : c \in Channels}
Event(c, i, m) == <<c, i, IF i = Last(c) THEN m ELSE "item">>
For(q, c) == SelectSeq(q, LAMBDA e: e[1] = c)
Entries(q) == {q[i] : i \in 1..Len(q)}

VARIABLES cert, made, pub, recv, grant, closed, effect, cut, reads, waiting, answer
vars == <<cert, made, pub, recv, grant, closed, effect, cut, reads, waiting, answer>>

Init ==
  /\ cert \in [Channels -> UNION {Modes(c) : c \in Channels}]
  /\ \A c \in Channels: cert[c] \in Modes(c)
  /\ made = [c \in Channels |-> 0]
  /\ pub = <<>>
  /\ recv = <<>>
  /\ grant = [c \in Channels |-> 0]
  /\ closed = FALSE
  /\ effect = [c \in Streams |-> 0]
  /\ cut = {}
  /\ reads = [c \in Channels |-> <<>>]
  /\ waiting = {}
  /\ answer = [c \in Channels |-> "none"]

Produce(c) ==
  /\ made[c] < Last(c)
  /\ made' = [made EXCEPT ![c] = @ + 1]
  /\ UNCHANGED <<cert, pub, recv, grant, closed, effect, cut, reads, waiting, answer>>

Publish(c) ==
  LET i == Len(For(pub, c)) + 1
      other == CHOOSE d \in Channels: d # c
  IN /\ i <= made[c]
     /\ pub' = Append(pub, IF Fault = "foreign" /\ i = 1
                             /\ Channels \ {c} # {}
                           THEN Event(other, i, cert[c])
                           ELSE Event(c, i, cert[c]))
     /\ UNCHANGED <<cert, made, recv, grant, closed, effect, cut, reads, waiting, answer>>

Deliver ==
  /\ Len(recv) < Len(pub)
  /\ recv' = Append(recv, pub[IF Fault = "lifo" THEN Len(pub)
                              ELSE Len(recv) + 1])
  /\ UNCHANGED <<cert, made, pub, grant, closed, effect, cut, reads, waiting, answer>>

Close ==
  /\ ~closed
  /\ (Fault = "early close" \/
        (recv = pub /\ \A c \in Channels: Len(For(pub, c)) = Last(c)))
  /\ closed' = TRUE
  /\ effect' = IF Fault = "end applies" THEN [c \in Streams |-> Last(c)] ELSE effect
  /\ UNCHANGED <<cert, made, pub, recv, grant, cut, reads, waiting, answer>>

Grant(c) ==
  /\ grant[c] < Len(For(recv, c))
  /\ grant' = [grant EXCEPT ![c] = @ + 1]
  /\ UNCHANGED <<cert, made, pub, recv, closed, effect, cut, reads, waiting, answer>>

Apply(c) ==
  /\ effect[c] < grant[c]
  /\ effect' = [effect EXCEPT ![c] = @ + 1]
  /\ UNCHANGED <<cert, made, pub, recv, grant, closed, cut, reads, waiting, answer>>

Local(c) == IF effect[c] = Last(c) THEN For(recv, c)[Last(c)][3] ELSE "open"
MinItem(c) == IF effect[c] < Items THEN effect[c] ELSE Items
Available(c) == Len(reads[c]) < MinItem(c)
Discard(c) == c \in cut \/ Local(c) = "failed"

Owed(c) ==
  /\ c \in waiting
  /\ IF c \in Tasks THEN grant[c] > 0
                       ELSE Available(c) \/ Local(c) # "open"

Cancel(c) ==
  /\ Local(c) = "ok"
  /\ c \notin cut \cup waiting
  /\ Available(c)
  /\ cut' = cut \cup {c}
  /\ UNCHANGED <<cert, made, pub, recv, grant, closed, effect, reads, waiting, answer>>

Demand(c) ==
  /\ c \notin waiting
  /\ answer[c] \in {"none", "item"}
  /\ waiting' = waiting \cup {c}
  /\ UNCHANGED <<cert, made, pub, recv, grant, closed, effect, cut, reads, answer>>

TaskAnswer(mode) == IF mode = "ok" THEN "value" ELSE "reject"

Serve(c) ==
  LET result == IF c \in Tasks
                  THEN IF grant[c] = 0 THEN "wait"
                       ELSE TaskAnswer(For(recv, c)[1][3])
                  ELSE IF Available(c) /\
                          (~Discard(c) \/ Fault = "drain discard") THEN "item"
                       ELSE IF Local(c) = "failed"
                         THEN IF Fault = "error as done" THEN "done" ELSE "reject"
                       ELSE IF Local(c) = "ok" \/ c \in cut THEN "done"
                       ELSE "wait"
  IN /\ c \in waiting
     /\ result # "wait"
     /\ waiting' = waiting \ {c}
     /\ answer' = [answer EXCEPT ![c] = result]
     /\ reads' = IF result = "item" THEN [reads EXCEPT ![c] = Append(@, For(recv, c)[Len(@) + 1])] ELSE reads
     /\ UNCHANGED <<cert, made, pub, recv, grant, closed, effect, cut>>

Next ==
  \/ \E c \in Channels: Produce(c) \/ Publish(c) \/ Grant(c) \/ Demand(c) \/ Serve(c)
  \/ \E c \in Streams: Apply(c) \/ Cancel(c)
  \/ Deliver
  \/ Close

Spec == Init /\ [][Next]_vars
Serviced == Spec /\ (\A c \in Channels: WF_vars(Grant(c)))
                 /\ (\A c \in Streams: WF_vars(Apply(c)))
                 /\ (Fault # "unserved" => (\A c \in Channels: WF_vars(Serve(c))))

(* @ref LLP 0108#b1
   @invariant INV-OWNER *)
Owned ==
  /\ ~ENABLED (Next /\ cert' # cert)
  /\ \A c \in Channels:
       LET q == For(pub, c)
       IN /\ (made[c] < Last(c) => ENABLED (Next /\ made'[c] = made[c] + 1))
          /\ (Len(q) < made[c] =>
               ENABLED (Next /\ pub' = Append(pub, Event(c, Len(q) + 1, cert[c]))))
          /\ Len(q) <= made[c]
          /\ \A i \in 1..Len(q): q[i] = Event(c, i, cert[c])
  /\ \A e \in Entries(pub): <<e[1], e[2]>> \in Sites

(* @ref LLP 0108#b2
   @invariant INV-DELIVERY *)
Delivered ==
  /\ (Len(recv) < Len(pub) =>
       ENABLED (Next /\ recv' = SubSeq(pub, 1, Len(recv) + 1)))
  /\ (~closed /\ recv = pub /\ (\A c \in Channels: Len(For(pub, c)) = Last(c)) =>
       ENABLED (Next /\ closed'))
  /\ \A c \in Channels:
       grant[c] < Len(For(recv, c)) =>
         ENABLED (Next /\ grant'[c] = grant[c] + 1)
  /\ Len(recv) <= Len(pub)
  /\ recv = SubSeq(pub, 1, Len(recv))
  /\ \A c \in Channels: grant[c] <= Len(For(recv, c))
  /\ closed => /\ recv = pub
               /\ \A c \in Channels: Len(For(recv, c)) = Last(c)

\* Each stage advances alone. Only service can change the answers and
\* reads, and a request turn adds or removes exactly one channel.
SingleTurn ==
  /\ UNCHANGED cert
  /\ IF waiting' # waiting
     THEN /\ UNCHANGED <<made, pub, recv, grant, closed, effect, cut>>
          /\ \E c \in Channels :
               IF c \in waiting
               THEN waiting' = waiting \ {c}
               ELSE waiting' = waiting \cup {c} /\ answer[c] \in {"none", "item"}
     ELSE IF made' # made
     THEN /\ UNCHANGED <<pub, recv, grant, closed, effect, cut>>
          /\ \E c \in Channels : made[c] < Last(c) /\ made' = [made EXCEPT ![c] = @ + 1]
     ELSE IF pub' # pub
     THEN /\ UNCHANGED <<recv, grant, closed, effect, cut>>
          /\ Len(pub') = Len(pub) + 1 /\ SubSeq(pub', 1, Len(pub)) = pub
     ELSE IF recv' # recv
     THEN /\ UNCHANGED <<grant, closed, effect, cut>>
          /\ Len(recv') = Len(recv) + 1
     ELSE IF grant' # grant
     THEN /\ UNCHANGED <<closed, effect, cut>>
          /\ \E c \in Channels : grant' = [grant EXCEPT ![c] = @ + 1]
     ELSE IF effect' # effect
     THEN /\ UNCHANGED <<closed, cut>>
          /\ \E c \in Streams : effect' = [effect EXCEPT ![c] = @ + 1]
     ELSE IF cut' # cut
     THEN /\ UNCHANGED closed
          /\ \E c \in Streams : cut' = cut \cup {c}
     ELSE ~closed /\ closed'

\* Service consumes one pending request. The retained answer alone cannot
\* distinguish successive item reads, so check the prefix change as well.
Settlement(c) ==
  IF c \in waiting \ waiting'
    THEN /\ Owed(c)
         /\ IF c \in Tasks
              THEN /\ answer'[c] = (IF cert[c] = "ok" THEN "value" ELSE "reject")
                   /\ reads'[c] = reads[c]
              ELSE IF answer'[c] = "item"
                THEN /\ Available(c)
                     /\ reads'[c] = Append(reads[c], Event(c, Len(reads[c]) + 1, cert[c]))
                ELSE /\ answer'[c] \in {"done", "reject"}
                     /\ reads'[c] = reads[c]
    ELSE /\ answer'[c] = answer[c]
         /\ reads'[c] = reads[c]

(* @ref LLP 0108#b3 @ref LLP 0108#b4
   @invariant INV-OBSERVATION *)
Observed ==
  /\ ~ENABLED (Next /\ (~SingleTurn \/ \E c \in Channels: ~Settlement(c)))
  /\ \A c \in Channels:
       /\ (ENABLED (Demand(c) /\ Next /\ c \in waiting' \ waiting)) =
            (c \notin waiting /\ answer[c] \in {"none", "item"})
       /\ Owed(c) = (c \in waiting /\
            IF c \in Tasks THEN grant[c] = 1
            ELSE Len(reads[c]) < effect[c] \/ effect[c] = Last(c))
       /\ (Owed(c) => ENABLED (Serve(c) /\ Next /\ c \notin waiting'))
  /\ \A c \in Streams:
       /\ (effect[c] < grant[c] =>
             ENABLED (Next /\ effect'[c] = effect[c] + 1))
       /\ (ENABLED (Next /\ c \in cut' \ cut)) =
            (Local(c) = "ok" /\ c \notin cut \cup waiting /\ Available(c))
  /\ \A c \in Tasks:
       answer[c] # "none" =>
         Len(For(recv, c)) = 1 /\ answer[c] = TaskAnswer(cert[c])
  /\ \A c \in Streams:
       /\ Len(reads[c]) <= MinItem(c)
       /\ \A i \in 1..Len(reads[c]): reads[c][i] = Event(c, i, cert[c])
       /\ effect[c] <= grant[c]
       /\ c \in cut => Local(c) = "ok"
       /\ answer[c] = "done" =>
            Local(c) = "ok" /\ (Len(reads[c]) = Items \/ c \in cut)
       /\ answer[c] = "reject" => Local(c) = "failed"

\* @ref LLP 0108#b3
DiscardFreezes ==
  [][\A c \in Streams: Discard(c) => reads'[c] = reads[c]]_vars

\* @ref LLP 0108#b2
CloseIsSilent ==
  [][closed' # closed =>
      UNCHANGED <<cert, made, pub, recv, grant, effect, cut, reads, waiting, answer>>]_vars

\* @ref LLP 0108#b4
OwedService == \A c \in Channels: Owed(c) ~> (c \notin waiting)

\* @ref LLP 0108#b4
PostCloseService ==
  \A c \in Channels: (closed /\ c \in waiting) ~> (c \notin waiting)

=============================================================================
