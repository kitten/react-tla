---- MODULE FlightMixedIteratorSlices ----
EXTENDS Naturals, Integers, Sequences
VARIABLES profile, pos, pub, parser, coalesced, job, blueprint, eof, goal, before, offset
vars == <<profile, pos, pub, parser, coalesced, job, blueprint, eof, goal, before, offset>>
Wire == INSTANCE FlightRecordYieldSlices

Fault == "off"
Witness == <<"off", 0>>
\* Exact captured main words, with the producer jobs gated in field order.
\* Descriptors are ID, tag, body bytes, and role. Each job queues its
\* entire block. Text header/body are one normalized entry.
Line(id, tag, n, role) == <<id, tag, n, role>>
Start(h) == Line(h, IF profile = "X" /\ h = 1 THEN 88 ELSE 120, 0, "start")
Stop(h, n) == Line(h, 67, n, "stop")
Item(h, tag, n) == Line(h, tag, n, "item")
Writer(id, n) == Line(id, 0, n, "writer")
Def(id, n) == Line(id, 84, n, "def")
Blocks ==
  <<<<Start(1), Start(2), Line(0, 0, 21, "root")>>>> \o
  IF profile = "x" THEN
    <<<<Def(3, 1366), Item(1, 0, 13)>>, <<Item(1, 84, 0)>>,
      <<Def(5, 2732), Writer(4, 13), Stop(1, 4)>>,
      <<Item(2, 84, 2732)>>, <<Writer(6, 2), Stop(2, 4)>>>>
  ELSE
    <<<<Item(1, 0, 2)>>, <<Writer(3, 2), Stop(1, 4)>>,
      <<Item(2, 0, 2)>>, <<Writer(4, 2), Stop(2, 4)>>>>

Layout == Blocks[1] \o Blocks[2] \o Blocks[3] \o Blocks[4] \o Blocks[5]
          \o (IF profile = "x" THEN Blocks[6] ELSE <<>>)
Actual ==
  IF Fault = "swap writer" /\ profile = "X"
  THEN [Layout EXCEPT ![5] = Layout[6], ![6] = Layout[5]]
  ELSE Layout
TextFrame(r) ==
  LET n == r[3]
      hex == CASE n = 0 -> <<48>> [] n = 1366 -> <<53, 53, 54>> [] OTHER -> <<97, 97, 99>>
  IN <<48 + r[1], 58, 84>> \o hex \o <<44>> \o
    (IF n = 0 THEN <<>> ELSE <<-1, -1, 3 - n, -1>>)
Frame(r) == IF r[2] = 84 THEN TextFrame(r) ELSE Wire!Line(r[1], r[2], r[3])

RECURSIVE PrefixSum(_, _)
PrefixSum(values, k) == IF k = 0 THEN 0 ELSE values[k] + PrefixSum(values, k - 1)

Blueprint ==
  LET frames == [k \in 1..Len(Actual) |-> Frame(Actual[k])]
      atoms == frames[1] \o frames[2] \o frames[3] \o frames[4] \o frames[5]
               \o frames[6] \o frames[7] \o frames[8] \o frames[9]
               \o (IF profile = "x" THEN frames[10] \o frames[11] \o frames[12] ELSE <<>>)
      widths == [k \in 1..Len(atoms) |-> Wire!Width(atoms[k])]
      wireLengths == [k \in 1..Len(Layout) |->
        LET r == Layout[k]
        IN r[3] + (CASE r[2] = 84 -> IF r[3] = 0 THEN 5 ELSE 7
                      [] r[2] = 0 -> 3 [] OTHER -> 4)]
  IN [atoms |-> atoms,
      offsets |-> [k \in 0..Len(atoms) |-> PrefixSum(widths, k)],
      publication |-> [k \in 0..Len(Actual) |->
                        PrefixSum([j \in 1..Len(Actual) |-> Len(frames[j])], k)],
      jobs |-> [j \in 0..Len(Blocks) |-> PrefixSum([i \in 1..Len(Blocks) |-> Len(Blocks[i])], j)],
      expected |-> [k \in 1..Len(Layout) |->
                     LET r == Layout[k]
                     IN <<r[1], r[2], r[3], PrefixSum(wireLengths, k) +
                            (IF r[2] = 84 /\ r[3] = 0 THEN 1 ELSE 0)>>]]
