---- MODULE FlightOrderedCompletion ----
EXTENDS Naturals, Sequences, FiniteSets, FlightRowReady

CONSTANTS Width, Budget, Fault
VARIABLES cursor, complete, view, effects, calls, observed, ended
vars == <<cursor, complete, view, effects, calls, observed, ended>>

Sites == {"start", "handle", "inlineBytes", "itemBody", "blobBytes", "blobInput",
          "following", "close", "returnBody", "returnBytes", "returnInput"}
VARIABLE plan
all == <<plan, vars>>
Iterator == plan[1]
Early == plan[2]
Frames ==
  LET head == IF Fault = "placement" THEN <<"start", "handle", "itemBody", "inlineBytes">>
                                   ELSE <<"start", "handle", "inlineBytes", "itemBody">>
      blob == <<"blobBytes", "blobInput">>
      rest == IF Iterator THEN <<"following", "returnBody", "close">>
                           ELSE <<"following", "close">>
      result == IF Iterator THEN <<"returnBytes", "returnInput">> ELSE <<>>
  IN IF Early THEN head \o blob \o rest \o result ELSE head \o rest \o blob \o result
Graph == [r \in Sites |->
  CASE r = "handle" -> {"start"}
    [] r = "itemBody" -> {"start", "inlineBytes", "blobInput"}
    [] r = "blobInput" -> {"blobBytes"}
    [] r = "close" /\ Iterator -> {"start", "returnBody"}
    [] (r = "following" \/ (r = "close" /\ ~Iterator)) -> {"start"}
    [] r = "returnBody" -> {"returnInput"}
    [] r = "returnInput" -> {"returnBytes"}
    [] OTHER -> {}]
Expected == <<"itemBody", "following", "close">>
Result(i) == IF i <= 3 THEN Expected[i] ELSE "extra"
Init ==
  /\ plan \in BOOLEAN \X BOOLEAN
  /\ cursor = 0 /\ complete = {} /\ view = EmptyView(Sites)
  /\ effects = <<>> /\ calls = 0 /\ observed = [i \in 1..5 |-> "pending"]
  /\ ended = FALSE

\* Symbolic offsets: following is an ordinary length frame. When Width is
\* zero, completion also needs the first input token of the following frame.
Length(i) == IF Frames[i] = "following" THEN Width + 1 ELSE 1
Offset(i) == IF i = 0 THEN 0 ELSE
  LET RECURSIVE Sum(_)
      Sum(j) == IF j = 0 THEN 0 ELSE Sum(j - 1) + Length(j)
  IN Sum(i)
Through(i) == Offset(i) +
  (IF Frames[i] = "following" /\ Width = 0 /\ Fault # "empty" THEN 1 ELSE 0)
Completed(n) == {Frames[i] : i \in {j \in 1..Len(Frames) : Through(j) <= n}}
Receive ==
  /\ ~ended
  /\ \E n \in (cursor + 1)..Offset(Len(Frames)):
        /\ Budget = 0 \/ n - cursor <= Budget
        /\ cursor' = n /\ complete' = Completed(n)
  /\ UNCHANGED <<view, effects, calls, observed, ended>>

Commit ==
  /\ \E r \in Sites:
        /\ IF Fault = "debt" THEN r \in complete \ view.ready
           ELSE CanCommit(view, complete, Graph, r)
        /\ view' = Install(view, r, r)
  /\ UNCHANGED <<cursor, complete, effects, calls, observed, ended>>

Min3(i) == IF i < 3 THEN i ELSE 3
RangeWord(word) == {word[i] : i \in 1..Len(word)}

Publish ==
  /\ ~Iterator /\ Len(effects) < 3
  /\ \E i \in 1..3:
        /\ Expected[i] \in view.ready
        /\ IF Fault = "bypass" THEN Expected[i] \notin RangeWord(effects)
           ELSE i = Len(effects) + 1
        /\ effects' = Append(effects, Expected[i])
  /\ UNCHANGED <<cursor, complete, view, calls, observed, ended>>

Call ==
  /\ "handle" \in view.ready
  /\ calls < 5 /\ calls' = calls + 1
  /\ IF Iterator \/ calls = 0 THEN TRUE ELSE observed[calls] # "pending"
  /\ UNCHANGED <<cursor, complete, view, effects, observed, ended>>

Settle ==
  /\ \E i \in 1..calls:
        /\ observed[i] = "pending"
        /\ IF Iterator THEN
              IF i <= 3 THEN Expected[i] \in view.ready ELSE "close" \in complete
           ELSE Len(effects) >= Min3(i)
        /\ observed' = [observed EXCEPT ![i] =
              IF Fault = "slot" /\ Iterator /\ i = 2 THEN "itemBody" ELSE Result(i)]
  /\ UNCHANGED <<cursor, complete, view, effects, calls, ended>>

