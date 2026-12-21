---- MODULE FlightClientContract ----
\* @ref LLP 0092
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js
\* packages/react-client/src/ReactFlightClient.js
EXTENDS Naturals
CONSTANTS MaxSlots, Values, Escaped, MaxEvents
ASSUME MaxSlots \in Nat /\ MaxSlots > 0 /\ MaxEvents \in Nat
ASSUME Values # {} /\ Escaped \subseteq Values
VARIABLES client, events

Slots == 0..(MaxSlots-1)
Row(kind, slot, value, ref) == [kind |-> kind, slot |-> slot, value |-> value, ref |-> ref]
Empty == Row("none", 0, "", 0)
Rows ==
  {Row(k,i,v,0) : k \in {"model","error"}, i \in Slots, v \in Values}
  \cup {Row("escaped",i,v,0) : i \in Slots, v \in Escaped}
  \cup {Row("reference",0,"",j) : j \in Slots \ {0}}
Event(kind, row, slot) == [kind |-> kind, row |-> row, slot |-> slot]
Deliver(r) == Event("row", r, 0)
Read(i) == Event("read", Empty, i)
End == Event("end", Empty, 0)
Result(kind, value, ref) == [kind |-> kind, value |-> value, ref |-> ref]
Waiting == Result("waiting", "", 0)
Missing == Result("missing", "", 0)
Decoded(r) ==
  CASE r.kind = "error" -> Result("rejected", r.value, 0)
    [] r.kind = "reference" -> Result("fulfilled", "", r.ref)
    [] OTHER -> Result("fulfilled", r.value, 0)

Initial == [closed |-> FALSE, rows |-> [i \in Slots |-> Empty],
            reads |-> {}, results |-> [i \in Slots |-> Waiting]]
Visible(s, i) == i = 0 \/ (s.results[0].kind = "fulfilled" /\ s.results[0].ref = i)
PendingResult(s, i) ==
  IF s.rows[i] # Empty THEN Decoded(s.rows[i])
  ELSE IF s.closed THEN Missing ELSE Waiting

Offer(s, e, t) ==
  CASE e.kind = "row" ->
    LET r == e.row IN
    /\ e = Deliver(r) /\ r \in Rows /\ ~s.closed /\ s.rows[r.slot] = Empty
    /\ t = [s EXCEPT !.rows[r.slot] = r,
            !.results[r.slot] = IF r.slot \in s.reads THEN Decoded(r) ELSE @]
  [] e.kind = "read" ->
    LET i == e.slot IN
    /\ e = Read(i) /\ i \in Slots /\ Visible(s,i) /\ i \notin s.reads
    /\ t = [s EXCEPT !.reads = @ \cup {i}, !.results[i] = PendingResult(s,i)]
  [] e = End ->
    /\ ~s.closed
    /\ t = [s EXCEPT !.closed = TRUE,
            !.results = [i \in Slots |->
              IF i \in s.reads /\ s.rows[i] = Empty THEN Missing ELSE @[i]]]
  [] OTHER -> FALSE

Alphabet == {End} \cup {Read(i) : i \in Slots} \cup {Deliver(r) : r \in Rows}
Init == client = Initial /\ events = 0
Next == /\ events < MaxEvents /\ events' = events + 1
        /\ \E e \in Alphabet : Offer(client,e,client')
Spec == Init /\ [][Next]_<<client, events>>

\* Derive slot visibility and results from raw rows, independently of
\* Visible, Decoded and PendingResult used to construct an offer.
Readable(i) ==
  i = 0 \/ (0 \in client.reads /\ client.rows[0].kind = "reference" /\ client.rows[0].ref = i)
ExpectedResult(i) ==
  LET r == client.rows[i] IN
    CASE i \notin client.reads \/ (r = Empty /\ ~client.closed) ->
           [kind |-> "waiting", value |-> "", ref |-> 0]
      [] r = Empty -> [kind |-> "missing", value |-> "", ref |-> 0]
      [] r.kind = "error" -> [kind |-> "rejected", value |-> r.value, ref |-> 0]
      [] OTHER -> [kind |-> "fulfilled", value |-> r.value, ref |-> r.ref]

\* @ref LLP 0092#b1
ReadResults ==
  \A i \in Slots :
    /\ (i \in client.reads => Readable(i))
    /\ client.results[i] = ExpectedResult(i)

Offered(e) == ENABLED Offer(client, e, client')

OfferEffect(s, e, t) ==
  /\ t.closed = (s.closed \/ e = End)
  /\ t.reads = (IF e.kind = "read" THEN s.reads \cup {e.slot} ELSE s.reads)
  /\ t.rows = (IF e.kind = "row" THEN [s.rows EXCEPT ![e.row.slot] = e.row] ELSE s.rows)

MatchesOffer(e, legal) ==
  /\ Offered(e) = legal
  /\ (legal /\ events < MaxEvents => ENABLED (Offer(client, e, client') /\ Next /\ OfferEffect(client, e, client')))

\* @ref LLP 0092#b1
OfferAvailability ==
  /\ MatchesOffer(End, ~client.closed)
  /\ \A i \in Slots : MatchesOffer(Read(i), Readable(i) /\ i \notin client.reads)
  /\ \A r \in Rows : MatchesOffer(Deliver(r), ~client.closed /\ client.rows[r.slot] = Empty)

\* @ref LLP 0092#b1
RetainedRows ==
  [][ /\ events' = 1 + events
      /\ client' # client
      /\ \A i \in Slots : client.rows[i] # Empty => client'.rows[i] = client.rows[i]
      /\ \E event \in Alphabet : OfferEffect(client, event, client') /\ Offer(client, event, client')
    ]_<<client, events>>
====
