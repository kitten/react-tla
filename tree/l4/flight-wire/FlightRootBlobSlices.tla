---- MODULE FlightRootBlobSlices ----
EXTENDS Naturals, Integers, Sequences
CONSTANT Items

VARIABLES queued, sent, received, at, parser, rootGrant, resultReady, slice, eof, dispatchOK
vars == <<queued, sent, received, at, parser, rootGrant, resultReady, slice, eof, dispatchOK>>
Windows == 3 - Items
Fault == "off"
Witness == "off"
Row(role, id, tag, n) == <<role, id, tag, n>>
Start == Row("X", 1, 88, 0)
Root == Row("root", 0, 0, 47)
PromiseRow == Row("q", 3, 0, 5)
End == Row("C", 1, 67, 0)
Yield == Row("Y", 1, 0, 7)
RoleCount(role, n) == Len(SelectSeq(SubSeq(queued, 1, n), LAMBDA r : r[1] = role))
Seen(role, n) == RoleCount(role, n) > 0
Allocated == 4 + RoleCount("def", Len(queued)) + RoleCount("q", Len(queued))
\* ResultId is derived below from the allocation prefix at the Promise holder.
QAt == CHOOSE j \in 1..Len(queued) : queued[j] = PromiseRow
OwnerId(role) == IF role = "direct" THEN 2 ELSE 4 + RoleCount("def", QAt - 1)
Block(role) ==
  LET defs == [i \in 1..Windows |-> Row("def", Allocated + i - 1, 111, 4 \div Windows)]
      owner == <<Row(role, OwnerId(role), 0, 17 + 5 * Windows)>>
  IN IF Fault = "owner first" THEN owner \o defs ELSE defs \o owner
Total == 2 + Items + 2 + 2 * (Windows + 1)

\* Literal framing (and opaque binary bytes); negative atoms are delimiter-free
\* model body runs. There is no admissible slice cut inside a run.
Width(b) == IF b < 0 THEN -b ELSE 1
Frame(r) ==
  <<48 + r[2], 58>> \o
  CASE r[3] = 111 ->
    <<111, 48 + r[4], 44>> \o SubSeq(<<58, 10, 0, 250>>, 1, r[4])
  [] r[3] # 0 -> <<r[3], 10>>
  [] OTHER -> <<-1, 2 - r[4], -1, 10>>

Empty == <<"id", 0, 0, 0, 0>>
\* Parse framing independently of the publisher's row-end boundary.
Step(s, b) ==
  CASE s[1] = "id" ->
         IF b = 58 THEN <<"tag", s[2], 0, 0, 0>>
         ELSE <<"id", 16 * s[2] + b - 48, 0, 0, 0>>
    [] s[1] = "tag" ->
         IF b = 111 THEN <<"len", s[2], b, 0, 0>>
         ELSE IF b \in {88, 67} THEN <<"line", s[2], b, 0, 0>>
         ELSE <<"line", s[2], 0, Width(b), 0>>
    [] s[1] = "len" ->
         IF b = 44 THEN <<"body", s[2], s[3], s[4], s[4]>>
         ELSE <<"len", s[2], s[3], 16 * s[4] + b - 48, 0>>
    [] s[1] = "line" ->
         IF b = 10 THEN Empty ELSE <<"line", s[2], s[3], s[4] + Width(b), 0>>
    [] OTHER ->
         IF s[5] = Width(b) THEN Empty
         ELSE <<"body", s[2], s[3], s[4], s[5] - Width(b)>>

Init ==
  /\ queued = <<>> /\ sent = 0 /\ received = 0 /\ at = 0 /\ parser = Empty
  /\ rootGrant = FALSE /\ resultReady = FALSE /\ slice = -1 /\ eof = FALSE /\ dispatchOK = TRUE
Publish ==
  /\ slice = -1
  /\ IF queued = <<>> THEN queued' = <<Start, Root>>
     ELSE \/ /\ RoleCount("Y", Len(queued)) < Items
             /\ queued' = Append(queued, Yield)
          \/ /\ RoleCount("Y", Len(queued)) = Items /\ ~Seen("C", Len(queued))
             /\ queued' = Append(queued, End)
          \/ /\ ~Seen("q", Len(queued)) /\ queued' = Append(queued, PromiseRow)
          \/ \E b \in {"direct", "result"} :
               /\ ~Seen(b, Len(queued))
               /\ (b = "result" => Seen("q", Len(queued)))
               /\ queued' = queued \o Block(b)
  /\ UNCHANGED <<sent, received, at, parser, rootGrant, resultReady, slice, eof, dispatchOK>>
