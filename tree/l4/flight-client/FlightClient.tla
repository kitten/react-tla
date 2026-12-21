---- MODULE FlightClient ----
\* @ref LLP 0092
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js
\* packages/react-client/src/ReactFlightClient.js
EXTENDS FlightClientContract
CONSTANT MaxPieces
ASSUME MaxPieces \in Nat /\ MaxPieces >= 2
VARIABLES stages, buffered, pieces, bufferRows

WorkInit == /\ Init
            /\ stages = [i \in Slots |-> IF i = 0 THEN "pending" ELSE "absent"]
            /\ buffered = Empty /\ pieces = 0 /\ bufferRows = Initial.rows

Framing == UNCHANGED <<buffered, pieces, bufferRows>>
Silent == UNCHANGED <<client, events, stages>>
Prefix(r) ==
  /\ ~client.closed /\ buffered = Empty /\ r \in Rows /\ client.rows[r.slot] = Empty
  /\ buffered' = r /\ pieces' = 1 /\ bufferRows' = client.rows /\ Silent
Continue ==
  /\ ~client.closed /\ buffered # Empty /\ pieces < MaxPieces - 1
  /\ buffered' = buffered /\ pieces' = pieces + 1 /\ UNCHANGED bufferRows /\ Silent

Ticks == events < MaxEvents /\ events' = events + 1
\* The finite raw-token projection retains the escape marker and reference ID.
Token(r) == IF r.kind = "escaped" THEN <<r.kind, <<"$", r.value>>, r.ref>>
            ELSE <<r.kind, r.value, r.ref>>
Parse(tok) ==
  CASE tok[1] = "reference" -> Result("fulfilled", "", tok[3])
    [] tok[1] = "escaped" -> Result("fulfilled", tok[2][2], 0)
    [] tok[1] = "error" -> Result("rejected", tok[2], 0)
    [] OTHER -> Result("fulfilled", tok[2], 0)
IsError(r) == r.kind = "error"
Stage(r) == IF IsError(r) THEN "rejected" ELSE "fulfilled"
Populate(st, r) ==
  IF r.kind = "reference" /\ st[r.ref] = "absent"
  THEN [st EXCEPT ![r.ref] = IF client.closed THEN "rejected" ELSE "pending"]
  ELSE st
FinishRow(r) ==
  LET i == r.slot IN
  /\ ~client.closed /\ r \in Rows /\ client.rows[i] = Empty /\ Ticks
  /\ IF IsError(r) \/ i \in client.reads
     THEN /\ stages' = Populate([stages EXCEPT ![i] = Stage(r)], r)
          /\ client' = [client EXCEPT !.rows[i] = r,
                        !.results[i] = IF i \in client.reads THEN Parse(Token(r)) ELSE @]
     ELSE /\ stages' = [stages EXCEPT ![i] = "resolved_model"]
          /\ client' = [client EXCEPT !.rows[i] = r]
ResetFraming == /\ buffered' = Empty /\ pieces' = 0 /\ bufferRows' = Initial.rows
BinaryLast ==
  /\ buffered # Empty /\ FinishRow(buffered)
  /\ ResetFraming
StringRow(r) ==
  /\ buffered = Empty /\ FinishRow(r) /\ Framing

Observe(i) ==
  LET r == client.rows[i] IN
  /\ i \notin client.reads /\ Visible(client,i) /\ Ticks /\ Framing
  /\ IF r # Empty
     THEN /\ stages' = Populate([stages EXCEPT ![i] = Stage(r)],r)
          /\ client' = [client EXCEPT !.reads = @ \cup {i}, !.results[i] = Parse(Token(r))]
     ELSE /\ UNCHANGED stages
          /\ client' = [client EXCEPT !.reads = @ \cup {i},
                        !.results[i] = IF stages[i] = "rejected" THEN Missing ELSE Waiting]
Close ==
  /\ ~client.closed /\ Ticks
  /\ ResetFraming
  /\ stages' = [i \in Slots |-> IF stages[i] = "pending" THEN "rejected" ELSE stages[i]]
  /\ client' = [client EXCEPT !.closed = TRUE,
                !.results = [i \in Slots |->
                  IF i \in client.reads /\ stages[i] = "pending" THEN Missing ELSE @[i]]]

WorkNext ==
  \/ Continue \/ BinaryLast \/ Close
  \/ \E i \in Slots : Observe(i)
  \/ \E r \in Rows : Prefix(r) \/ StringRow(r)
WorkSpec == WorkInit /\ [][WorkNext]_<<client,events,stages,buffered,pieces,bufferRows>>

\* @ref LLP 0092#b2
FramingSafety ==
  /\ pieces \in 0..(MaxPieces - 1)
  /\ (buffered = Empty) = (pieces = 0)
  /\ buffered # Empty =>
       /\ ~client.closed /\ client.rows[buffered.slot] = Empty
       /\ client.rows = bufferRows

\* @ref LLP 0092#b3
Lifecycle ==
  \A i \in Slots :
    LET r == client.rows[i] IN
    stages[i] =
      IF r # Empty THEN IF IsError(r) \/ i \in client.reads THEN Stage(r) ELSE "resolved_model"
      ELSE IF Visible(client,i) THEN IF client.closed THEN "rejected" ELSE "pending"
      ELSE "absent"

\* @ref LLP 0092#b4
PublicRefinement ==
  /\ Spec
  /\ [][ IF events' = events
         THEN /\ UNCHANGED <<client, stages>>
              /\ pieces' = 1 + pieces
              /\ IF buffered = Empty THEN buffered' \in Rows ELSE buffered' = buffered
         ELSE IF buffered = Empty \/ client'.reads # client.reads THEN Framing
              ELSE ResetFraming /\ (client'.closed \/ client'.rows[buffered.slot] = buffered)
       ]_<<client, events, stages, buffered, pieces, bufferRows>>

\* @ref LLP 0092#b4
WorkAvailability ==
  LET room == events < MaxEvents IN
  /\ (ENABLED (Close /\ WorkNext /\ client'.closed)) = (room /\ Offered(End))
  /\ \A i \in Slots : (ENABLED (Observe(i) /\ WorkNext /\ i \in client'.reads)) = (room /\ Offered(Read(i)))
  /\ (ENABLED (BinaryLast /\ WorkNext /\ client'.rows[buffered.slot] = buffered)) =
       (room /\ buffered # Empty /\ Offered(Deliver(buffered)))
  /\ (ENABLED (Continue /\ WorkNext /\ pieces' = 1 + pieces)) = (buffered # Empty /\ pieces < MaxPieces - 1)
  /\ \A r \in Rows :
       LET open == buffered = Empty /\ Offered(Deliver(r))
       IN /\ (ENABLED (StringRow(r) /\ WorkNext /\ client'.rows[r.slot] = r)) = (room /\ open)
          /\ (ENABLED (Prefix(r) /\ WorkNext /\ buffered' = r /\ pieces' = 1)) = open
====
