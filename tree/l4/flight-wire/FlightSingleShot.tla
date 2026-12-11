--------------------------- MODULE FlightSingleShot ---------------------------
EXTENDS Naturals, Sequences
CONSTANTS Profile, Fault
ASSUME Profile \in {"zero", "mixed"}

\* The fixtures are authored independently of the parser. Row fields:
\* wire id, dispatch tag (0 for JSON), body, row header, observation token.
Row(id, tag, body, h, value) ==
  [id |-> id, tag |-> tag, body |-> body, header |-> h, value |-> value]
Start == Row(1, 120, <<>>, <<49,58,120>>, "start")
Root == Row(0, 0, <<123,34,115,101,113,117,101,110,99,101,34,58,34,36,49,34,125>>,
           <<48,58>>, "root")
Model == Row(1, 0, <<91,49,93>>, <<49,58>>, "array")
EmptyText == Row(1, 84, <<>>, <<49,58,84,48,44>>, "empty")
Text == Row(1, 84, <<195,169>>, <<49,58,84,50,44>>, "utf8")
Close == Row(1, 67, <<>>, <<49,58,67>>, "undefined")
Rows == IF Profile = "zero" THEN <<Start, Root, Close>>
        ELSE <<Start, Root, Model, EmptyText, Text, Close>>
Last == Len(Rows)
Terminal == Last - 2
Want == Terminal + 2
Calls == 1 .. Want

Codes(r) == r.header \o r.body \o (IF r.tag = 84 THEN <<>> ELSE <<10>>)
RECURSIVE WordTo(_)
WordTo(j) == IF j = 0 THEN <<>> ELSE WordTo(j - 1) \o Codes(Rows[j])
Word == WordTo(Last)
Total == Len(Word)
Boundary(j) == Len(WordTo(j))
CompleteAt(j) ==
  Boundary(j) + (IF Rows[j].tag = 84 /\ Rows[j].body = <<>> THEN 1 ELSE 0)
P == INSTANCE FlightLengthFrame WITH
  SliceMax <- 0, wd <- <<>>, cur <- <<>>, i <- 0, pos <- 0, st <- 0, out <- <<>>
Expected(j) == [id |-> Rows[j].id, tag |-> Rows[j].tag,
                body |-> [k \in 1 .. Len(Rows[j].body) |->
                          [c |-> Rows[j].body[k], w |-> Boundary(j - 1) + Len(Rows[j].header) + k]]]
RECURSIVE Parse(_, _, _)
Parse(state, bytes, k) ==
  IF k = Len(bytes) THEN <<state, <<>>>>
  ELSE LET step == P!Iter(state, bytes, k)
           rest == IF step.brk THEN <<step.st, <<>>>> ELSE Parse(step.st, bytes, step.i)
           events == [j \in 1 .. Len(step.out) |->
               [id |-> step.out[j].id, tag |-> step.out[j].tag, body |-> P!Flat(step.out[j].parts)]]
       IN <<rest[1], events \o rest[2]>>

VARIABLES offset, parser, events, buffer, read, issued, results, eof
vars == <<offset, parser, events, buffer, read, issued, results, eof>>
Pending == <<"pending", FALSE>>
Uncalled == <<"uncalled", FALSE>>
Extra == <<"undefined", TRUE>>
Due(i) == IF i <= Terminal THEN <<Rows[i + 2].value, i = Terminal>> ELSE Extra
Install(buf, slot, value) ==
  IF slot <= Len(buf) THEN [buf EXCEPT ![slot] = value]
  ELSE Append(buf, value)
RECURSIVE Publish(_, _, _)
Publish(buf, j, end) ==
  IF j > end THEN buf
  ELSE IF j <= 2 THEN Publish(buf, j + 1, end)
  ELSE LET next == Install(buf, j - 2, Due(j - 2))
       IN IF j = Last THEN
            [i \in 1..Len(next) |-> IF i < Terminal THEN next[i]
             ELSE IF Fault = "reserved extra repeats" /\ i > Terminal THEN Due(1)
             ELSE IF i = Terminal THEN next[i] ELSE Extra]
          ELSE Publish(next, j + 1, end)

Init ==
  /\ offset = 0 /\ parser = P!Reset /\ events = <<>>
  /\ buffer = <<>> /\ read = 0 /\ issued = 0
  /\ results = [i \in Calls |-> Uncalled] /\ eof = FALSE