End ==
  /\ ~ended /\ cursor = Offset(Len(Frames))
  /\ ended' = TRUE
  /\ UNCHANGED <<cursor, complete, view, effects, calls, observed>>

Next == (Receive \/ Commit \/ Publish \/ Call \/ Settle \/ End) /\ UNCHANGED plan
Spec == Init /\ [][Next]_all /\ WF_all(Next)

\* Derive the producer cuts by role, independently of the parser's
\* Frames, Length and Offset. The empty direct item borrows one token
\* of lookahead without shifting any later boundary.
LastByte == Width + (IF plan[1] THEN 11 ELSE 8)
Boundary(r) ==
  LET direct == Width + (IF plan[2] THEN 7 ELSE 5)
      close == direct + (IF plan[1] THEN 2 ELSE 1)
      blob == IF plan[2] THEN 5 ELSE close + 1
  IN CASE r = "start" -> 1
       [] r = "handle" -> 2
       [] r = "inlineBytes" -> 3
       [] r = "itemBody" -> 4
       [] r = "blobBytes" -> blob
       [] r = "blobInput" -> blob + 1
       [] r = "following" -> direct + (IF Width = 0 THEN 1 ELSE 0)
       [] r = "close" -> close
       [] ~plan[1] -> LastByte + 1
       [] r = "returnBody" -> direct + 1
       [] r = "returnBytes" -> LastByte - 1
       [] OTHER -> LastByte

MayCut(n) == cursor < n /\ n <= LastByte /\ (Budget = 0 \/ n <= cursor + Budget)

