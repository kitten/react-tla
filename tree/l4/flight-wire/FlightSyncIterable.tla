------------------------ MODULE FlightSyncIterable ------------------------
EXTENDS Naturals, Sequences
CONSTANT Fault
VARIABLES profile, producer, piped, pos, recipes, eof, demand, value, reader
vars == <<profile, producer, piped, pos, recipes, eof, demand, value, reader>>

Self == profile <= 3
OutlineBranch == Self /\ ~(Fault = "inline-self")
Shape == IF Self THEN profile ELSE profile - 3
ByteEnds == << <<5,48>>, <<30,73>>, <<27,81>>, <<40>>, <<65>>, <<84>> >>[profile]
Count == Len(ByteEnds)
Total == ByteEnds[Count]
RowsAt(n) == {i \in 1..Count : ByteEnds[i] <= n}
Yields == CASE Shape = 1 -> <<>>
            [] Shape = 2 -> <<"undefined", "-0", "$é">>
            [] OTHER -> <<"a","b","a">>
Done == <<TRUE, "undefined">>
EmptyValue == [items |-> <<>>, sequence |-> "none", alias |-> "none", a |-> "none", b |-> "none"]

Init ==
  /\ profile \in 1..6
  /\ producer = [snapshot |-> <<>>, steps |-> 0, rows |-> {}, outline |-> <<>>, inline |-> <<>>]
  /\ piped = FALSE /\ pos = 0 /\ recipes = {} /\ eof = FALSE /\ demand = FALSE
  /\ value = EmptyValue
  /\ reader = [pass |-> 1, at |-> 0, trace |-> <<>>]

Pull ==
  /\ producer.steps <= Len(Yields)
  /\ LET i == producer.steps + 1 IN
       producer' = [producer EXCEPT !.steps = i,
         !.snapshot = IF i <= Len(Yields) THEN Append(@, Yields[i])
                      ELSE IF Fault = "encode-return" THEN Append(@, "server-return") ELSE @]
  /\ UNCHANGED <<profile, piped, pos, recipes, eof, demand, value, reader>>

Publish ==
  /\ producer.steps > Len(Yields) /\ producer.rows = {}
  /\ producer' = [producer EXCEPT !.rows = IF OutlineBranch THEN {"outline", "root"} ELSE {"root"},
                                    !.outline = IF OutlineBranch THEN producer.snapshot ELSE <<>>,
                                    !.inline = IF OutlineBranch THEN <<>> ELSE producer.snapshot]
  /\ UNCHANGED <<profile, piped, pos, recipes, eof, demand, value, reader>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<profile, producer, pos, recipes, eof, demand, value, reader>>

Receive(n) ==
  /\ piped /\ producer.rows # {} /\ ~eof
  /\ pos' = n
  /\ recipes' = recipes \cup RowsAt(n)
  /\ UNCHANGED <<profile, producer, piped, eof, demand, value, reader>>

End ==
  /\ ~eof /\ pos = Total /\ eof' = TRUE
  /\ recipes' = IF Fault = "discard-at-eof" THEN {} ELSE recipes
  /\ UNCHANGED <<profile, producer, piped, pos, demand, value, reader>>

Demand ==
  /\ ~demand /\ demand' = TRUE
  /\ UNCHANGED <<profile, producer, piped, pos, recipes, eof, value, reader>>

Home(item, i) ==
  CASE item = "a" -> IF Fault = "split-alias" /\ i = 3 THEN "extra"
                    ELSE IF Self THEN "outline0" ELSE "prefixA"
    [] item = "b" -> IF Fault = "merge-equal" THEN IF Self THEN "outline0" ELSE "prefixA"
                    ELSE IF Self THEN "outline1" ELSE "prefixB"
    [] OTHER -> item

Revive ==
  /\ demand /\ value = EmptyValue
  /\ (Count \in recipes \/ (Fault = "early-root" /\ 1 \in recipes))
  /\ LET h == IF Self THEN "cursor" ELSE "array"
         s == IF OutlineBranch THEN producer.outline ELSE producer.inline
     IN value' = [items |-> [i \in 1..Len(s) |-> Home(s[i], i)],
                  sequence |-> h, alias |-> IF Fault = "rebuild-alias" THEN "new" ELSE h,
                  a |-> IF Shape # 3 THEN "none" ELSE IF Self THEN "outline0" ELSE "prefixA",
                  b |-> IF Shape # 3 \/ Self THEN "none" ELSE "prefixB"]
  /\ UNCHANGED <<profile, producer, piped, pos, recipes, eof, demand, reader>>

Read ==
  /\ value # EmptyValue /\ reader.pass <= 2
  /\ (~(Fault = "lose-late-read") \/ ~eof \/ reader.trace # <<>>)
  /\ LET i == reader.at + 1
         done == i > Len(value.items)
         result == IF done THEN IF Fault = "return-leak" THEN <<TRUE, "server-return">> ELSE Done
                   ELSE <<FALSE, value.items[i]>>
     IN reader' = [pass |-> reader.pass + IF done THEN 1 ELSE 0,
                   at |-> IF done /\ ((~Self /\ ~(Fault = "reuse-distinct-cursor")) \/ Fault = "restart-self") THEN 0 ELSE IF done THEN reader.at ELSE i,
                   trace |-> Append(reader.trace, result)]
  /\ UNCHANGED <<profile, producer, piped, pos, recipes, eof, demand, value>>

Next ==
  \/ Pull \/ Publish \/ Pipe \/ End \/ Demand \/ Revive \/ Read
  \/ \E n \in (pos+1)..Total : Receive(n)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0131#b6 @invariant INV-SYNC-ITERABLE-WIRE
Wire ==
  /\ recipes = RowsAt(pos)
  /\ (pos > 0 => piped /\ producer.rows # {})
  /\ (eof => pos = Total)
  /\ (producer.rows # {} =>
      /\ producer.rows = (IF Self THEN {"outline", "root"} ELSE {"root"})
      /\ producer.steps = Len(Yields) + 1
      /\ producer.outline = (IF Self THEN Yields ELSE <<>>)
      /\ producer.inline = (IF Self THEN <<>> ELSE Yields))

\* @ref LLP 0131#b6 @invariant INV-SYNC-ITERABLE-PUBLICATION
Publication ==
  value # EmptyValue =>
    /\ demand /\ recipes = 1..Count
    /\ value.sequence = (IF Self THEN "cursor" ELSE "array")
    /\ value.alias = value.sequence

ExpectedItems ==
  CASE Shape = 1 -> <<>>
    [] Shape = 2 -> <<"undefined", "-0", "$é">>
    [] Self -> <<"outline0", "outline1", "outline0">>
    [] OTHER -> <<"prefixA", "prefixB", "prefixA">>
Once == Append([i \in 1..Len(ExpectedItems) |-> <<FALSE, ExpectedItems[i]>>], Done)
Expected == Once \o (IF Self THEN <<Done>> ELSE Once)

\* @ref LLP 0131#b6 @invariant INV-SYNC-ITERABLE-OBSERVATION
Observation ==
  /\ reader.trace = SubSeq(Expected, 1, Len(reader.trace))
  /\ (reader.pass = 3 => reader.trace = Expected)
  /\ (Shape = 3 /\ value # EmptyValue =>
      /\ value.items[1] = value.a
      /\ value.items[1] = value.items[3]
      /\ value.items[1] # value.items[2]
      /\ (Self \/ value.items[2] = value.b))

\* @ref LLP 0131#b6
Completes == <>(eof /\ reader.pass = 3)
=============================================================================