Atoms == blueprint.atoms
Expected == blueprint.expected
Cursor == offset
Rows == parser[6]
Blank == <<"id", 0, 0, 0, 0>>
Step(s, b, end) ==
  LET primed == IF s[1] = "body" /\ s[5] = 0
                THEN Wire!DoneRow(s, end) ELSE s
  IN IF primed[1] = "tag" /\ b = 88
     THEN <<"line", primed[2], 88, 0, 0, primed[6]>>
     ELSE Wire!Step(primed, b, end)
\* Internal scanning has no publication or receive interleaving.

Init ==
  /\ profile \in {"x", "X"} /\ blueprint = Blueprint
  /\ job = 0 /\ pub = 0 /\ pos = 0 /\ parser = Append(Blank, <<>>)
  /\ coalesced = FALSE /\ eof = FALSE /\ goal = 0 /\ before = 0 /\ offset = 0
Commit ==
  /\ pos = goal /\ job < Len(Blocks) /\ job' = job + 1
  /\ UNCHANGED <<profile, blueprint, pub, pos, parser, coalesced, eof, goal, before, offset>>
Publish ==
  /\ pos = goal /\ pub < blueprint.jobs[job] /\ pub' = pub + 1
  /\ UNCHANGED <<profile, blueprint, job, pos, parser, coalesced, eof, goal, before, offset>>
Receive ==
  /\ pos = goal
  /\ goal' \in (pos + 1)..blueprint.publication[pub]
  /\ before' = Len(Rows)
  /\ UNCHANGED <<profile, blueprint, job, pub, pos, parser, coalesced, eof, offset>>
Scan ==
  /\ pos < goal /\ pos' = pos + 1
  /\ offset' = blueprint.offsets[pos + 1]
  /\ LET parsed == Step(parser, Atoms[pos + 1], blueprint.offsets[pos + 1]) IN
       /\ parser' = CASE pos' = goal /\ Fault = "forget length" /\ parsed[1] = "len" ->
                        [parsed EXCEPT ![4] = 0]
                    [] pos' = goal /\ Fault = "dispatch empty early" /\ parsed[1] = "body" /\ parsed[5] = 0 ->
                        Wire!DoneRow(parsed, blueprint.offsets[pos + 1])
                    [] OTHER -> parsed
       /\ coalesced' = (coalesced \/ (pos' = goal /\ Len(parsed[6]) >= before + 2))
  /\ UNCHANGED <<profile, blueprint, job, pub, eof, goal, before>>
EOF ==
  /\ ~eof /\ pub = Len(Expected) /\ pos = Len(Atoms) /\ eof' = TRUE
  /\ UNCHANGED <<profile, blueprint, job, pub, pos, parser, coalesced, goal, before, offset>>
Spec == Init /\ [][Commit \/ Publish \/ Receive \/ Scan \/ EOF]_vars

\* @ref LLP 0156#b43
SlicePrefix ==
  /\ Cursor = blueprint.offsets[pos]
  /\ Rows = SelectSeq(Expected, LAMBDA r : r[4] <= Cursor)
  /\ Len(Rows) <= pub /\ pub <= blueprint.jobs[job]
  /\ eof => Rows = Expected /\ SubSeq(parser, 1, 5) = Blank
  /\ \A j \in 1..Len(Expected):
       LET r == Expected[j]
           begin == IF r[2] = 84 THEN r[4] - r[3] - (IF r[3] = 0 THEN 1 ELSE 0) ELSE 0
       IN /\ r[2] = 84 /\ begin - 1 = Cursor =>
               SubSeq(parser, 1, 5) = <<"len", r[1], 84, r[3], 0>>
          /\ r[2] = 84 /\ begin <= Cursor /\ Cursor < r[4] =>
               SubSeq(parser, 1, 5) = <<"body", r[1], 84, r[3], begin + r[3] - Cursor>>

\* @ref LLP 0156#b43
ExcludeWitness == pos = goal =>
  /\ (Witness[1] = "coalesced" => ~coalesced)
  /\ (Witness[1] = "eof" => ~eof)
  /\ (Witness[1] = "empty-comma" => parser[1] # "body" \/ parser[4] # 0)
  /\ (Witness[1] = "utf8" => parser[1] # "body" \/ parser[4] # 2732 \/ parser[5] # 2731)
  /\ (Witness[1] \in {"start", "item", "stop"} =>
       ~\E j \in 1..Len(Layout):
           /\ Layout[j][1] = Witness[2] /\ Layout[j][4] = Witness[1]
           /\ Cursor = Expected[j][4] - 1
           /\ Len(Rows) = j - 1)
====