\* Receipt, commit, publication, reservation, settlement and EOF each
\* stand for a separate step even when the resulting snapshots coincide.
SingleStep ==
  /\ UNCHANGED plan
  /\ (cursor' # cursor => MayCut(cursor') /\ UNCHANGED <<view, effects, calls, observed, ended>>)
  /\ (cursor' = cursor => UNCHANGED complete)
  /\ (view' # view => UNCHANGED <<effects, calls, observed, ended>>)
  /\ Cardinality(view'.ready \ view.ready) <= 1
  /\ (effects' # effects => UNCHANGED <<calls, observed, ended>>)
  /\ (calls' # calls => UNCHANGED <<observed, ended>>)
  /\ Cardinality({i \in 1..5 : observed'[i] # observed[i]}) <= 1
  /\ (observed' # observed => UNCHANGED ended)
  /\ (ended => ended')

InitialCompletion(choice) ==
  /\ plan' = choice /\ cursor' = 0 /\ complete' = {} /\ ended' = FALSE
  /\ view' = [ready |-> {}, value |-> [r \in Sites |-> <<>>]]
  /\ effects' = <<>> /\ calls' = 0 /\ observed' = [i \in 1..5 |-> "pending"]

(* @ref LLP 0101#b1 @invariant INV-ORDEREDFRAME *)
Framed ==
  /\ (Init => plan \in BOOLEAN \X BOOLEAN /\ ENABLED (UNCHANGED all /\ InitialCompletion(plan)))
  /\ \A it, early \in BOOLEAN : ENABLED (InitialCompletion(<<it, early>>) /\ Init')
  /\ cursor \in 0..LastByte
  /\ complete = {r \in Sites : Boundary(r) <= cursor}
  /\ (ended => cursor = LastByte)
  /\ ~ENABLED (Next /\ ~SingleStep)
  /\ (ENABLED (Next /\ ended' # ended)) = (~ended /\ cursor = LastByte)
  /\ \A n \in (cursor+1)..LastByte: MayCut(n) => ENABLED (Next /\ cursor' = n)

(* @ref LLP 0101#b1 @invariant INV-ORDEREDPLACEMENT *)
ProducerOrder ==
  /\ "handle" \in complete => "start" \in complete
  /\ "itemBody" \in complete => "inlineBytes" \in complete
  /\ "blobInput" \in complete => "blobBytes" \in complete
  /\ "returnInput" \in complete => "returnBytes" \in complete
  /\ Iterator /\ "close" \in complete => "returnBody" \in complete

\* Test readiness from the producer roles, independently of the graph
\* passed to CanCommit. Each lookup needs its own immediate writers.
WritersReady(r) ==
  /\ r \in complete
  /\ (r \in {"handle", "itemBody", "following", "close"} => "start" \in view.ready)
  /\ (r = "itemBody" => {"inlineBytes", "blobInput"} \subseteq view.ready)
  /\ (r = "blobInput" => "blobBytes" \in view.ready)
  /\ (r = "close" /\ Iterator => "returnBody" \in view.ready)
  /\ (r = "returnBody" => "returnInput" \in view.ready)
  /\ (r = "returnInput" => "returnBytes" \in view.ready)

(* @ref LLP 0101#b1 @invariant INV-ORDEREDWRITER *)
Writers ==
  /\ \A r \in view.ready: WritersReady(r) /\ view.value[r] = r
  /\ \A r \in complete \ view.ready:
       (ENABLED (Next /\ r \in view'.ready)) = WritersReady(r)
  /\ ~ENABLED (Next /\ ~(view.ready \subseteq view'.ready))

\* Authored ordinals are independent of the implementation's effect
\* vector. Extra reads after close have no explicit return payload.
Ordinal(i) ==
  CASE i = 1 -> "itemBody"
    [] i = 2 -> "following"
    [] i = 3 -> "close"
    [] OTHER -> "extra"

(* @ref LLP 0101#b2 @invariant INV-ORDEREDPUBLICATION *)
StreamPrefix ==
  /\ Len(effects) <= 3
  /\ \A i \in 1..Len(effects):
       ~plan[1] /\ effects[i] = Ordinal(i) /\ effects[i] \in view.ready
  /\ ~ENABLED (Next /\ effects' # effects /\
               effects' # Append(effects, Ordinal(Len(effects) + 1)))
  /\ (ENABLED (Next /\ effects' # effects)) =
       (~plan[1] /\ Len(effects) < 3 /\ Ordinal(Len(effects) + 1) \in view.ready)

Readable(i) ==
  /\ i <= calls
  /\ IF plan[1] THEN
       IF i > 3 THEN "close" \in complete ELSE Ordinal(i) \in view.ready
     ELSE Len(effects) >= (IF i < 3 THEN i ELSE 3)

(* @ref LLP 0101#b3 @invariant INV-ORDEREDSLOT *)
Slots ==
  /\ calls \in 0..5
  /\ (calls > 0 => "handle" \in view.ready)
  /\ (ENABLED (Next /\ calls' = calls + 1)) =
       ("handle" \in view.ready /\ calls < 5 /\
         (plan[1] \/ calls = 0 \/ observed[calls] # "pending"))
  /\ ~ENABLED (Next /\ (calls' \notin calls..(calls + 1) \/
               \E i \in 1..5: observed[i] # "pending" /\ observed'[i] # observed[i]))
  /\ \A i \in 1..5:
       IF observed[i] = "pending"
       THEN (ENABLED (Next /\ observed'[i] # "pending")) = Readable(i)
       ELSE Readable(i) /\ observed[i] = Ordinal(i)

\* @ref LLP 0101#b4
Drains == <>(ended /\ \A i \in 1..5: observed[i] # "pending")
====