Flush ==
  /\ slice = -1 /\ sent < Len(queued) /\ sent' = sent + 1
  /\ UNCHANGED <<queued, received, at, parser, rootGrant, resultReady, slice, eof, dispatchOK>>
Consume ==
  /\ received < sent
  /\ LET f == Frame(queued[received + 1])
         b == f[at + 1]
         p == Step(parser, b)
         dispatch == (parser[1] = "line" /\ b = 10)
                     \/ (parser[1] = "body" /\ parser[5] = Width(b))
         count == IF slice = -1 THEN 0 ELSE slice
     IN /\ parser' = p
        /\ at' = IF at + 1 = Len(f) THEN 0 ELSE at + 1
        /\ received' = IF at' = 0 THEN received + 1 ELSE received
        /\ dispatchOK' = (dispatchOK /\ dispatch = (at' = 0)
             /\ (dispatch => SubSeq(parser, 2, 4) = SubSeq(queued[received + 1], 2, 4)))
        /\ slice' = IF dispatch /\ count < 2 THEN count + 1 ELSE count
        /\ rootGrant' = (rootGrant \/ (dispatch /\ parser[2] = (IF Fault = "early grant" THEN 0 ELSE 2)))
        /\ resultReady' = (resultReady \/
             (dispatch /\ IF Seen("q", received) THEN parser[2] = OwnerId("result") ELSE FALSE))
  /\ UNCHANGED <<queued, sent, eof>>
Cut ==
  /\ slice >= 0 /\ slice' = -1
  /\ parser' = IF Fault = "forget length" /\ parser[1] = "len" THEN Empty ELSE parser
  /\ UNCHANGED <<queued, sent, received, at, rootGrant, resultReady, eof, dispatchOK>>
Finish ==
  /\ slice = -1 /\ received = Total /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<queued, sent, received, at, parser, rootGrant, resultReady, slice, dispatchOK>>
Spec == Init /\ [][Publish \/ Flush \/ Consume \/ Cut \/ Finish]_vars

\* @ref LLP 0159#b39
Publication ==
  /\ received <= sent /\ sent <= Len(queued) /\ Len(queued) <= Total
  /\ (queued = <<>> \/ SubSeq(queued, 1, 2) = <<Start, Root>>)
  /\ \A i \in 1..Len(queued) :
       IF queued[i][2] = 1 THEN TRUE
       ELSE \A j \in 1..(i - 1) : queued[j][2] # queued[i][2]
  /\ \A i \in 3..Len(queued) :
       LET r == queued[i] IN
       /\ (r = End => RoleCount("Y", i - 1) = Items)
       /\ (r[1] = "def" => \E j \in (i + 1)..Len(queued) :
            queued[j][1] \in {"direct", "result"} /\ j - i <= Windows)
       /\ (r[1] \in {"direct", "result"} =>
            /\ i >= Windows + 3
            /\ \A j \in (i - Windows)..(i - 1) : queued[j][1] = "def"
            /\ (r[1] = "result" => Seen("q", i - Windows - 1)))
  /\ eof => received = Total /\ at = 0 /\ slice = -1

\* @ref LLP 0159#b39
SlicePrefix ==
  /\ dispatchOK
  /\ rootGrant = Seen("direct", received)
  /\ resultReady = Seen("result", received)
  /\ IF at = 0 THEN parser = Empty
     ELSE LET r == queued[received + 1] IN
          IF r[3] # 111 THEN TRUE ELSE
            CASE at \in 3..4 -> parser = <<"len", r[2], 111, IF at = 3 THEN 0 ELSE r[4], 0>>
              [] at >= 5 -> parser = <<"body", r[2], 111, r[4], r[4] + 5 - at>>
              [] OTHER -> TRUE

\* @ref LLP 0159#b39
ExcludeSliceWitness ==
  CASE Witness = "length-digit" -> ~(slice = -1 /\ parser[1] = "len" /\ parser[4] > 0)
    [] Witness = "binary-interior" -> ~(slice = -1 /\ parser[1] = "body" /\ parser[5] < parser[4])
    [] Witness = "coalesced" -> slice # 2
    [] Witness = "C-before-grant" -> ~(Seen("C", received) /\ ~rootGrant)
    [] Witness = "result-before-grant" -> ~(resultReady /\ ~rootGrant)
    [] Witness = "grant-before-result" -> ~(rootGrant /\ ~resultReady)
    [] Witness = "eof" -> ~eof
    [] OTHER -> TRUE
====