Slice ==
  \E end \in (offset + 1)..Total :
    /\ LET bytes == [k \in 1 .. (end - offset) |->
                         [c |-> Word[offset + k], w |-> offset + k]]
           p == Parse(parser, bytes, 0)
           q == IF Fault = "comma dispatch" /\ p[1].rs = "blen" /\ p[1].len = 0
                THEN <<P!Reset, Append(p[2], [id |-> p[1].id, tag |-> p[1].tag, body |-> <<>>])>>
                ELSE p
       IN /\ offset' = end
          \* At callback boundaries the parser only uses the concatenated stash.
          /\ parser' = [q[1] EXCEPT !.buf = IF P!Flat(@) = <<>> THEN <<>> ELSE <<P!Flat(@)>>]
          /\ events' = events \o q[2]
          /\ buffer' = Publish(buffer, Len(events) + 1, Len(events'))
          /\ results' = [i \in Calls |->
                IF results[i] = Pending /\ i <= Len(buffer') THEN buffer'[i]
                ELSE results[i]]
    /\ UNCHANGED <<read, issued, eof>>

Request ==
  /\ Len(events) >= 2 /\ issued < Want
  /\ issued' = issued + 1
  /\ IF Len(events) = Last /\ read = Len(buffer)
     THEN /\ UNCHANGED <<read, buffer>>
          /\ results' = [results EXCEPT ![issued'] =
               IF Fault = "surplus repeats" THEN Due(1) ELSE Extra]
     ELSE /\ read' = read + 1
          /\ buffer' = IF read < Len(buffer) THEN buffer ELSE Append(buffer, Pending)
          /\ results' = [results EXCEPT ![issued'] =
               IF Fault = "early terminal" /\ issued' = Terminal
               THEN Due(Terminal) ELSE buffer'[read']]
  /\ UNCHANGED <<offset, parser, events, eof>>

EOF ==
  /\ offset = Total /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<offset, parser, events, buffer, read, issued, results>>

Next == Slice \/ Request \/ EOF
Spec == Init /\ [][Next]_vars
Transport == Spec /\ WF_vars(Slice) /\ WF_vars(EOF)
Fair == Transport /\ WF_vars(Request)

\* @ref LLP 0126#b12 @invariant INV-FLIGHTSINGLEFRAME
FramePrefix ==
  /\ Len(events) <= Last
  /\ \A j \in 1..Last :
        (j <= Len(events)) = (offset >= CompleteAt(j))
  /\ \A j \in 1..Len(events) : events[j] = Expected(j)
  /\ offset = Total => parser = P!Reset

Assigned == IF Len(events) < 2 THEN 0 ELSE Len(events) - 2
Max(a,b) == IF a >= b THEN a ELSE b

\* @ref LLP 0126#b12 @invariant INV-FLIGHTSINGLEORDINALS
OrdinalResults ==
  /\ \A i \in Calls :
        results[i] = IF i > issued THEN Uncalled
                     ELSE IF offset >= CompleteAt(IF i <= Terminal THEN i + 2 ELSE Last)
                          THEN Due(i) ELSE Pending
  /\ IF Assigned < Terminal
     THEN read = issued /\ Len(buffer) = Max(Assigned, issued)
     ELSE read = (IF issued < Len(buffer) THEN issued ELSE Len(buffer))
          /\ Len(buffer) >= Terminal
  /\ \A i \in 1..Len(buffer) :
        buffer[i] = IF i <= Assigned \/ Assigned = Terminal THEN Due(i) ELSE Pending

\* @ref LLP 0126#b12
NoClosedGrowth ==
  [][(Len(events) = Last /\ issued' > issued /\ read = Len(buffer))
     => UNCHANGED <<buffer, read>>]_vars

\* @ref LLP 0126#b12
OwedProgram == <>(eof /\ issued = Want /\ \A i \in Calls : results[i] = Due(i))

NoEarlyTerminal == ~(issued >= Terminal /\ results[Terminal] = Pending)
NoEarlyExtras == ~(issued = Want /\ results[Want] = Pending)
NoLateTerminal == ~(Len(events) = Last /\ issued = Terminal - 1)
NoPostEOF == ~(eof /\ issued = 0)
NoFastPath == ~(issued > read)
=============================================================================
